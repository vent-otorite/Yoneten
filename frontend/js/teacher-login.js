(() => {
  const list=document.getElementById('faculty-login-list');
  const {esc,initials}=UniversityUI;
  const teachers=University.read().teachers.filter(t=>t.active);
  list.innerHTML=teachers.length?teachers.map(t=>`<a class="role-link" href="teacher.html?teacher=${encodeURIComponent(t.id)}&amp;v=8.1"><span class="user-avatar role-icon" aria-hidden="true">${esc(initials(t.name))}</span><span><span class="role-name">${esc(t.name)}</span><span class="role-description">${esc(t.type)} faculty · ${esc(t.id)}</span></span><img class="role-arrow" src="assets/icons/arrow-right.svg" alt=""></a>`).join(''):'<p class="teacher-login-status">No active faculty. Sign in as administrator to add a teacher.</p>';
  UniversityUI.storageNotice();
})();
