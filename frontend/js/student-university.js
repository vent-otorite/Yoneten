/* Personal demo view for the existing sample student S-1001.
   Current enrollments, scheduled lectures and saved attendance come from
   the same store used by administration and teachers. */
(() => {
  const UI=UniversityUI,{esc,byId}=UI,state=University.read(),student=University.student(state,'S-1001');
  const current=state.offerings.filter(o=>University.roster(state,o.id).some(r=>r.student.id===student.id));
  const currentIds=new Set(current.map(o=>o.id));
  const lectures=University.activeLectures(state).filter(l=>currentIds.has(l.offeringId)).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
  const logged=state.registers.flatMap(r=>{
    const l=state.lectures.find(x=>x.id===r.lectureId);
    return l&&r.marks[student.id]?[{lecture:l,mark:r.marks[student.id],savedAt:r.savedAt}]:[];
  }).sort((a,b)=>(b.lecture.date+b.lecture.start).localeCompare(a.lecture.date+a.lecture.start));
  function titleOf(l){const o=University.offering(state,l.offeringId);return University.course(state,o.courseCode).name;}
  function lectureRows(recs,prefix='../') {
    return recs.map(l=>`<li class="lecture-row"><div><p class="lecture-title">${esc(titleOf(l))}</p><p class="lecture-meta">${esc(UI.dateText(l.date))} · ${esc(l.start)}–${esc(l.end)}${l.room?' · '+esc(l.room):''}</p></div><span class="detail-text">${esc(University.teacher(state,l.teacherId)?.name||'Former faculty')}</span></li>`).join('');
  }
  const cohort=University.cohort(state,student.cohortId);
  document.querySelectorAll('[data-student-cohort]').forEach(e=>e.textContent=University.cohortLabel(cohort));
  document.querySelectorAll('[data-student-status]').forEach(e=>{e.textContent=student.status;e.dataset.status=student.status;});
  if(byId('personal-courses')){
    byId('personal-course-count').textContent=current.length+' active course enrollments · '+University.cohortLabel(cohort);
    byId('personal-courses').innerHTML=current.length?current.map(o=>{
      const c=University.course(state,o.courseCode),ls=lectures.filter(l=>l.offeringId===o.id);
      const teachers=[...new Set(ls.map(l=>University.teacher(state,l.teacherId)?.name).filter(Boolean))];
      return `<article class="dashboard-card page-card course-card"><div class="card-header"><div class="card-heading"><h2>${esc(c.name)}</h2><p class="card-subtitle">${esc(c.code)} · ${esc(University.cohortLabel(cohort))}</p></div><span class="card-icon"><img src="../assets/icons/courses.svg" alt=""></span></div><p class="detail-text">${teachers.length?esc(teachers.join(', ')):'Faculty not yet assigned'}</p><div class="course-card-progress"><div class="course-card-stats"><span>Recorded syllabus progress</span><span>${c.progress}%</span></div><progress class="linear-progress" value="${c.progress}" max="100" aria-label="${esc(c.name)} coverage">${c.progress}%</progress></div><p class="workflow-note">${ls.length} scheduled lectures</p></article>`;
    }).join(''):'<section class="dashboard-card"><p class="workflow-empty">No active course enrollments.</p></section>';
  }
  if(byId('personal-timetable')){
    const dates=[...new Set(lectures.map(l=>l.date))];
    byId('personal-timetable').innerHTML=dates.length?dates.map(d=>`<section class="dashboard-card page-card"><div class="card-header"><div class="card-heading"><h2>${esc(UI.dateText(d))}</h2><p class="card-subtitle">${lectures.filter(l=>l.date===d).length} scheduled lectures</p></div><span class="card-icon"><img src="../assets/icons/calendar-days.svg" alt=""></span></div><ul>${lectureRows(lectures.filter(l=>l.date===d))}</ul></section>`).join(''):'<section class="dashboard-card"><p class="workflow-empty">No lectures currently scheduled for your courses.</p></section>';
  }
  if(byId('personal-attendance-history')){
    const chooser=byId('personal-attendance-course');
    const ids=[...new Set([...current.map(o=>o.courseCode),...logged.map(x=>University.offering(state,x.lecture.offeringId).courseCode)])];
    chooser.replaceChildren(new Option('All recorded courses','all'));
    ids.forEach(code=>chooser.append(new Option(University.course(state,code).name,code)));
    function showHistory(){
      const records=logged.filter(r=>chooser.value==='all'||University.offering(state,r.lecture.offeringId).courseCode===chooser.value);
      const totals={Present:0,Absent:0,Leave:0};records.forEach(r=>totals[r.mark]++);
      byId('personal-attendance-totals').innerHTML=Object.entries(totals).map(([k,v])=>`<div class="register-total"><p>${k}</p><strong>${v}</strong></div>`).join('');
      byId('personal-attendance-history').innerHTML=records.length?records.map(r=>`<li class="lecture-row"><div><p class="lecture-title">${esc(titleOf(r.lecture))}</p><p class="lecture-meta">${esc(UI.dateText(r.lecture.date))} · ${esc(r.lecture.start)}–${esc(r.lecture.end)}${r.lecture.status==='Cancelled'?' · Archived lecture':''}</p></div><span class="status-badge" data-status="${r.mark}">${r.mark}</span></li>`).join(''):'<li class="workflow-empty">No saved attendance marks for this selection.</li>';
    }
    chooser.addEventListener('change',showHistory);showHistory();
  }
  // Keep the v6 overview card layout, while using actual current enrollments and lectures.
  const progress=byId('personal-overview-progress');
  if(progress){
    byId('personal-overview-course-count').textContent=current.length+' enrolled courses · recorded syllabus coverage';
    const short={'Mathematics':'Maths','English Literature':'English Lit.','Computer Science':'Comp. Sci.'};
    progress.style.setProperty('--student-cols',Math.max(1,current.length));
    progress.innerHTML=current.length?current.map(o=>{
      const c=University.course(state,o.courseCode);
      return `<div class="course"><p class="stat-label">${esc(c.code)}</p><p class="course-name">${esc(short[c.name]||c.name)}</p><div class="progress-track" role="progressbar" aria-label="${esc(c.name)} progress" aria-valuenow="${c.progress}" aria-valuemin="0" aria-valuemax="100"><div class="progress-fill role-course-fill" style="--course-progress:${c.progress}%"></div></div><p class="progress-value">${c.progress}%</p></div>`;
    }).join(''):'<p class="detail-text">No active course enrollments.</p>';
    const future=lectures.filter(l=>l.date>=University.today()),recent=future.length?future:lectures.slice().reverse();
    byId('personal-overview-lecture-label').textContent=future.length?'Upcoming assigned lectures':lectures.length?'Most recent scheduled lectures':'No scheduled lectures';
    byId('personal-overview-lectures').innerHTML=recent.slice(0,3).map(l=>`<li class="role-list-item"><div><p class="role-list-title">${esc(titleOf(l))}</p><p class="role-list-detail">${esc(UI.dateText(l.date))}${l.room?' · '+esc(l.room):''}</p></div><span class="role-list-value">${esc(l.start)}</span></li>`).join('');
    const next=future[0];
    byId('personal-next-title').textContent=next?titleOf(next):'No upcoming lecture';
    byId('personal-next-description').textContent=next?UI.dateText(next.date)+' · '+next.start+(next.room?' · '+next.room:''):'Check the timetable for assigned lecture dates.';
    const pct=logged.length?Math.round(logged.filter(r=>r.mark==='Present').length/logged.length*100):null;
    const gauge=byId('personal-overview-gauge');
    if(pct!==null){
      gauge.innerHTML=`<div class="gauge-ring" style="--gauge-value:${pct}%"><div class="gauge-center"><p class="gauge-number">${pct}</p><p class="gauge-unit">%</p></div></div>`;
      gauge.setAttribute('aria-label',pct+' percent present across '+logged.length+' saved marks');byId('personal-attendance-caption').textContent=logged.length+' saved attendance marks';
    }
  }
  UI.storageNotice();
})();
