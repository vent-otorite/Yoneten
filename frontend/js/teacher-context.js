/* Teacher identity is selected at the demo sign-in screen and retained in
   local links. It scopes the frontend, but is not access control. */
const TeacherContext = (() => {
  const id=new URLSearchParams(location.search).get('teacher')||'';
  const t=University.teacher(University.read(),id);
  const valid=!!t?.active;
  if(!valid){location.replace('teacher-login.html?v=8.1');return {id:null,link:()=> 'teacher-login.html?v=8.1'};}
  const link=(path,offering='',student='')=>path+'?'+new URLSearchParams({teacher:t.id,...(offering?{offering}:{}),...(student?{student}:{}),v:'8.1'}).toString();
  function requireClass(){
    const id=new URLSearchParams(location.search).get('offering')||'';
    const state=University.read(),o=University.teacherOfferings(state,t.id).find(x=>x.id===id);
    if(!o)location.replace(link('teacher-students.html')+(id?'&notice=unassigned':''));
    return o||null;
  }
  document.querySelectorAll('[data-teacher-link]').forEach(a=>a.href=link(a.getAttribute('data-teacher-link')));
  const avatar=document.querySelector('.user-avatar'),name=document.querySelector('.user-name'),role=document.querySelector('.user-role');
  if(avatar)avatar.textContent=UniversityUI.initials(t.name);
  if(name)name.textContent=t.name;
  if(role)role.textContent=t.type+' faculty';
  return {id:t.id,teacher:t,link,requireClass};
})();
