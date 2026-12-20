(() => {
  if(!TeacherContext.id)return;
  const UI=UniversityUI,{esc,byId}=UI;
  const state=University.read(),offerings=University.teacherOfferings(state,TeacherContext.id);
  const unique=[...new Set(offerings.map(o=>o.courseCode))];
  byId('course-summary').textContent=unique.length+' assigned courses · '+offerings.length+' course sessions · '+University.activeLectures(state,TeacherContext.id).length+' scheduled lectures';
  byId('assigned-courses').innerHTML=unique.length?unique.map(code=>{
    const c=University.course(state,code);
    return `<article class="dashboard-card page-card"><div class="card-header"><div class="card-heading"><h2>${esc(c.name)}</h2><p class="card-subtitle">${esc(c.code)}</p></div><span class="card-icon"><img src="assets/icons/courses.svg" alt=""></span></div>
      ${offerings.filter(o=>o.courseCode===code).map(o=>{
        const lectures=University.activeLectures(state,TeacherContext.id).filter(l=>l.offeringId===o.id).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
        return `<section class="assignment-offering"><h3>${esc(University.cohortLabel(University.cohort(state,o.cohortId)))}</h3><p class="detail-text">${University.roster(state,o.id).length} enrolled students · ${lectures.length} lectures</p>
          ${lectures.map(l=>`<div class="lecture-row"><div><p class="lecture-title">${esc(UI.dateText(l.date))} · ${esc(l.start)}–${esc(l.end)}</p><p class="lecture-meta">${l.room?esc(l.room)+' · ':''}${University.register(state,l.id)?'Attendance saved':'Attendance not saved'}</p></div></div>`).join('')}
          <div class="workflow-actions"><a class="secondary-button" href="${esc(TeacherContext.link('teacher-students.html')+'&offering='+encodeURIComponent(o.id))}">View students</a><a class="primary-button" href="${esc(TeacherContext.link('teacher-attendance.html')+'&offering='+encodeURIComponent(o.id))}">Attendance</a></div>
        </section>`;
      }).join('')}</article>`;
  }).join(''):'<section class="dashboard-card"><p class="workflow-empty">No courses currently assigned. An administrator can assign a lecture to your faculty record.</p></section>';
  UI.storageNotice();
})();
