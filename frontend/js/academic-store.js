/* Assessment definitions, mark validation and academic calculations. Uses
   University.read/commit and the V7 storage key, preserving all existing data.
   Role checks here are prototype guards, not a server security boundary. */
const Academic = (() => {
  const categories=['Midterm','Sessional','Final'];
  const taxonomy=[
    ...['Remember','Understand','Apply','Analyze','Evaluate','Create'].map((name,i)=>({code:'C'+(i+1),name:'Cognitive — '+name})),
    ...Array.from({length:7},(_,i)=>({code:'P'+(i+1),name:'Psychomotor — level '+(i+1)})),
    ...Array.from({length:5},(_,i)=>({code:'A'+(i+1),name:'Affective — level '+(i+1)}))
  ];
  const safeText=v=>String(v??'').trim();
  const near=(a,b)=>Math.abs(a-b)<1e-7;
  const total=vals=>vals.reduce((a,b)=>a+b,0);
  const number=(value,label,allowZero=true)=>{
    if(typeof value==='string'&&!value.trim()||value===null||value===undefined||(typeof value!=='number'&&typeof value!=='string')||!Number.isFinite(Number(value))||Number(value)<0||(!allowZero&&Number(value)===0))
      throw Error(label+' must be '+(allowZero?'a non-negative':'a positive')+' number.');
    return Number(value);
  };
  const data=state=>state.academic||{assessments:[],marks:[],transcript:[]};
  function change(fn) {
    const state=University.read();
    if(!state.academic)state.academic=data(state);
    const result=fn(state,state.academic);
    University.commit(state);
    return result;
  }
  const byId=(state,id)=>data(state).assessments.find(a=>a.id===id);
  const assessments=(state,offeringId)=>data(state).assessments.filter(a=>a.offeringId===offeringId);
  const record=(state,assessmentId,studentId)=>data(state).marks.find(m=>m.assessmentId===assessmentId&&m.studentId===studentId);
  const transcript=(state,offeringId,studentId)=>data(state).transcript.find(r=>r.offeringId===offeringId&&r.studentId===studentId);
  const assigned=(state,teacherId,id)=>!!teacherId&&!!University.teacher(state,teacherId)?.active&&University.teacherOfferings(state,teacherId).some(o=>o.id===id);
  function requireAssigned(state,teacherId,id) {
    if(!assigned(state,teacherId,id))throw Error('This class is not assigned to the selected teacher.');
    return University.offering(state,id);
  }
  function classMeta(state,id) {
    const o=University.offering(state,id);if(!o)throw Error('Class not found.');
    const cfg={...ACADEMIC_CONFIG.courses[o.courseCode],...ACADEMIC_CONFIG.offerings[id]};
    return {section:o.section||cfg.section||University.cohort(state,o.cohortId)?.section||'',withdrawalDeadline:cfg.withdrawalDeadline||''};
  }
  function policy(state,id) {
    const o=University.offering(state,id);if(!o)throw Error('Class not found.');
    const course=University.course(state,o.courseCode), c=ACADEMIC_CONFIG.courses[o.courseCode]||{}, local=ACADEMIC_CONFIG.offerings[id]||{};
    const cfg={...c,...local},weights={...ACADEMIC_CONFIG.weights,...(cfg.weights||{})};
    const components=(cfg.components||[{id:'course',label:'Course',credits:cfg.creditHours??course.creditHours??null,weights}]).map(x=>{
      const w={...weights,...x.weights};
      if(categories.some(k=>!Number.isFinite(w[k])||w[k]<0)||!near(total(categories.map(k=>w[k])),100))throw Error('Category weightages must total 100%. Check academic configuration.');
      return {id:safeText(x.id),label:safeText(x.label),credits:x.credits==null?null:number(x.credits,'Credit hours',false),weights:w};
    });
    if(!components.length||new Set(components.map(x=>x.id)).size!==components.length||components.some(x=>!x.id||!x.label)||(components.length>1&&components.some(x=>x.credits===null)))throw Error('Configure unique grading components and their credit hours.');
    const creditHours=components.every(x=>x.credits!==null)?total(components.map(x=>x.credits)):null;
    if(cfg.creditHours!=null&&creditHours!==null&&!near(cfg.creditHours,creditHours))throw Error('Component credits must equal course credit hours.');
    const clos=(cfg.clos||course.clos||ACADEMIC_CONFIG.defaultClos).map(x=>({id:safeText(x.id),name:safeText(x.name),taxonomy:x.taxonomy||[],plo:x.plo||[]}));
    if(!clos.length||new Set(clos.map(x=>x.id)).size!==clos.length||clos.some(x=>!x.id||x.taxonomy.some(t=>!taxonomy.some(v=>v.code===t))||x.plo.some(p=>!ACADEMIC_CONFIG.plo.some(v=>v.id===p))))throw Error('Check CLO identifiers, taxonomy and PLO mapping in academic configuration.');
    // Don't silently orphan existing definition/mark records if configuration changes.
    const recorded=assessments(state,id);
    if(recorded.some(a=>!components.some(c=>c.id===a.component)||a.allocations.some(x=>!clos.some(c=>c.id===x.clo))))throw Error('Existing assessments reference a removed component or CLO. Restore a compatible academic configuration.');
    const individualTarget=cfg.individualTarget??ACADEMIC_CONFIG.individualTarget,cohortTarget=cfg.cohortTarget??ACADEMIC_CONFIG.cohortTarget;
    if(![individualTarget,cohortTarget].every(x=>Number.isFinite(x)&&x>=0&&x<=100))throw Error('CLO targets must be between 0 and 100.');
    return {components,creditHours,clos,individualTarget,cohortTarget,requiresAllCLO:!!cfg.requiresAllCLO,
      ...classMeta(state,id),placeholderClos:!cfg.clos&&!course.clos};
  }
  function classLabel(state,o) {
    const p=classMeta(state,o.id), c=University.cohort(state,o.cohortId);
    return University.cohortLabel(c)+' · Section '+(p.section||'not specified');
  }
  function definition(state,id,values) {
    const p=policy(state,id),name=safeText(values.name),category=values.category,component=values.component;
    if(!name||name.length>120)throw Error('Enter an assessment name (up to 120 characters).');
    if(!categories.includes(category)||!p.components.some(x=>x.id===component))throw Error('Choose an assessment category and component.');
    if(!taxonomy.some(x=>x.code===values.taxonomy))throw Error('Select a Bloom taxonomy level.');
    const max=number(values.total,'Total marks',false);
    if(!Array.isArray(values.allocations)||!values.allocations.length)throw Error('Select at least one CLO.');
    const allocations=values.allocations.map(x=>({clo:safeText(x.clo),max:number(x.max,'CLO allocation',false)}));
    if(new Set(allocations.map(x=>x.clo)).size!==allocations.length||allocations.some(x=>!p.clos.some(c=>c.id===x.clo)))throw Error('Choose distinct CLOs defined for this course.');
    if(!near(total(allocations.map(x=>x.max)),max))throw Error('The CLO allocations must add up to total marks.');
    return {offeringId:id,name,category,component,taxonomy:values.taxonomy,total:max,allocations};
  }
  function validateRow(a,row) {
    const status=row.status;
    if(status==='Unentered')return null;
    if(status==='Absent')return {status,scores:Object.fromEntries(a.allocations.map(x=>[x.clo,0])),obtained:0};
    if(status!=='Marked')throw Error('Choose Unentered, Marked or Absent.');
    const scores=Object.fromEntries(a.allocations.map(x=>{
      const n=number(row.scores?.[x.clo],'Obtained marks for '+x.clo);
      if(n>x.max)throw Error('Obtained marks for '+x.clo+' cannot exceed '+x.max+'.');
      return [x.clo,n];
    }));
    return {status,scores,obtained:total(Object.values(scores))};
  }
  function putRows(state,academic,a,rows) {
    const eligible=new Set(University.roster(state,a.offeringId).map(r=>r.student.id));
    if(!Array.isArray(rows)||new Set(rows.map(r=>r.studentId)).size!==rows.length)throw Error('Duplicate or invalid student entry.');
    const checked=rows.map(row=>{
      if(!eligible.has(row.studentId))throw Error('This student is not currently enrolled in the selected class.');
      try{return {studentId:row.studentId,value:validateRow(a,row)};}
      catch(err){throw Error(University.student(state,row.studentId).name+': '+err.message);}
    });
    for(const {studentId,value} of checked) {
      const i=academic.marks.findIndex(m=>m.assessmentId===a.id&&m.studentId===studentId);
      if(i>=0)academic.marks.splice(i,1);
      if(value)academic.marks.push({assessmentId:a.id,studentId,...value,savedAt:new Date().toISOString()});
    }
  }
  function uniqueName(academic,def,except='') {
    if(academic.assessments.some(a=>a.id!==except&&a.offeringId===def.offeringId&&a.component===def.component&&a.category===def.category&&a.name.toLowerCase()===def.name.toLowerCase()))
      throw Error('This assessment already exists. Select the existing assessment to enter marks.');
  }
  function createAssessment(teacherId,offeringId,values,rows=[]) {
    return change((state,academic)=>{
      requireAssigned(state,teacherId,offeringId);
      const def=definition(state,offeringId,values);uniqueName(academic,def);
      const id='AS-'+String(1+academic.assessments.reduce((m,a)=>Math.max(m,Number(a.id.split('-').pop())||0),0)).padStart(5,'0');
      const a={id,...def,createdBy:teacherId,createdAt:new Date().toISOString()};
      putRows(state,academic,a,rows);academic.assessments.push(a);return id;
    });
  }
  function saveMarks(teacherId,offeringId,assessmentId,rows) {
    return change((state,academic)=>{
      requireAssigned(state,teacherId,offeringId);
      const a=byId(state,assessmentId);
      if(!a||a.offeringId!==offeringId)throw Error('Assessment does not belong to the selected class.');
      putRows(state,academic,a,rows);
    });
  }
  function updateAssessment(teacherId,offeringId,assessmentId,values) {
    return change((state,academic)=>{
      requireAssigned(state,teacherId,offeringId);
      const a=byId(state,assessmentId);
      if(!a||a.offeringId!==offeringId)throw Error('Assessment does not belong to the selected class.');
      const def=definition(state,offeringId,values);uniqueName(academic,def,a.id);
      const marks=academic.marks.filter(m=>m.assessmentId===a.id);
      if(marks.length&&def.allocations.map(x=>x.clo).sort().join('|')!==a.allocations.map(x=>x.clo).sort().join('|'))
        throw Error('CLO membership cannot change after marks are recorded. Existing marks must be preserved.');
      for(const m of marks)validateRow(def,m);
      Object.assign(a,def,{updatedAt:new Date().toISOString()});
    });
  }
  const gradeScale=[
    [85,'A',4,'Exceptional'],[80,'A-',3.7,'Excellent'],[75,'B+',3.3,'Very Good'],[70,'B',3,'Good'],[65,'B-',2.7,'Above Average'],
    [61,'C+',2.3,'Average'],[58,'C',2,'Satisfactory'],[55,'C-',1.7,'Below Average'],[50,'D',1,'Minimum Pass'],[0,'F',0,'Fail']
  ];
  function grade(percent) {
    if(percent===null||percent===undefined)return null;
    if(!Number.isFinite(percent)||percent<0||percent>100+1e-7)throw Error('Course percentage must be between 0 and 100.');
    const rounded=Math.min(100,Math.ceil(Math.max(0,percent-1e-9)));
    const [,letter,points,standing]=gradeScale.find(x=>rounded>=x[0]);
    return {rounded,letter,points,standing};
  }
  function cloAttainment(state,id,studentId) {
    const p=policy(state,id),as=assessments(state,id);
    return p.clos.map(clo=>{
      let available=0,obtained=0,scheduled=0;
      as.forEach(a=>{
        const part=a.allocations.find(x=>x.clo===clo.id);if(!part)return;
        scheduled+=part.max;
        const m=record(state,a.id,studentId);if(!m)return;
        available+=part.max;obtained+=m.scores[clo.id]??0;
      });
      const percent=available?100*obtained/available:null;
      return {...clo,available,scheduled,obtained,percent,status:percent===null?'Not Assessed':percent+1e-9>=p.individualTarget?'Achieved':'Not Achieved'};
    });
  }
  function cohortAttainment(state,id) {
    const p=policy(state,id),students=University.roster(state,id).filter(({student:s})=>!['W','FW'].includes(transcript(state,id,s.id)?.code));
    const evaluated=students.map(({student:s})=>cloAttainment(state,id,s.id));
    return p.clos.map((clo,i)=>{
      const entries=evaluated.map(a=>a[i]).filter(x=>x.percent!==null),achieved=entries.filter(x=>x.status==='Achieved').length;
      const percent=entries.length?100*achieved/entries.length:null;
      return {...clo,eligible:entries.length,achieved,percent,target:p.cohortTarget,cqi:percent!==null&&percent+1e-9<p.cohortTarget};
    });
  }
  function result(state,id,studentId) {
    const p=policy(state,id),as=assessments(state,id);
    const components=p.components.map(c=>{
      const groups=categories.map(category=>{
        const definitions=as.filter(a=>a.component===c.id&&a.category===category);
        const entries=definitions.map(a=>({assessment:a,mark:record(state,a.id,studentId)}));
        const available=total(definitions.map(a=>a.total)), obtained=total(entries.map(x=>x.mark?.obtained??0));
        const entered=entries.filter(x=>x.mark).length,weight=c.weights[category];
        const complete=weight===0||available>0&&entered===definitions.length;
        const weighted=weight===0?0:complete?obtained/available*weight:null;
        return {category,weight,available,obtained,entered,count:definitions.length,complete,weighted,entries};
      });
      const complete=groups.every(g=>g.complete);
      return {...c,groups,complete,percentage:complete?total(groups.map(g=>g.weighted)):null};
    });
    const fraction=c=>components.length===1?1:c.credits/p.creditHours;
    const groups=categories.map(category=>{
      const parts=components.map(c=>({c,g:c.groups.find(g=>g.category===category)}));
      return {category,weight:total(parts.map(({c,g})=>fraction(c)*g.weight)),weighted:parts.every(({g})=>g.complete)?total(parts.map(({c,g})=>fraction(c)*g.weighted)):null,
        entered:total(parts.map(({g})=>g.entered)),count:total(parts.map(({g})=>g.count))};
    });
    const percentage=components.every(c=>c.complete)?total(components.map(c=>c.percentage*fraction(c))):null;
    const absolute=grade(percentage),clos=cloAttainment(state,id,studentId),hold=p.requiresAllCLO&&clos.some(c=>c.status!=='Achieved');
    const official=transcript(state,id,studentId)?.code||null;
    return {components,groups,percentage,absolute,clos,hold,official,creditHours:p.creditHours,
      letter:official||(hold&&absolute?'Review':absolute?.letter||null),
      points:official==='FW'?0:official||hold?null:absolute?.points??null};
  }
  function savedAttendance(state,id,studentId) {
    const marks=state.registers.flatMap(r=>{
      const l=state.lectures.find(l=>l.id===r.lectureId);
      return l?.offeringId===id&&l.status==='Scheduled'&&r.marks[studentId]?[r.marks[studentId]]:[];
    });
    return marks.length?{count:marks.length,percent:100*marks.filter(x=>x==='Present').length/marks.length}:null;
  }
  // Official codes belong to academic administration. Never automatically
  // withdraw students just because attendance or assessment records are low.
  function setTranscriptStatus(actor,id,studentId,code,note,confirmed=false,effectiveDate=University.today()) {
    if(actor!=='admin')throw Error('Official transcript codes require academic administration.');
    return change((state,academic)=>{
      if(!state.enrollments.some(e=>e.offeringId===id&&e.studentId===studentId))throw Error('No enrollment history exists for this student and class.');
      if(!['','W','FW','I'].includes(code)||!confirmed||!safeText(note))throw Error('Confirm the official action and enter a verification/reason note.');
      if(!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)||!Number.isFinite(Date.parse(effectiveDate+'T00:00:00Z'))||new Date(effectiveDate+'T00:00:00Z').toISOString().slice(0,10)!==effectiveDate||effectiveDate>University.today())throw Error('Choose a valid official effective date.');
      if(code==='W'){
        const deadline=policy(state,id).withdrawalDeadline;
        if(!deadline||!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate)||effectiveDate>=deadline||effectiveDate>University.today())throw Error('Withdrawal requires a configured official deadline and a verified date before it.');
      }
      if(code==='FW'){
        const a=savedAttendance(state,id,studentId);
        if(!a||a.percent>=75)throw Error('Forced withdrawal requires saved attendance below 75% and official confirmation.');
      }
      if(code==='I'){
        const finalAssessments=assessments(state,id).filter(a=>a.category==='Final');
        if(finalAssessments.length&&finalAssessments.every(a=>record(state,a.id,studentId)?.status==='Marked'))throw Error('Final assessments are fully marked; verify the missed examination before assigning I.');
      }
      const old=transcript(state,id,studentId),event={code:code||null,note:safeText(note),effectiveDate,recordedAt:new Date().toISOString()};
      if(old){old.history.push(event);Object.assign(old,event);}
      else academic.transcript.push({offeringId:id,studentId,...event,history:[event]});
    });
  }
  function weightedGpa(entries) {
    const withPoints=entries.filter(x=>x.points!==null&&x.points!==undefined);
    if(!withPoints.length||withPoints.some(x=>!Number.isFinite(x.creditHours)||x.creditHours<=0))return null;
    return total(withPoints.map(x=>x.points*x.creditHours))/total(withPoints.map(x=>x.creditHours));
  }
  function promotion(semester,gpa,cgpa,complete) {
    const score=semester===1?gpa:cgpa;
    if(!complete||score===null||!Number.isFinite(score))return 'Pending complete academic records';
    return score+1e-9>=2?'Clear Promotion':score+1e-9>=(semester===1?1.5:1.7)?'Academic Probation':'Dropped';
  }
  function history(state,studentId) {
    const entries=state.enrollments.filter(e=>e.studentId===studentId).map(e=>{
      const o=University.offering(state,e.offeringId),c=University.cohort(state,o.cohortId),r=result(state,o.id,studentId);
      return {offeringId:o.id,courseCode:o.courseCode,session:c.session,semester:Number(c.semester),batch:c.batch,enrollment:e.status,...r};
    }).sort((a,b)=>a.semester-b.semester||a.session.localeCompare(b.session));
    const terms=[...new Set(entries.map(e=>e.semester+'|'+e.session))].map(key=>{
      const rows=entries.filter(e=>e.semester+'|'+e.session===key);
      return {key,semester:rows[0].semester,session:rows[0].session,gpa:weightedGpa(rows),entries:rows};
    });
    const selected=new Map(),duplicate=[];
    entries.forEach(e=>{
      if(e.points===null)return;
      const previous=selected.get(e.courseCode);
      if(!previous||['D','C-','F','FW'].includes(previous.letter)){if(previous)previous.replaced=true;selected.set(e.courseCode,e);}
      else {e.repeatReview=true;duplicate.push(e.courseCode);}
    });
    const cgpa=weightedGpa([...selected.values()]),current=terms[terms.length-1];
    const complete=entries.length>0&&entries.every(e=>e.official==='W'||e.points!==null&&e.creditHours!==null)&&!duplicate.length;
    return {entries,terms,cgpa,provisional:!complete,duplicate,promotion:current?promotion(current.semester,current.gpa,cgpa,complete):'No academic history'};
  }
  return {categories,taxonomy,data,assessments,byId,record,transcript,policy,classMeta,classLabel,assigned,requireAssigned,definition,createAssessment,saveMarks,updateAssessment,grade,result,cloAttainment,cohortAttainment,savedAttendance,setTranscriptStatus,weightedGpa,promotion,history};
})();
