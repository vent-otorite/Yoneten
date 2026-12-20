/* Faculty management. Assignment changes and removal are archived so
   previously saved registers are never silently reassigned or deleted. */
(() => {
  const UI=UniversityUI,{esc,byId}=UI;
  const output=byId('faculty-list'), search=byId('faculty-search'),type=byId('faculty-type-filter');
  function render(){
    const state=University.read();
    const query=search.value.trim().toLowerCase();
    const active=state.teachers.filter(t=>t.active&&(!query||[t.name,t.id,t.email].join(' ').toLowerCase().includes(query))&&(type.value==='all'||t.type===type.value));
    byId('faculty-count').textContent=state.teachers.filter(t=>t.active).length+' active faculty · '+University.activeLectures(state).length+' scheduled lectures';
    output.innerHTML=active.length?active.map(t=>{
      const lectures=University.activeLectures(state,t.id).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
      return `<article class="dashboard-card faculty-card">
        <div class="faculty-heading">
          <div class="faculty-identity"><span class="user-avatar" aria-hidden="true">${esc(UI.initials(t.name))}</span><div><h2>${esc(t.name)}</h2><p class="detail-text">${esc(t.id)}${t.email?' · '+esc(t.email):''}</p><div class="faculty-meta"><span class="status-badge faculty-type">${esc(t.type)} faculty</span><span class="detail-text">${lectures.length} scheduled lectures</span></div></div></div>
          <div class="workflow-actions"><button class="primary-button" type="button" data-assign="${esc(t.id)}">+ Assign lecture</button><button class="danger-button" type="button" data-remove-teacher="${esc(t.id)}">Remove teacher</button></div>
        </div>
        <div class="faculty-lectures">${lectures.length?lectures.map(l=>{
          const o=University.offering(state,l.offeringId),h=University.cohort(state,o.cohortId),saved=!!University.register(state,l.id);
          const first=lectures.find(x=>x.offeringId===l.offeringId).id===l.id;
          return `<div class="lecture-row"><div><p class="lecture-title">${esc(UI.courseText(state,o))}</p><p class="lecture-meta">${esc(University.cohortLabel(h))}</p><p class="lecture-meta">${esc(UI.dateText(l.date))} · ${esc(l.start)}–${esc(l.end)}${l.room?' · '+esc(l.room):''}${saved?' · Attendance saved':''}</p></div>
          <div class="workflow-actions"><button class="secondary-button" type="button" data-edit-lecture="${esc(l.id)}">Edit</button><button class="danger-button" type="button" data-cancel-lecture="${esc(l.id)}">Delete</button>${first?`<button class="danger-button" type="button" data-remove-offering="${esc(o.id)}" data-faculty="${esc(t.id)}">Remove session</button>`:''}</div></div>`;
        }).join(''):'<p class="workflow-empty">No scheduled lectures. Assign a course session to get started.</p>'}</div>
        ${state.lectures.some(l=>l.teacherId===t.id&&l.status==='Cancelled')?`<details class="history-block"><summary>Cancelled / rescheduled lectures</summary>${state.lectures.filter(l=>l.teacherId===t.id&&l.status==='Cancelled').map(l=>`<p class="lecture-meta">${esc(UI.courseText(state,University.offering(state,l.offeringId)))} · ${esc(UI.dateText(l.date))} · ${esc(l.cancelReason)}${University.register(state,l.id)?' · Attendance retained':''}</p>`).join('')}</details>`:''}
      </article>`;
    }).join(''):'<section class="dashboard-card"><p class="workflow-empty">No matching active faculty.</p></section>';
    const removed=state.teachers.filter(t=>!t.active);
    byId('faculty-history').innerHTML=removed.length?`<details class="dashboard-card history-block"><summary>Removed faculty (${removed.length})</summary>${removed.map(t=>`<div class="lecture-row"><div><p class="lecture-title">${esc(t.name)} · ${esc(t.type)} faculty</p><p class="lecture-meta">${esc(t.id)} · ${esc(t.removalReason)} · ${esc(t.removedOn)}</p></div><span class="status-badge" data-status="Removed">Removed</span></div>`).join('')}</details>`:'';
    UI.storageNotice();
  }
  function assign(teacherId,lectureId=null){
    const state=University.read(),t=University.teacher(state,teacherId),old=lectureId?state.lectures.find(l=>l.id===lectureId):null;
    let picker;
    UI.dialog(old?'Edit lecture assignment':'Assign lecture',`<p class="dialog-description">${esc(t.name)} · ${esc(t.type)} faculty</p>
      <div class="field-group"><div data-assignment-picker>${UI.selectFields()}</div>
      <div data-schedule-fields class="field-group" hidden>
        <div class="form-grid"><label class="field wide-field">Lecture date<input type="date" name="date" required value="${esc(old?.date||'')}" disabled></label>
        <label class="field">Start time<input type="time" name="start" required value="${esc(old?.start||'')}" disabled></label>
        <label class="field">End time<input type="time" name="end" required value="${esc(old?.end||'')}" disabled></label>
        <label class="field wide-field">Room (optional)<input name="room" maxlength="60" value="${esc(old?.room||'')}" disabled></label></div>
        ${old&&University.register(state,old.id)?'<p class="notice-strip">This lecture has saved attendance. Changing its course, session, date or times archives the original register and creates a new scheduled lecture.</p>':''}
      </div></div>`,old?'Save changes':'Add lecture',fd=>{
      University.saveLecture({teacherId,offeringId:picker.value(),date:fd.get('date'),start:fd.get('start'),end:fd.get('end'),room:fd.get('room')},lectureId);
      render();UI.message(old?'Lecture assignment updated.':'Lecture assigned to '+t.name+'.','success');
    },form=>{
      const schedule=form.querySelector('[data-schedule-fields]');
      picker=UI.mountPicker(form.querySelector('[data-assignment-picker]'),s=>s.offerings,id=>{
        schedule.hidden=!id;schedule.querySelectorAll('input').forEach(x=>x.disabled=!id);
      },old?.offeringId||'');
    });
  }
  byId('add-teacher').addEventListener('click',()=>UI.dialog('Add faculty member',`<div class="field-group">
    <label class="field">Full name<input name="name" required maxlength="100" placeholder="e.g. Dr. Ahmed"></label>
    <label class="field">University email (optional)<input type="email" name="email" maxlength="120"></label>
    <label class="field">Faculty type<select name="type" required><option value="">Choose faculty type</option><option value="Visiting">Visiting faculty</option><option value="Permanent">Permanent faculty</option></select></label></div>`,'Add teacher',fd=>{
      University.addTeacher(Object.fromEntries(fd));render();UI.message('Faculty member added. You can now assign lectures.','success');
    }));
  output.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    const state=University.read(),d=button.dataset;
    if(d.assign){assign(d.assign);return;}
    if(d.editLecture){const l=state.lectures.find(x=>x.id===d.editLecture);assign(l.teacherId,l.id);return;}
    if(d.removeOffering){
      const o=University.offering(state,d.removeOffering),t=University.teacher(state,d.faculty);
      const count=University.activeLectures(state,t.id).filter(l=>l.offeringId===o.id).length;
      UI.dialog('Remove course session assignment',`<p class="dialog-description">Remove ${esc(t.name)} from ${esc(UI.courseText(state,o))} · ${esc(University.cohortLabel(University.cohort(state,o.cohortId)))}. All ${count} scheduled lectures for this assignment will be cancelled. Saved attendance remains archived.</p><div class="field-group">${UI.reasons(['Faculty reassigned','Course dropped','Schedule correction','Other'])}</div>`,'Remove session',fd=>{University.cancelOffering(t.id,o.id,fd.get('reason'),fd.get('note'));render();UI.message('Course session assignment removed.','success');});return;
    }
    if(d.cancelLecture){
      const l=state.lectures.find(x=>x.id===d.cancelLecture),o=University.offering(state,l.offeringId);
      UI.dialog('Delete lecture assignment',`<p class="dialog-description">${esc(UI.courseText(state,o))} · ${esc(UI.dateText(l.date))}, ${esc(l.start)}–${esc(l.end)}. The assignment will be cancelled; any saved attendance is retained in history.</p><div class="field-group">${UI.reasons(['Lecture cancelled','Reassigned','Schedule correction','Other'])}</div>`,'Delete lecture',fd=>{University.cancelLecture(l.id,fd.get('reason'),fd.get('note'));render();UI.message('Lecture cancelled.','success');});return;
    }
    if(d.removeTeacher){
      const t=University.teacher(state,d.removeTeacher);
      UI.dialog('Remove faculty member',`<p class="dialog-description">Remove ${esc(t.name)} and cancel their ${University.activeLectures(state,t.id).length} scheduled lectures. Historical attendance will be retained.</p><div class="field-group">${UI.reasons(['Resignation','Contract ended','Retirement','Transferred department','Administrative correction','Other'])}</div>`,'Remove teacher',fd=>{University.removeTeacher(t.id,fd.get('reason'),fd.get('note'));render();UI.message('Faculty member removed; lecture history retained.','success');});
    }
  });
  search.addEventListener('input',render);type.addEventListener('change',render);render();
})();
