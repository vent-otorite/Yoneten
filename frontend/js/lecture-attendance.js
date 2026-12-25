/* Course → batch/session → scheduled date → lecture time → attendance.
   Registers are keyed by lecture ID, so separate sessions/dates never mix. */
(() => {
  const UI=UniversityUI,{esc,byId}=UI;
  const admin=document.body.dataset.portal==='admin';
  if(!admin&&!TeacherContext.id)return;
  const teacherId=admin?null:TeacherContext.id;
  let offeringId='',selectedDate='',lectureId='',draft={},dirty=false,month=new Date();
  const workspace=byId('calendar-workspace'), registerPanel=byId('register-panel');
  const pickerRoot=byId('offering-picker');
  if(admin)pickerRoot.innerHTML=UI.selectFields();
  function available(state){
    return state.lectures.filter(l=>l.offeringId===offeringId &&
      (admin?(l.status==='Scheduled'||(l.status==='Cancelled'&&University.register(state,l.id))):(l.status==='Scheduled'&&l.teacherId===teacherId)));
  }
  const discard=()=>!dirty||window.confirm('Discard unsaved attendance changes?');
  function resetRegister(){lectureId='';draft={};dirty=false;registerPanel.hidden=true;}
  function setOffering(id){
    offeringId=id;selectedDate='';resetRegister();workspace.hidden=!id;UI.message();
    byId('selection-note').hidden=!!id;
    if(!id){
      byId('selection-note').textContent=!admin&&!University.teacherOfferings(University.read(),teacherId).length?'No courses currently assigned.':'Select a course, batch and session to open its lecture calendar.';
      return;
    }
    const state=University.read(),o=University.offering(state,id);
    byId('calendar-title').textContent=UI.courseText(state,o);
    byId('calendar-subtitle').textContent=admin?University.cohortLabel(University.cohort(state,o.cohortId)):Academic.classLabel(state,o);
    const dates=available(state).map(l=>l.date).sort();
    const initial=dates.find(d=>d>=University.today())||dates[dates.length-1]||University.today();
    month=new Date(initial+'T12:00:00');month.setDate(1);
    renderCalendar();renderTimes();
  }
  if(admin){
    UI.mountPicker(pickerRoot,state=>state.offerings,setOffering,new URLSearchParams(location.search).get('offering')||'',discard);
  }else{
    const selected=TeacherContext.requireClass();
    if(!selected)return;
    byId('attendance-back').href=TeacherContext.link('teacher-class.html',selected.id);
    setOffering(selected.id);
  }
  function renderCalendar(){
    const state=University.read(),lectures=available(state),byDate=new Map();
    lectures.forEach(l=>{if(!byDate.has(l.date))byDate.set(l.date,[]);byDate.get(l.date).push(l);});
    byId('calendar-month').textContent=month.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
    const y=month.getFullYear(),m=month.getMonth(),first=(new Date(y,m,1).getDay()+6)%7,total=new Date(y,m+1,0).getDate();
    const dates=[];
    for(let i=0;i<first;i++)dates.push('<span aria-hidden="true"></span>');
    for(let d=1;d<=total;d++){
      const iso=[y,String(m+1).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
      const ls=byDate.get(iso)||[],saved=ls.filter(l=>University.register(state,l.id)).length;
      dates.push(`<button type="button" class="lecture-day" data-date="${iso}" aria-label="${esc(UI.dateText(iso))}, ${ls.length} lectures${saved?', '+saved+' registers saved':''}" aria-pressed="${selectedDate===iso}" ${ls.length?'':'disabled'}>${d}${ls.length?'<span class="calendar-mark" aria-hidden="true"></span>':''}</button>`);
    }
    byId('calendar-days').innerHTML=dates.join('');
    byId('calendar-legend').textContent=lectures.length?(admin?'Outlined dates have scheduled lectures or archived registers. Select a date.':'Outlined dates have assigned lectures. Select a date to open its register.'):'No lectures scheduled for this course session.';
  }
  function renderTimes(){
    const state=University.read(),matches=available(state).filter(l=>l.date===selectedDate).sort((a,b)=>a.start.localeCompare(b.start));
    byId('lecture-times-title').textContent=selectedDate?UI.dateText(selectedDate):'Choose a lecture date';
    byId('lecture-times').innerHTML=selectedDate?matches.map(l=>{
      const t=University.teacher(state,l.teacherId),saved=!!University.register(state,l.id);
      return `<button class="lecture-choice" type="button" data-lecture="${esc(l.id)}" aria-pressed="${lectureId===l.id}"><span><strong>${esc(l.start)}–${esc(l.end)}</strong><p class="detail-text">${esc(t?.name||'Former faculty')}${l.room?' · '+esc(l.room):''}</p></span><span class="status-badge" data-status="${l.status==='Cancelled'?'Cancelled':saved?'Present':'Unmarked'}">${l.status==='Cancelled'?'Archived':saved?'Saved':'Not marked'}</span></button>`;
    }).join(''):'<p class="workflow-empty">Select an outlined date in the calendar first.</p>';
  }
  function openLecture(id){
    if(lectureId===id)return;
    if(!discard())return;
    const state=University.read(),l=available(state).find(x=>x.id===id);if(!l)return;
    lectureId=id;dirty=false;draft={...(University.register(state,id)?.marks||{})};registerPanel.hidden=false;UI.message();renderTimes();renderRegister();
  }
  byId('calendar-prev').addEventListener('click',()=>{month=new Date(month.getFullYear(),month.getMonth()-1,1);renderCalendar();});
  byId('calendar-next').addEventListener('click',()=>{month=new Date(month.getFullYear(),month.getMonth()+1,1);renderCalendar();});
  byId('calendar-days').addEventListener('click',event=>{
    const b=event.target.closest('[data-date]');if(!b||b.disabled||b.dataset.date===selectedDate||!discard())return;
    selectedDate=b.dataset.date;resetRegister();renderCalendar();renderTimes();
    const list=available(University.read()).filter(l=>l.date===selectedDate);
    if(list.length===1)openLecture(list[0].id);
  });
  byId('lecture-times').addEventListener('click',event=>{const b=event.target.closest('[data-lecture]');if(b)openLecture(b.dataset.lecture);});
  function renderRegister(){
    const state=University.read(),l=state.lectures.find(x=>x.id===lectureId);
    if(!l){resetRegister();return;}
    const saved=University.register(state,l.id),archived=l.status==='Cancelled',rows=University.roster(state,l.offeringId);
    const currentIds=new Set(rows.map(r=>r.student.id));
    const historical=Object.keys(saved?.marks||{}).filter(id=>archived||!currentIds.has(id));
    const effective=archived?[]:rows;
    byId('register-title').textContent='Attendance register · '+UI.dateText(l.date)+' · '+l.start+'–'+l.end;
    byId('register-subtitle').textContent=archived?'Archived register — read only':effective.length+' currently enrolled students · '+(saved?'Saved register':'New register');
    byId('register-actions').hidden=archived||!effective.length;
    byId('register-history').innerHTML=historical.length?`<details class="history-block" ${archived?'open':''}><summary>${archived?'Archived marks':'Previous marks for students no longer enrolled'} (${historical.length})</summary>${historical.map(id=>`<div class="lecture-row"><span>${esc(University.student(state,id)?.name||id)} · ${esc(id)}</span><span class="status-badge" data-status="${esc(saved.marks[id])}">${esc(saved.marks[id])}</span></div>`).join('')}</details>`:'';
    byId('register-students').innerHTML=effective.length?effective.map(({student:s})=>{
      const mark=draft[s.id]||'Unmarked';
      return `<li class="register-row"><div class="roster-name"><span class="student-avatar" aria-hidden="true">${esc(UI.initials(s.name))}</span><div><p>${esc(s.name)}</p><p class="detail-text">${esc(s.id)}</p></div></div>
      <span class="status-badge" data-status="${esc(mark)}">${esc(mark)}</span>
      <div class="attendance-options" role="group" aria-label="Attendance for ${esc(s.name)}">${University.attendanceStatuses.map(x=>`<button type="button" data-student="${esc(s.id)}" data-mark="${x}" aria-pressed="${mark===x}">${x}</button>`).join('')}</div></li>`;
    }).join(''):archived?'':'<p class="workflow-empty">No active students enrolled in this course session.</p>';
    const counts={Present:0,Absent:0,Leave:0,Unmarked:0};
    const values=archived?historical.map(id=>saved.marks[id]):effective.map(({student:s})=>draft[s.id]||'Unmarked');
    values.forEach(v=>counts[v]++);
    byId('register-totals').innerHTML=Object.entries(counts).map(([label,value])=>`<div class="register-total"><p>${label}</p><strong>${value}</strong></div>`).join('');
    byId('save-status').textContent=archived?'Archived marks cannot be edited.':dirty?'Unsaved changes':saved?'Last saved '+new Date(saved.savedAt).toLocaleString():'Not saved yet';
  }
  byId('register-students').addEventListener('click',event=>{
    const b=event.target.closest('button[data-mark]');if(!b)return;
    draft[b.dataset.student]=b.dataset.mark;dirty=true;renderRegister();
    // Restore keyboard focus after rebuilding the row.
    [...byId('register-students').querySelectorAll('[data-student]')].find(x=>x.dataset.student===b.dataset.student&&x.dataset.mark===b.dataset.mark)?.focus();
  });
  byId('all-present').addEventListener('click',()=>{
    const state=University.read(),l=state.lectures.find(x=>x.id===lectureId);
    if(!l||l.status!=='Scheduled')return;
    if(!window.confirm('Set every currently enrolled student to Present? Existing draft marks will be replaced.'))return;
    University.roster(state,l.offeringId).forEach(({student:s})=>draft[s.id]='Present');dirty=true;renderRegister();
  });
  byId('save-register').addEventListener('click',()=>{
    const ok=UI.report(()=>University.saveAttendance(lectureId,draft,teacherId),'Attendance saved for this exact lecture.',()=>{dirty=false;renderCalendar();renderTimes();renderRegister();});
    if(!ok)byId('save-status').textContent=byId('workflow-message').textContent;
  });
  window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
  UI.storageNotice();
})();
