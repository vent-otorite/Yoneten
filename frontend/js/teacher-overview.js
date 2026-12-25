/* The teacher overview keeps the familiar dashboard grid but calculates
   its cards from the selected teacher's actual local assignments/registers. */
(() => {
  if(!TeacherContext.id)return;
  const UI=UniversityUI,{esc,byId}=UI;
  const state=University.read(),lectures=University.activeLectures(state,TeacherContext.id).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
  const offerings=University.teacherOfferings(state,TeacherContext.id),codes=[...new Set(offerings.map(o=>o.courseCode))];
  const names=new Set(offerings.flatMap(o=>University.roster(state,o.id).map(r=>r.student.id)));
  const short={'Mathematics':'Maths','English Literature':'English Lit.','Computer Science':'Comp. Sci.'};
  byId('teacher-course-count').textContent=codes.length+' assigned courses · '+offerings.length+' sessions';
  byId('teacher-student-count').textContent=names.size;
  byId('teacher-due').textContent=lectures.filter(l=>l.date<=University.today()&&!University.register(state,l.id)).length;
  const progress=byId('teacher-progress');
  progress.style.setProperty('--teacher-cols',String(Math.max(1,Math.min(codes.length,6))));
  progress.innerHTML=codes.length?codes.map(code=>{const c=University.course(state,code);return `<div class="course"><p class="stat-label">${esc(c.code)}</p><p class="course-name">${esc(short[c.name]||c.name)}</p><div class="progress-track" role="progressbar" aria-valuenow="${c.progress}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(c.name)} progress"><div class="progress-fill role-course-fill" style="--course-progress:${c.progress}%"></div></div><p class="progress-value">${c.progress}%</p></div>`;}).join(''):'<p class="no-course">No assigned courses.</p>';
  const future=lectures.filter(l=>l.date>=University.today()),list=(future.length?future:lectures.slice().reverse()).slice(0,3);
  byId('lecture-summary').textContent=future.length?'Next scheduled lectures':lectures.length?'Most recent scheduled lectures':'No lectures assigned';
  const row=(title,detail,value)=>`<li class="role-list-item"><div><p class="role-list-title">${esc(title)}</p><p class="role-list-detail">${esc(detail)}</p></div><span class="role-list-value">${esc(value)}</span></li>`;
  byId('teacher-lectures').innerHTML=list.map(l=>{const o=University.offering(state,l.offeringId);return row(University.course(state,o.courseCode).name,University.cohortLabel(University.cohort(state,o.cohortId)),UI.dateText(l.date).replace(/ \d{4}$/,'')+' · '+l.start);}).join('');
  const allMarks=lectures.flatMap(l=>Object.values(University.register(state,l.id)?.marks||{}));
  const present=marks=>marks.length?Math.round(100*marks.filter(x=>x==='Present').length/marks.length):null;
  const pct=present(allMarks);
  if(pct!==null){const g=byId('teacher-attendance-gauge');g.className='role-gauge';g.setAttribute('role','img');g.setAttribute('aria-label',pct+' percent present across '+allMarks.length+' recorded marks');g.innerHTML=`<div class="gauge-ring" style="--gauge-value:${pct}%"><div class="gauge-center"><p class="gauge-number">${pct}</p><p class="gauge-unit">%</p></div></div>`;}
  const courseRows=codes.slice(0,6).map(code=>{
    const c=University.course(state,code),marks=lectures.filter(l=>University.offering(state,l.offeringId).courseCode===code).flatMap(l=>Object.values(University.register(state,l.id)?.marks||{})),p=present(marks);
    return `<li class="comparison-row"><span class="comparison-name">${esc(c.name)}</span>${p===null?'<span class="detail-text">Not recorded</span>':`<progress class="comparison-track" value="${p}" max="100" aria-label="${esc(c.name)} present rate">${p}%</progress>`}<span class="comparison-value">${p===null?'—':p+'%'}</span></li>`;
  });
  byId('teacher-course-attendance').innerHTML=courseRows.join('')||'<li class="detail-text">No assigned courses.</li>';
  byId('teacher-offering-count').textContent=offerings.length+' assigned course sessions';
  byId('teacher-offerings').innerHTML=offerings.slice(0,4).map(o=>row(University.course(state,o.courseCode).name,University.cohortLabel(University.cohort(state,o.cohortId)),University.roster(state,o.id).length+' students')).join('')||'<li class="detail-text">No assigned course sessions.</li>';
})();
