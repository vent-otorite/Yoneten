/* Gradebook for one selected class. The grade list and individual records
   share assessments and marks through Academic; neither stores duplicate scores. */
(() => {
  if(!TeacherContext.id)return;
  const U=University,A=Academic,UI=UniversityUI,{byId,esc}=UI,teacher=TeacherContext.id;
  const o=TeacherContext.requireClass();if(!o)return;
  const id=o.id, params=new URLSearchParams(location.search),studentId=params.get('student')||'';
  const state=()=>U.read(),course=U.course(state(),o.courseCode);
  const roster=()=>U.roster(state(),id).map(r=>r.student);
  const student=studentId&&roster().find(s=>s.id===studentId);
  if(studentId&&!student){location.replace(TeacherContext.link('teacher-grades.html',id)+'&notice=student');return;}
  const fmt=n=>n===null||n===undefined?'—':Number(n.toFixed(2)).toString();
  const percent=n=>n===null||n===undefined?'—':fmt(n)+'%';
  const markLabel=m=>!m?'Unentered':m.status==='Absent'?'Absent (0)':fmt(m.obtained);
  const gradeLabel=r=>r.letter||(r.absolute&&r.hold?'Review':'Pending');
  const back=byId('class-back');back.hidden=false;back.textContent=student?'Back to class grades':'Back to students';
  back.href=TeacherContext.link(student?'teacher-grades.html':'teacher-class.html',id);
  byId('page-title').textContent=student?student.name+' · Grades':course.name+' · Grades';
  byId('page-subtitle').textContent=course.code+' · '+A.classLabel(state(),o);
  const loading=byId('grade-loading');if(loading)loading.hidden=true;
  // Report a bad academic configuration instead of leaving an empty gradebook.
  try{A.policy(state(),id);}
  catch(err){UI.message('Cannot open this gradebook: '+err.message,'error');return;}
  if(params.get('notice')==='student')UI.message('That student is not enrolled in the selected class.','error');
  function pencil(action,assessmentId,label='Edit marks'){
    return `<button class="icon-button assessment-pencil" type="button" data-${action}="${esc(assessmentId)}" aria-label="${esc(label)}" title="${esc(label)}"><img src="assets/icons/pencil.svg" alt=""></button>`;
  }
  function renderCLO(s){
    const p=A.policy(s,id);
    const data=student?A.cloAttainment(s,id,student.id):A.cohortAttainment(s,id);
    byId('clo-panel').hidden=false;
    byId('clo-heading').textContent=student?'Individual CLO attainment':'Class-wide CLO attainment';
    byId('clo-caption').textContent=(student?'Individual achievement target: '+p.individualTarget+'%. Evaluated marks only.':'Students achieving each CLO / evaluated eligible students · target '+p.cohortTarget+'%.')+(p.placeholderClos?' CLO identifiers are placeholders until official course outcomes are configured.':'');
    byId('clo-results').innerHTML=`<div class="clo-list">${data.map(c=>{
      const label=student?c.status:c.percent===null?'Not Assessed':c.cqi?'CQI review':'Target met';
      const style=c.percent===null?'clo-missing':student?c.status==='Achieved'?'clo-achieved':'clo-warning':c.cqi?'clo-warning':'clo-achieved';
      const detail=student?fmt(c.obtained)+' / '+fmt(c.available)+' evaluated marks'+(c.scheduled>c.available?' · '+fmt(c.scheduled-c.available)+' pending':''):c.achieved+' / '+c.eligible+' evaluated students';
      return `<div class="clo-row"><div><strong>${esc(c.id)}</strong>${c.name?'<p class="clo-text">'+esc(c.name)+'</p>':''}<p class="clo-text">${esc(detail)}${c.plo.length?' · '+esc(c.plo.join(', ')):''}${c.taxonomy.length?' · '+esc(c.taxonomy.join(', ')):''}</p></div>${c.percent===null?'<span class="clo-text">No evaluated marks</span>':`<progress class="clo-meter" max="100" value="${c.percent}" aria-label="${esc(c.id)} attainment">${percent(c.percent)}</progress>`}<div><strong>${percent(c.percent)}</strong><p class="clo-text ${style}">${label}</p></div></div>`;
    }).join('')}</div>`;
  }
  function renderList(s) {
    byId('grade-list-panel').hidden=false;byId('grade-assessments').hidden=false;
    const q=byId('grade-search').value.trim().toLowerCase(),p=A.policy(s,id);
    const list=roster().filter(x=>[x.name,x.id,x.email].join(' ').toLowerCase().includes(q)).sort((a,b)=>a.id.localeCompare(b.id,undefined,{numeric:true}));
    const labels=A.categories.map(k=>({k,w:p.components.reduce((v,c)=>v+(p.components.length===1?1:c.credits/p.creditHours)*c.weights[k],0)}));
    byId('grade-list').innerHTML=list.length?`<div class="table-scroll" role="region" tabindex="0" aria-label="Class grades"><table class="workflow-table grade-table"><thead><tr><th>Roll no.</th><th>Student name</th>${labels.map(x=>`<th>${x.k}<br><span class="detail-text">/ ${fmt(x.w)}</span></th>`).join('')}<th>Total / 100</th><th>Grade</th><th>Grade points</th></tr></thead><tbody>${list.map(x=>{
      const r=A.result(s,id,x.id), url=TeacherContext.link('teacher-grades.html',id,x.id);
      return `<tr><td>${esc(x.id)}</td><td><a class="student-link" href="${esc(url)}">${esc(x.name)}</a></td>${r.groups.map(g=>`<td>${fmt(g.weighted)}${g.weighted===null?` <span class="detail-text">(${g.entered}/${g.count})</span>`:''}</td>`).join('')}<td>${r.absolute?fmt(r.percentage):'Pending'}${r.absolute&&r.absolute.rounded!==r.percentage?'<p class="detail-text">Rounded '+r.absolute.rounded+'</p>':''}</td><td><span class="grade-badge">${esc(gradeLabel(r))}</span></td><td>${r.points===null?'—':r.points.toFixed(2)}</td></tr>`;
    }).join('')}</tbody></table></div>`:'<p class="workflow-empty">No matching students.</p>';
    const as=A.assessments(s,id);
    if(byId('grade-empty-note'))byId('grade-empty-note').hidden=as.length>0;
    byId('shared-assessments').innerHTML=as.length?as.map(a=>{
      const count=roster().filter(x=>A.record(s,a.id,x.id)).length, comp=p.components.find(x=>x.id===a.component);
      return `<div class="shared-assessment-row"><div><strong>${esc(a.name)}</strong><p class="detail-text">${esc(a.category)} · ${esc(comp?.label||a.component)} · ${esc(a.allocations.map(x=>x.clo).join(', '))} · ${esc(a.taxonomy)} · ${fmt(a.total)} marks · ${count}/${roster().length} entered</p></div><div class="workflow-actions"><button type="button" class="secondary-button" data-bulk="${esc(a.id)}">Enter marks</button>${pencil('shared-edit',a.id,'Edit shared assessment')}</div></div>`;
    }).join(''):'<p class="workflow-empty">No assessments yet. Use + Add assessment / bulk marks to create one. Marks and course grades will appear after you save assessments.</p>';
  }
  function renderIndividual(s){
    byId('individual-panel').hidden=false;
    const r=A.result(s,id,student.id);
    byId('individual-name').textContent=student.name;
    byId('individual-id').textContent=student.id+' · '+student.status;
    byId('individual-summary').innerHTML=[['Course percentage',percent(r.percentage)],['Rounded percentage',r.absolute?percent(r.absolute.rounded):'Pending'],['Grade / points',gradeLabel(r)+(r.points===null?'':' / '+r.points.toFixed(2))],['Standing',r.official==='I'?'Incomplete':r.official==='W'?'Withdrawn':r.official==='FW'?'Forced withdrawal':r.hold?'CLO review':r.absolute?.standing||'Pending']].map(([k,v])=>`<div class="register-total"><p>${esc(k)}</p><strong>${esc(v)}</strong></div>`).join('');
    byId('individual-tables').innerHTML=r.components.map(c=>`<div class="grade-component">${r.components.length>1?`<h3>${esc(c.label)} · ${c.credits} credits</h3>`:''}
      ${c.groups.map(g=>`<section class="grade-category"><div class="workflow-top"><div><h3>${g.category} — ${g.weight}%</h3><p class="workflow-subtitle">${fmt(g.obtained)} / ${fmt(g.available)} raw marks · ${g.entered}/${g.count} entered · Weighted ${g.weighted===null?'pending':fmt(g.weighted)+' / '+g.weight}</p></div></div>
        ${g.entries.length?`<div class="table-scroll" role="region" tabindex="0" aria-label="${g.category} assessments"><table class="workflow-table"><thead><tr><th>Name</th><th>CLO(s)</th><th>Bloom level</th><th>Total marks</th><th>Obtained marks</th><th>Edit</th></tr></thead><tbody>${g.entries.map(({assessment:a,mark:m})=>`<tr><td>${esc(a.name)}</td><td>${a.allocations.map(x=>`<p>${esc(x.clo)} <span class="detail-text">${m?fmt(m.scores[x.clo])+' / ':''}${fmt(x.max)}</span></p>`).join('')}</td><td>${esc(a.taxonomy)}</td><td>${fmt(a.total)}</td><td>${esc(markLabel(m))}</td><td>${pencil('mark-edit',a.id)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="workflow-empty">No assessments in this category.</p>'}</section>`).join('')}</div>`).join('');
  }
  function render(){
    const s=state();if(!A.assigned(s,teacher,id)){location.replace(TeacherContext.link('teacher-students.html')+'&notice=unassigned');return;}
    student?renderIndividual(s):renderList(s);renderCLO(s);UI.storageNotice();
  }
  // Definition form used for new assessments and explicit class-wide edits.
  function detailsHTML(p,a=null) {
    const defaultComponent=a?.component||p.components[0].id;
    return `<div class="assessment-fields">
      <label class="field full-field">Assessment name<input name="assessmentName" required maxlength="120" value="${esc(a?.name||'')}" placeholder="e.g. Midterm Q1"></label>
      <label class="field">Category<select name="category" required>${A.categories.map(k=>`<option ${a?.category===k?'selected':''}>${k}</option>`).join('')}</select></label>
      <label class="field" ${p.components.length===1?'hidden':''}>Component<select name="component">${p.components.map(c=>`<option value="${esc(c.id)}" ${c.id===defaultComponent?'selected':''}>${esc(c.label)}</option>`).join('')}</select></label>
      <label class="field">Bloom taxonomy level<select name="taxonomy" required><option value="">Choose level</option>${A.taxonomy.map(t=>`<option value="${t.code}" ${a?.taxonomy===t.code?'selected':''}>${t.code} · ${esc(t.name)}</option>`).join('')}</select></label>
      <label class="field">Total marks<input type="number" name="total" min="0.000001" step="any" required value="${a?.total??''}"></label>
      <div class="full-field"><p class="workflow-subtitle">CLO marks allocation — select one or more. Allocations must sum to total marks.</p><div class="clo-allocation">${p.clos.map((c,i)=>{
        const alloc=a?.allocations.find(x=>x.clo===c.id);
        return `<div class="clo-allocation-row" data-allocation="${esc(c.id)}"><label class="clo-check"><input type="checkbox" data-clo ${alloc||!a&&i===0?'checked':''}><span>${esc(c.id)}${c.name?' · '+esc(c.name):''}</span></label><label class="field">Max marks<input type="number" data-max min="0.000001" step="any" aria-label="${esc(c.id)} maximum marks" value="${alloc?.max??''}"></label></div>`;
      }).join('')}</div><p class="inline-note" data-allocation-note></p></div></div>`;
  }
  const inputs=box=>[...box.querySelectorAll('input,select')];
  function bindAllocations(box){
    const totalInput=box.querySelector('[name="total"]'),parts=[...box.querySelectorAll('[data-allocation]')];
    function sync(){
      const checked=parts.filter(r=>r.querySelector('[data-clo]').checked);
      parts.forEach(r=>{
        const on=r.querySelector('[data-clo]').checked,m=r.querySelector('[data-max]');
        m.disabled=!on;m.required=on;m.readOnly=on&&checked.length===1;
        if(m.readOnly)m.value=totalInput.value;
      });
      const vals=checked.map(r=>Number(r.querySelector('[data-max]').value)||0);
      box.querySelector('[data-allocation-note]').textContent='Allocated '+fmt(vals.reduce((a,b)=>a+b,0))+' / '+(totalInput.value||'—')+' marks';
    }
    box.addEventListener('input',sync);sync();return sync;
  }
  function readDefinition(box){
    const value=name=>box.querySelector('[name="'+name+'"]').value;
    return {name:value('assessmentName'),category:value('category'),taxonomy:value('taxonomy'),component:value('component'),total:value('total'),
      allocations:[...box.querySelectorAll('[data-allocation]')].filter(r=>r.querySelector('[data-clo]').checked).map(r=>({clo:r.dataset.allocation,max:r.querySelector('[data-max]').value}))};
  }
  function markRowsHTML(def,students,s,assessmentId){
    return `<div class="workflow-top"><div><h3>${esc(def.name)}</h3><p class="workflow-subtitle">${esc(def.category)} · ${fmt(def.total)} total marks · ${students.length} student(s)</p></div></div>
      <p class="inline-note">Type marks directly to confirm them (including 0). Select Absent explicitly. Blank / Unentered is not a zero. Press Enter to move down a marks column.</p>
      <div class="table-scroll" role="region" tabindex="0" aria-label="Assessment mark entry"><table class="workflow-table"><thead><tr><th>Roll no.</th><th>Student</th><th>Status</th><th>Total marks</th>${def.allocations.map(x=>`<th>Obtained · ${esc(x.clo)} / ${fmt(x.max)}</th>`).join('')}<th>Obtained / ${fmt(def.total)}</th></tr></thead>
      <tbody>${students.map(st=>{
        const m=assessmentId?A.record(s,assessmentId,st.id):null,status=m?.status||'Unentered';
        return `<tr data-mark-row="${esc(st.id)}"><td>${esc(st.id)}</td><td>${esc(st.name)}</td><td><label class="field"><select data-mark-status aria-label="Mark status for ${esc(st.name)}">${['Unentered','Marked','Absent'].map(v=>`<option ${status===v?'selected':''}>${v}</option>`).join('')}</select></label></td><td>${fmt(def.total)}</td>${def.allocations.map(x=>`<td><label class="field"><input type="number" min="0" max="${x.max}" step="any" data-score="${esc(x.clo)}" aria-label="${esc(st.name+' '+x.clo+' marks')}" value="${m?.status==='Marked'?m.scores[x.clo]??'':''}" ${status==='Absent'?'disabled':''}></label></td>`).join('')}<td class="mark-total" data-obtained>${esc(markLabel(m))}</td></tr>`;
      }).join('')}</tbody></table></div>`;
  }
  function bindRows(box,def) {
    const rows=[...box.querySelectorAll('[data-mark-row]')];
    function sync(row,source){
      const status=row.querySelector('[data-mark-status]'),scores=[...row.querySelectorAll('[data-score]')];
      if(source==='score')status.value='Marked';
      if(source==='status'&&status.value!=='Marked')scores.forEach(i=>i.value='');
      scores.forEach(i=>i.disabled=status.value==='Absent');
      row.querySelector('[data-obtained]').textContent=status.value==='Absent'?'Absent (0)':status.value==='Unentered'?'Unentered':scores.some(i=>i.value==='')?'Incomplete':fmt(scores.reduce((n,i)=>n+Number(i.value),0));
    }
    rows.forEach(row=>{
      row.querySelector('[data-mark-status]').addEventListener('change',()=>sync(row,'status'));
      row.querySelectorAll('[data-score]').forEach(i=>{
        i.addEventListener('input',()=>sync(row,'score'));
        i.addEventListener('keydown',e=>{
          if(e.key==='Enter'){
            e.preventDefault();
            const next=rows.slice(rows.indexOf(row)+1).map(r=>[...r.querySelectorAll('[data-score]')].find(x=>x.dataset.score===i.dataset.score&&!x.disabled)).find(Boolean);if(next){next.focus();next.select();}
          }
        });
      });
    });
  }
  function readRows(box) {
    return [...box.querySelectorAll('[data-mark-row]')].map(r=>({studentId:r.dataset.markRow,status:r.querySelector('[data-mark-status]').value,
      scores:Object.fromEntries([...r.querySelectorAll('[data-score]')].map(x=>[x.dataset.score,x.value]))}));
  }
  function openEntry(students,selected=''){
    if(!students.length){UI.message('No enrolled students are available.','error');return;}
    const s=state(),p=A.policy(s,id),as=A.assessments(s,id);
    let prepared=null,preparedId='',previousChoice=selected;
    const d=UI.dialog(students.length===1?'Assessment entry · '+students[0].name:'Class assessment entry',
      `<div class="field-group"><label class="field">Assessment<select name="assessmentChoice"><option value="">Create new assessment</option>${as.map(a=>`<option value="${esc(a.id)}" ${selected===a.id?'selected':''}>${esc(a.name+' · '+a.category+' · '+p.components.find(c=>c.id===a.component)?.label)}</option>`).join('')}</select></label>
      <div data-definition>${detailsHTML(p)}</div>
      <p class="inline-note" data-existing-note hidden>Existing assessment details are shared across the class. This form changes only student marks.</p>
      <div class="workflow-actions"><button class="secondary-button" type="button" data-prepare>Prepare mark fields</button><button class="secondary-button" type="button" data-revise hidden>Change details</button></div>
      <div class="bulk-grid" data-marks hidden></div></div>`,
      'Save assessment marks',(fd,form)=>{
        if(!prepared)throw Error('Prepare the assessment mark fields first.');
        const rows=readRows(form.querySelector('[data-marks]'));
        if(preparedId)A.saveMarks(teacher,id,preparedId,rows);
        else A.createAssessment(teacher,id,prepared,rows);
        render();UI.message('Assessment marks saved. Grades and CLO attainment updated.','success');
      },form=>{
        const box=form.querySelector('[data-definition]'),marks=form.querySelector('[data-marks]'),choice=form.querySelector('[name="assessmentChoice"]');
        const prepare=form.querySelector('[data-prepare]'),revise=form.querySelector('[data-revise]'),save=form.querySelector('[type="submit"]'),note=form.querySelector('[data-existing-note]');
        const sync=bindAllocations(box);
        function fail(err){const el=form.querySelector('.dialog-error');el.textContent=err.message;el.hidden=false;}
        function clearError(){form.querySelector('.dialog-error').hidden=true;}
        function unlock(){
          prepared=null;preparedId='';save.disabled=true;marks.hidden=true;marks.replaceChildren();
          prepare.hidden=false;revise.hidden=true;box.hidden=!!choice.value;note.hidden=!choice.value;
          inputs(box).forEach(x=>x.disabled=box.hidden);
          if(!box.hidden)sync();
        }
        function showFields(){
          clearError();
          try{
            const latest=state(),existing=choice.value?A.byId(latest,choice.value):null;
            if(choice.value&&(!existing||existing.offeringId!==id))throw Error('Assessment not found.');
            const def=existing||A.definition(latest,id,readDefinition(box));
            prepared=def;preparedId=existing?.id||'';marks.innerHTML=markRowsHTML(def,students,latest,preparedId);bindRows(marks,def);
            marks.hidden=false;save.disabled=false;prepare.hidden=true;revise.hidden=!!existing;
            if(!existing)inputs(box).forEach(x=>x.disabled=true);
          }catch(err){fail(err);}
        }
        choice.addEventListener('change',()=>{
          if(prepared&&!window.confirm('Change assessment and discard unsaved mark fields?')){choice.value=previousChoice;return;}
          previousChoice=choice.value;unlock();clearError();if(choice.value)showFields();
        });
        prepare.addEventListener('click',showFields);
        revise.addEventListener('click',()=>{if(window.confirm('Change details and discard unsaved mark entries?'))unlock();});
        unlock();if(selected)showFields();
      });
    d.classList.add('academic-dialog');
  }
  function editShared(assessmentId){
    const s=state(),a=A.byId(s,assessmentId);if(!a||a.offeringId!==id)return;
    const p=A.policy(s,id);
    const d=UI.dialog('Edit shared assessment',`<p class="notice-strip">Changes apply to every student in this class. Existing marks must remain valid. Edit a student's marks separately.</p><div data-definition>${detailsHTML(p,a)}</div>`,
      'Save shared changes',(fd,form)=>{
        A.updateAssessment(teacher,id,assessmentId,readDefinition(form.querySelector('[data-definition]')));
        render();UI.message('Shared assessment updated for the class.','success');
      },form=>bindAllocations(form.querySelector('[data-definition]')));
    d.classList.add('academic-dialog');
  }
  byId('grade-search').addEventListener('input',()=>renderList(state()));
  byId('bulk-add').addEventListener('click',()=>openEntry(roster()));
  byId('individual-add').addEventListener('click',()=>openEntry([student]));
  byId('individual-tables').addEventListener('click',event=>{
    const btn=event.target.closest('[data-mark-edit]');if(btn)openEntry([student],btn.dataset.markEdit);
  });
  byId('shared-assessments').addEventListener('click',event=>{
    const e=event.target.closest('[data-shared-edit]'),b=event.target.closest('[data-bulk]');
    if(e)editShared(e.dataset.sharedEdit);else if(b)openEntry(roster(),b.dataset.bulk);
  });
  render();
})();
