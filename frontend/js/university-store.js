/* Shared local data layer. All portals call the same validated operations.
   This is a browser-local prototype, not authentication or a database server. */
const University = (() => {
  const KEY = 'yoneten-university-v7';
  const attendanceStatuses = ['Present', 'Absent', 'Leave'];
  const clone = value => JSON.parse(JSON.stringify(value));
  const today = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
  };
  let storage, memory = clone(UNIVERSITY_SEED), storageAvailable = true;
  try {
    storage = window.localStorage;
    storage.setItem(KEY+'-probe','1');
    storage.removeItem(KEY+'-probe');
  } catch (_) { storageAvailable = false; }
  function read() {
    if (storageAvailable) {
      try {
        const raw = storage.getItem(KEY);
        if (raw) {
          const saved = JSON.parse(raw);
          if (saved.version === UNIVERSITY_SEED.version && Array.isArray(saved.lectures)) {
            memory = saved;
            return clone(saved);
          }
        }
      } catch (_) { storageAvailable = false; }
    }
    return clone(memory);
  }
  function commit(state) {
    memory = clone(state);
    if (storageAvailable) {
      try { storage.setItem(KEY,JSON.stringify(state)); }
      catch (_) { storageAvailable = false; }
    }
    return read();
  }
  function mutate(fn) { const state = read(); fn(state); return commit(state); }
  function requireValue(value,message) { if (!value) throw new Error(message); return value; }
  const clean = value => String(value ?? '').trim();
  const nextId = (records,prefix,start=1) => {
    const max = records.reduce((m,r)=>Math.max(m,Number(r.id.slice(prefix.length+1))||0),start-1);
    return prefix+'-'+String(max+1).padStart(4,'0');
  };
  const course = (state,code) => state.courses.find(c=>c.code===code);
  const cohort = (state,id) => state.cohorts.find(c=>c.id===id);
  const offering = (state,id) => state.offerings.find(o=>o.id===id);
  const teacher = (state,id) => state.teachers.find(t=>t.id===id);
  const student = (state,id) => state.students.find(s=>s.id===id);
  const cohortLabel = c => c ? 'Batch '+c.batch+' · '+c.session+' · Semester '+c.semester : 'Unknown session';
  const roster = (state,offeringId) => state.enrollments.filter(e=>e.offeringId===offeringId && e.status==='Enrolled')
    .map(e=>({enrollment:e,student:student(state,e.studentId)})).filter(r=>r.student && !['Withdrawn','Graduated'].includes(r.student.status));
  const activeLectures = (state,teacherId=null) => state.lectures.filter(l=>l.status==='Scheduled' && (!teacherId||l.teacherId===teacherId) && teacher(state,l.teacherId)?.active);
  const teacherOfferings = (state,teacherId) => {
    const ids = new Set(activeLectures(state,teacherId).map(l=>l.offeringId));
    return state.offerings.filter(o=>ids.has(o.id));
  };
  const register = (state,lectureId) => state.registers.find(r=>r.lectureId===lectureId);
  function enroll(offeringId,studentId,newStudent=null) {
    return mutate(state=>{
      const o=requireValue(offering(state,offeringId),'Choose a course session.');
      let s=student(state,studentId);
      if (newStudent) {
        const id=clean(newStudent.id).toUpperCase();
        requireValue(id && clean(newStudent.name),'Enter a student ID and name.');
        if (student(state,id)) throw new Error('This student ID already exists. Select the existing student instead.');
        s={id,name:clean(newStudent.name),email:clean(newStudent.email),cohortId:o.cohortId,status:'Active',attendance:null,gpa:null};
        state.students.push(s);
      }
      requireValue(s,'Choose a student.');
      if (s.cohortId!==o.cohortId) throw new Error('The student belongs to a different batch/session.');
      if (['Withdrawn','Graduated'].includes(s.status)) throw new Error('This student is no longer an active university student.');
      const previous=state.enrollments.find(e=>e.offeringId===o.id&&e.studentId===s.id);
      if (previous?.status==='Enrolled') throw new Error('This student is already enrolled.');
      if (previous) {
        previous.history.push({action:'Re-enrolled',date:today()});
        previous.status='Enrolled'; previous.enrolledAt=today(); delete previous.removalReason;
      } else state.enrollments.push({id:nextId(state.enrollments,'E'),offeringId:o.id,studentId:s.id,status:'Enrolled',enrolledAt:today(),history:[]});
    });
  }
  function removeEnrollment(enrollmentId,scope,reason,note='') {
    return mutate(state=>{
      const e=requireValue(state.enrollments.find(e=>e.id===enrollmentId&&e.status==='Enrolled'),'Enrollment is no longer active.');
      if(!['course','university'].includes(scope))throw new Error('Select a removal scope.');
      requireValue(clean(reason),'Select a removal reason.');
      if (reason==='Other'&&!clean(note)) throw new Error('Enter a reason for this removal.');
      const s=student(state,e.studentId), all=scope==='university';
      const affected=all?state.enrollments.filter(x=>x.studentId===s.id&&x.status==='Enrolled'):[e];
      affected.forEach(x=>{
        x.status='Removed'; x.removalReason=clean(reason)+(clean(note)?' — '+clean(note):'');
        x.history.push({action:'Removed',reason:x.removalReason,date:today(),scope});
      });
      if(all)s.status='Withdrawn';
    });
  }
  function addTeacher(values) {
    return mutate(state=>{
      const name=requireValue(clean(values.name),'Enter the faculty member’s name.');
      const type=values.type;
      if (!['Visiting','Permanent'].includes(type)) throw new Error('Select a faculty type.');
      const email=clean(values.email);
      if(email&&state.teachers.some(t=>t.active&&t.email.toLowerCase()===email.toLowerCase())) throw new Error('A faculty member with this email already exists.');
      state.teachers.push({id:nextId(state.teachers,'T',1001),name,email,type,active:true});
    });
  }
  function removeTeacher(id,reason,note='') {
    return mutate(state=>{
      const t=requireValue(teacher(state,id),'Faculty member not found.');
      if(!t.active) throw new Error('Faculty member is already removed.');
      requireValue(clean(reason),'Choose a removal reason.');
      if(reason==='Other'&&!clean(note))throw new Error('Enter a reason.');
      t.active=false; t.removedOn=today(); t.removalReason=clean(reason)+(clean(note)?' — '+clean(note):'');
      state.lectures.filter(l=>l.teacherId===id&&l.status==='Scheduled').forEach(l=>{l.status='Cancelled';l.cancelReason='Faculty removed: '+t.removalReason;l.cancelledOn=today();});
    });
  }
  const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s+'T00:00:00'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
  const validTime = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  function saveLecture(values,id=null) {
    return mutate(state=>{
      if(!teacher(state,values.teacherId)?.active) throw new Error('Choose an active faculty member.');
      requireValue(offering(state,values.offeringId),'Choose a course, batch and session.');
      if(!validDate(values.date)||!validTime(values.start)||!validTime(values.end)||values.start>=values.end)throw new Error('Choose a valid date and an end time after the start time.');
      const old=id?state.lectures.find(l=>l.id===id&&l.status==='Scheduled'):null;
      if(id&&!old)throw new Error('This assignment is no longer active.');
      const conflict=state.lectures.find(l=>l.id!==id&&l.status==='Scheduled'&&l.date===values.date&&l.start<values.end&&values.start<l.end&&(l.teacherId===values.teacherId||l.offeringId===values.offeringId));
      if(conflict)throw new Error('A lecture for this faculty member or course session overlaps the selected time.');
      const updated={teacherId:values.teacherId,offeringId:values.offeringId,date:values.date,start:values.start,end:values.end,room:clean(values.room),status:'Scheduled'};
      const moved=old&&['teacherId','offeringId','date','start','end'].some(k=>old[k]!==updated[k]);
      if(old&&moved&&register(state,old.id)) {
        old.status='Cancelled';old.cancelReason='Rescheduled; original attendance retained';old.cancelledOn=today();
        state.lectures.push({...updated,id:nextId(state.lectures,'L')});
      } else if(old)Object.assign(old,updated);
      else state.lectures.push({...updated,id:nextId(state.lectures,'L')});
    });
  }
  function cancelLecture(id,reason,note='') {
    return mutate(state=>{
      const l=requireValue(state.lectures.find(l=>l.id===id&&l.status==='Scheduled'),'Lecture is no longer active.');
      requireValue(clean(reason),'Select a cancellation reason.');
      if(reason==='Other'&&!clean(note))throw new Error('Enter a reason.');
      l.status='Cancelled';l.cancelReason=clean(reason)+(clean(note)?' — '+clean(note):'');l.cancelledOn=today();
    });
  }
  function cancelOffering(teacherId,offeringId,reason,note='') {
    return mutate(state=>{
      const affected=state.lectures.filter(l=>l.teacherId===teacherId&&l.offeringId===offeringId&&l.status==='Scheduled');
      if(!affected.length)throw new Error('This course session is no longer assigned.');
      requireValue(clean(reason),'Select a cancellation reason.');
      if(reason==='Other'&&!clean(note))throw new Error('Enter a reason.');
      affected.forEach(l=>{l.status='Cancelled';l.cancelReason=clean(reason)+(clean(note)?' — '+clean(note):'');l.cancelledOn=today();});
    });
  }
  function saveAttendance(lectureId,marks,teacherId=null) {
    return mutate(state=>{
      const l=requireValue(state.lectures.find(l=>l.id===lectureId&&l.status==='Scheduled'),'Lecture is not scheduled.');
      if(teacherId&&l.teacherId!==teacherId)throw new Error('This lecture belongs to another teacher.');
      const current=roster(state,l.offeringId);
      if(!current.length)throw new Error('There are no active enrollments for this lecture.');
      for(const {student:s} of current)if(!attendanceStatuses.includes(marks[s.id]))throw new Error('Mark every enrolled student before saving.');
      let r=register(state,l.id);
      if(!r){r={lectureId:l.id,marks:{},savedAt:null};state.registers.push(r);}
      current.forEach(({student:s})=>{r.marks[s.id]=marks[s.id];});
      r.savedAt=new Date().toISOString();
    });
  }
  return {read,commit,storageAvailable:()=>storageAvailable,today,course,cohort,offering,teacher,student,cohortLabel,roster,activeLectures,teacherOfferings,register,
    enroll,removeEnrollment,addTeacher,removeTeacher,saveLecture,cancelLecture,cancelOffering,saveAttendance,attendanceStatuses};
})();
