/* Academic office and student Results use the same calculated course grades.
   CLO data is intentionally not included in transcript-like student history. */
(() => {
  const U=University,A=Academic,UI=UniversityUI,{esc,byId}=UI;
  const fmt=n=>n===null||n===undefined?'—':Number(n.toFixed(2)).toString(),gpa=n=>n===null?'—':n.toFixed(2);
  const outcome=r=>r.letter||'Pending';
  function historyHTML(state,id){
    const h=A.history(state,id),current=h.terms[h.terms.length-1];
    const pending=h.provisional?'Provisional · incomplete grades, missing credits or repeat review':'All applicable records have grades and configured credits';
    const label=h.provisional?'Pending academic review':h.promotion;
    return `<div class="register-totals academic-history-totals">${[['Latest semester GPA',current?gpa(current.gpa):'—'],['Calculated CGPA',gpa(h.cgpa)],['Academic status',label],['Records',h.entries.length]].map(([k,v])=>`<div class="register-total"><p>${esc(k)}</p><strong>${esc(v)}</strong></div>`).join('')}</div>
      <p class="notice-strip">${esc(pending)}. GPA excludes W and incomplete grades; FW counts as zero. Repeated eligible D, C- or F attempts remain visible.</p>
      ${h.terms.length?h.terms.map(t=>`<section class="grade-category"><div class="workflow-top"><div><h3>${esc(t.session)} · Semester ${t.semester}</h3><p class="workflow-subtitle">Recorded GPA: ${gpa(t.gpa)}</p></div></div>
      <div class="table-scroll" tabindex="0" role="region" aria-label="Semester results"><table class="workflow-table"><thead><tr><th>Course</th><th>Credits</th><th>Percentage</th><th>Rounded</th><th>Grade</th><th>Grade points</th><th>History</th></tr></thead><tbody>${t.entries.map(e=>`<tr><td>${esc(U.course(state,e.courseCode)?.name||e.courseCode)}<p class="detail-text">${esc(e.courseCode)}</p></td><td>${fmt(e.creditHours)}</td><td>${e.percentage===null?'—':fmt(e.percentage)+'%'}</td><td>${e.absolute?e.absolute.rounded+'%':'—'}</td><td>${esc(outcome(e))}</td><td>${gpa(e.points)}</td><td>${e.replaced?'Replaced in CGPA':e.repeatReview?'Repeat review':esc(e.enrollment)}</td></tr>`).join('')}</tbody></table></div></section>`).join(''):'<p class="workflow-empty">No course enrollment history.</p>'}`;
  }
  if(byId('personal-academic')){
    byId('personal-academic-content').innerHTML=historyHTML(U.read(),'S-1001');
    UI.storageNotice();return;
  }
  if(document.body.dataset.portal!=='admin'||!byId('admin-grade-picker'))return;
  const root=byId('admin-grade-picker'),list=byId('admin-grade-list');root.innerHTML=UI.selectFields();
  let offeringId='',historyId='';
  function renderHistory(){
    const pane=byId('admin-history');pane.hidden=!historyId;
    if(historyId){
      const state=U.read();byId('admin-history-title').textContent=U.student(state,historyId).name+' · Academic history';
      byId('admin-history-content').innerHTML=historyHTML(state,historyId);
    }
  }
  function render(){
    const state=U.read(),o=U.offering(state,offeringId);if(!o){list.replaceChildren();return;}
    const rows=state.enrollments.filter(e=>e.offeringId===offeringId).map(e=>({e,s:U.student(state,e.studentId)})).filter(x=>x.s);
    const p=A.policy(state,offeringId);
    byId('admin-grade-note').textContent=UI.courseText(state,o)+' · '+A.classLabel(state,o)+' · '+(p.creditHours===null?'Official credits not configured':p.creditHours+' credits');
    list.innerHTML=rows.length?`<div class="table-scroll" role="region" tabindex="0" aria-label="Academic results"><table class="workflow-table grade-table"><thead><tr><th>Roll no.</th><th>Student</th><th>Enrollment</th><th>Percentage</th><th>Grade</th><th>Points</th><th>Official code</th><th>Action</th></tr></thead><tbody>${rows.map(({e,s})=>{
      const r=A.result(state,offeringId,s.id),official=A.transcript(state,offeringId,s.id);
      return `<tr><td>${esc(s.id)}</td><td><button class="text-button" type="button" data-history="${esc(s.id)}">${esc(s.name)}</button></td><td>${esc(e.status)}</td><td>${r.percentage===null?'Pending':fmt(r.percentage)+'%'}</td><td>${esc(outcome(r))}</td><td>${gpa(r.points)}</td><td>${esc(official?.code||'—')}${official?.note?`<p class="detail-text">${esc(official.note)}</p>`:''}</td><td><button class="secondary-button" type="button" data-transcript="${esc(s.id)}">Official status</button></td></tr>`;
    }).join('')}</tbody></table></div>`:'<p class="workflow-empty">No enrollment history for this class.</p>';
    renderHistory();
  }
  UI.mountPicker(root,state=>state.offerings,id=>{offeringId=id;historyId='';byId('admin-history').hidden=true;byId('admin-grade-note').textContent='Choose a course, batch and session.';render();});
  list.addEventListener('click',e=>{
    const history=e.target.closest('[data-history]'),button=e.target.closest('[data-transcript]');
    if(history){historyId=history.dataset.history;renderHistory();return;}
    if(!button)return;
    const state=U.read(),id=button.dataset.transcript,student=U.student(state,id),o=U.offering(state,offeringId),p=A.policy(state,offeringId),a=A.savedAttendance(state,offeringId,id),old=A.transcript(state,offeringId,id);
    UI.dialog('Official status · '+student.name,`<p class="dialog-description">${esc(UI.courseText(state,o))}. This does not automatically withdraw an enrollment; it records an official academic result.</p>
      <div class="field-group"><label class="field">Transcript code<select name="code">${[['','Clear special code'],['W','W — Withdrawn'],['FW','FW — Forced withdrawal'],['I','I — Incomplete']].map(([v,l])=>`<option value="${v}" ${(old?.code||'')===v?'selected':''}>${l}</option>`).join('')}</select></label>
      <p class="notice-strip">Official withdrawal deadline: ${esc(p.withdrawalDeadline||'Not configured')}. Recorded attendance: ${a?fmt(a.percent)+'% ('+a.count+' saved scheduled marks)':'Not recorded'}. W requires a verified pre-deadline date; FW requires below 75%; I requires verified medical/emergency absence and must be cleared next semester.</p>
      <label class="field">Effective date<input type="date" name="date" required max="${U.today()}" value="${U.today()}"></label>
      <label class="field">Official verification / reason<textarea name="note" rows="3" required></textarea></label>
      <label class="clo-check"><input type="checkbox" name="confirmed" required> I confirm the verified official academic decision.</label></div>`,'Save official status',fd=>{
        A.setTranscriptStatus('admin',offeringId,id,fd.get('code'),fd.get('note'),fd.get('confirmed')!==null,fd.get('date'));
        render();UI.message('Official result status recorded.','success');
      });
  });
  UI.storageNotice();
})();
