/* Administrator enrollment management and teacher read-only roster.
   Both use the same course offering and the same enrollment records. */
(() => {
  const UI=UniversityUI, {esc,byId}=UI;
  const admin=document.body.dataset.portal==='admin';
  if(!admin&&!TeacherContext.id)return;
  const teacherId=admin?null:TeacherContext.id;
  const pickerRoot=byId('offering-picker');
  pickerRoot.innerHTML=UI.selectFields();
  const output=byId('roster-content'), workspace=byId('roster-workspace'), note=byId('selection-note');
  let offeringId='';
  function render() {
    const state=University.read(),o=University.offering(state,offeringId);
    workspace.hidden=!o;
    note.hidden=!!o;
    if(!o){note.textContent=teacherId&&!University.teacherOfferings(state,teacherId).length?'No courses are currently assigned to this teacher.':'Choose a course, batch and academic session to see the enrolled students.';return;}
    const rows=University.roster(state,o.id);
    byId('roster-title').textContent=UI.courseText(state,o);
    byId('roster-subtitle').textContent=University.cohortLabel(University.cohort(state,o.cohortId))+' · '+rows.length+' enrolled';
    output.innerHTML=UI.rosterHTML(state,o.id,admin,byId('roster-search').value);
    if(admin) {
      const history=state.enrollments.filter(x=>x.offeringId===o.id&&x.status==='Removed');
      byId('roster-history').innerHTML=history.length?`<details class="history-block"><summary>Removed enrollments (${history.length})</summary><ul>${history.map(e=>{const s=University.student(state,e.studentId);return `<li class="lecture-row"><div><p class="lecture-title">${esc(s.name)} · ${esc(s.id)}</p><p class="lecture-meta">${esc(e.removalReason)}</p></div><span class="status-badge" data-status="Removed">Removed</span></li>`;}).join('')}</ul></details>`:'';
    }
    UI.storageNotice();
  }
  const picker=UI.mountPicker(pickerRoot,state=>admin?state.offerings:University.teacherOfferings(state,teacherId),id=>{offeringId=id;byId('roster-search').value='';UI.message();render();},new URLSearchParams(location.search).get('offering')||'');
  byId('roster-search').addEventListener('input',render);
  if(admin) {
    byId('add-student').addEventListener('click',()=>{
      const state=University.read(),o=University.offering(state,offeringId);
      const options=state.students.filter(s=>s.cohortId===o.cohortId&&!['Graduated','Withdrawn'].includes(s.status)&&!University.roster(state,o.id).some(r=>r.student.id===s.id));
      UI.dialog('Enroll student',`<p class="dialog-description">${esc(UI.courseText(state,o))} · ${esc(University.cohortLabel(University.cohort(state,o.cohortId)))}</p>
        <div class="field-group"><label class="field">Student record<select name="mode"><option value="existing">Existing student</option><option value="new">Create new student</option></select></label>
        <div class="field-group" data-mode="existing"><label class="field">Select student<select name="existing" required><option value="">${options.length?'Choose a student':'No eligible students in this batch'}</option>${options.map(s=>`<option value="${esc(s.id)}">${esc(s.name)} · ${esc(s.id)}</option>`).join('')}</select></label></div>
        <div class="field-group" data-mode="new" hidden><label class="field">Student ID<input name="id" required maxlength="30" disabled placeholder="e.g. S-1009"></label><label class="field">Full name<input name="name" required maxlength="100" disabled></label><label class="field">University email (optional)<input name="email" type="email" disabled></label></div>
        </div>`,'Enroll student',(fd)=>{University.enroll(o.id,fd.get('existing'),fd.get('mode')==='new'?{id:fd.get('id'),name:fd.get('name'),email:fd.get('email')}:null);render();UI.message('Student enrolled in this course session.','success');},form=>{
        const mode=form.elements.mode;
        if(!options.length)mode.value='new';
        function toggle(){form.querySelectorAll('[data-mode]').forEach(p=>{p.hidden=p.dataset.mode!==mode.value;p.querySelectorAll('input,select').forEach(i=>i.disabled=p.hidden);});}
        mode.addEventListener('change',toggle);toggle();
      });
    });
    output.addEventListener('click',event=>{
      const button=event.target.closest('[data-remove-enrollment]');if(!button)return;
      const state=University.read(),e=state.enrollments.find(x=>x.id===button.dataset.removeEnrollment),s=University.student(state,e.studentId);
      UI.dialog('Remove enrollment',`<p class="dialog-description">Remove ${esc(s.name)} from this course. Existing attendance records will be preserved.</p><div class="field-group">
        <label class="field">Scope<select name="scope"><option value="course">This course session only</option><option value="university">Withdraw from university — all courses</option></select></label>
        ${UI.reasons(['Dropped course','Transferred course','Withdrew from university','Administrative correction','Other'])}
        <p class="notice-strip" data-withdraw-warning hidden>This will remove every active enrollment for this student and mark their university status Withdrawn.</p></div>`,'Remove student',fd=>{
          University.removeEnrollment(e.id,fd.get('scope'),fd.get('reason'),fd.get('note'));render();UI.message('Enrollment removed; historical records retained.','success');
        },form=>{const scope=form.elements.scope;const reason=form.elements.reason;scope.addEventListener('change',()=>{
          form.querySelector('[data-withdraw-warning]').hidden=scope.value!=='university';
          UI.options(reason,(scope.value==='university'?['Withdrew from university','Transferred university','Administrative withdrawal','Other']:['Dropped course','Transferred course','Administrative correction','Other']).map(x=>({value:x,label:x})),'Choose a reason');
        });scope.dispatchEvent(new Event('change'));});
    });
  }
  UI.storageNotice();
})();
