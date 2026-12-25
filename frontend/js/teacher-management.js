/* Teacher Student Management: search and optional filters, then a class-scoped
   roster. Class IDs (not display names) carry context into other pages. */
(() => {
  if(!TeacherContext.id)return;
  const U=University,UI=UniversityUI,{byId,esc}=UI,id=TeacherContext.id;
  const state=U.read(),offerings=U.teacherOfferings(state,id),params=new URLSearchParams(location.search);
  const loading=byId('management-loading');
  const landing=!!byId('class-cards');
  const matches=(value,query)=>query.trim().toLowerCase().split(/\s+/).filter(Boolean).every(x=>value.toLowerCase().includes(x));
  const sort=byId('sort-order'),search=byId('management-search');
  function toggle(button,panel,otherButton,otherPanel) {
    byId(button).addEventListener('click',()=>{
      const open=byId(panel).hidden;
      byId(panel).hidden=!open;byId(button).setAttribute('aria-expanded',String(open));
      byId(otherPanel).hidden=true;byId(otherButton).setAttribute('aria-expanded','false');
    });
  }
  toggle('filter-toggle','management-filters','sort-toggle','management-sort');
  toggle('sort-toggle','management-sort','filter-toggle','management-filters');
  const distinct=(items,fn)=>[...new Set(items.map(fn))].filter(Boolean);
  const choice=(key,values,label)=>UI.options(byId(key),values.map(x=>({value:String(x),label:String(x)})),label);
  const classInfo=o=>({o,c:U.course(state,o.courseCode),h:U.cohort(state,o.cohortId),p:Academic.classMeta(state,o.id),
    count:U.roster(state,o.id).length,lectures:U.activeLectures(state,id).filter(l=>l.offeringId===o.id).length});
  if(landing) {
    // Existing V7 bookmarks with a selected offering still work.
    if(params.get('offering')){
      const selected=TeacherContext.requireClass();
      if(selected)location.replace(TeacherContext.link('teacher-class.html',selected.id));
      return;
    }
    const all=offerings.map(classInfo),sessionLabel=x=>x.h.session+' · Semester '+x.h.semester;
    const course=byId('filter-course'),batch=byId('filter-batch'),session=byId('filter-session'),section=byId('filter-section');
    UI.options(course,distinct(all,x=>x.c.code).map(code=>({value:code,label:code+' · '+U.course(state,code).name})),'All courses');
    choice('filter-batch',distinct(all,x=>x.h.batch),'All batches');
    choice('filter-session',distinct(all,sessionLabel),'All sessions');
    choice('filter-section',distinct(all,x=>x.p.section||'Not specified'),'All sections');
    function render(){
      const list=all.filter(x=>matches([x.c.name,x.c.code,Academic.classLabel(state,x.o)].join(' '),search.value)&&
        (!course.value||course.value===x.c.code)&&(!batch.value||batch.value===String(x.h.batch))&&
        (!session.value||session.value===sessionLabel(x))&&(!section.value||section.value===(x.p.section||'Not specified')));
      const compare=(a,b)=>a.c.name.localeCompare(b.c.name)||String(a.h.batch).localeCompare(String(b.h.batch));
      list.sort((a,b)=>sort.value==='course-desc'?-compare(a,b):sort.value==='batch'?String(b.h.batch).localeCompare(String(a.h.batch))||compare(a,b):sort.value==='students'?b.count-a.count||compare(a,b):compare(a,b));
      byId('management-count').textContent=list.length+' of '+all.length+' assigned classes';
      byId('class-cards').innerHTML=list.length?list.map(({o,c,h,p,count,lectures})=>`<a class="dashboard-card class-card" href="${esc(TeacherContext.link('teacher-class.html',o.id))}">
        <div class="card-header"><span class="class-icon"><img src="assets/icons/courses.svg" alt=""></span><span class="class-code">${esc(c.code)}</span></div>
        <div><h2>${esc(c.name)}</h2><p class="workflow-subtitle">Batch ${esc(h.batch)} · Semester ${esc(h.semester)}</p></div>
        <dl class="class-details"><div><dt>Academic session</dt><dd>${esc(h.session)}</dd></div><div><dt>Section</dt><dd>${esc(p.section||'Not specified')}</dd></div></dl>
        <div class="class-card-footer"><span>${count} students · ${lectures} lectures</span><img src="assets/icons/arrow-right.svg" alt=""></div></a>`).join(''):'<section class="dashboard-card workflow-card empty-grid"><p class="workflow-empty">'+(all.length?'No classes match the current search and filters.':'No classes are assigned to this teacher. Ask the administrator to assign a scheduled lecture, or switch to another faculty member.')+'</p></section>';
    }
    [course,batch,session,section,sort].forEach(s=>s.addEventListener('change',render));
    search.addEventListener('input',render);
    byId('clear-filters').addEventListener('click',()=>{[course,batch,session,section].forEach(s=>s.value='');render();});
    if(params.get('notice')==='unassigned')UI.message('That class is not assigned to this teacher.','error');
    render();
  }else{
    const o=TeacherContext.requireClass();if(!o)return;
    const c=U.course(state,o.courseCode),rows=U.roster(state,o.id),status=byId('filter-status'),attendance=byId('filter-attendance');
    byId('page-title').textContent=c.name+' · Students';
    byId('page-subtitle').textContent=c.code+' · '+Academic.classLabel(state,o);
    const back=byId('class-back');back.hidden=false;back.href=TeacherContext.link('teacher-students.html');
    byId('class-attendance').href=TeacherContext.link('teacher-attendance.html',o.id);
    byId('class-grades').href=TeacherContext.link('teacher-grades.html',o.id);
    choice('filter-status',distinct(rows,x=>x.student.status),'All statuses');
    const withAttendance=rows.map(x=>({...x,attendance:Academic.savedAttendance(state,o.id,x.student.id)}));
    function render(){
      const list=withAttendance.filter(({student:s,attendance:a})=>matches([s.name,s.id,s.email].join(' '),search.value)&&(!status.value||status.value===s.status)&&
        (!attendance.value||attendance.value==='none'&&!a||attendance.value==='low'&&a&&a.percent<75||attendance.value==='good'&&a&&a.percent>=75));
      list.sort((a,b)=>sort.value==='id'?a.student.id.localeCompare(b.student.id,undefined,{numeric:true}):sort.value==='attendance'?(a.attendance?.percent??Infinity)-(b.attendance?.percent??Infinity)||a.student.name.localeCompare(b.student.name):sort.value==='name-desc'?b.student.name.localeCompare(a.student.name):a.student.name.localeCompare(b.student.name));
      byId('management-count').textContent=list.length+' of '+rows.length+' enrolled students';
      byId('class-roster').innerHTML=list.length?`<div class="table-scroll" role="region" tabindex="0" aria-label="Class roster"><table class="workflow-table"><thead><tr><th>Student</th><th>Roll no. / ID</th><th>Status</th><th>Saved attendance</th></tr></thead><tbody>${list.map(({student:s,attendance:a})=>`<tr><td><div class="roster-name"><span class="student-avatar">${esc(UI.initials(s.name))}</span><div>${esc(s.name)}<p class="detail-text">${esc(s.email||'')}</p></div></div></td><td>${esc(s.id)}</td><td><span class="status-badge" data-status="${esc(s.status)}">${esc(s.status)}</span></td><td>${a?a.percent.toFixed(1)+'% · '+a.count+' marks':'Not recorded'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="workflow-empty">No matching enrolled students.</p>';
    }
    [status,attendance,sort].forEach(s=>s.addEventListener('change',render));
    search.addEventListener('input',render);
    byId('clear-filters').addEventListener('click',()=>{status.value=attendance.value='';render();});render();
  }
  if(loading)loading.hidden=true;
  UI.storageNotice();
})();
