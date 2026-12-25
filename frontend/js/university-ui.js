/* Common, accessible DOM helpers for the university workflow pages. */
const UniversityUI = (() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const byId = id => document.getElementById(id);
  const initials = name => String(name).trim().split(/\s+/).slice(0,2).map(n=>n[0]||'').join('').toUpperCase();
  const options = (select,items,placeholder,selected='') => {
    select.replaceChildren(new Option(placeholder,''));
    items.forEach(i=>select.append(new Option(i.label,i.value)));
    select.value=items.some(i=>i.value===selected)?selected:'';
  };
  function message(text='',kind='') {
    const el=byId('workflow-message');
    if(!el)return;
    el.textContent=text;el.className='notice-strip'+(kind?' '+kind:'');el.hidden=!text;
  }
  function report(fn,success,onSuccess) {
    try {fn(); if(onSuccess)onSuccess(); message(success,'success'); return true;}
    catch(err){message(err.message,'error');return false;}
  }
  const storageNotice = () => {
    const el=byId('storage-warning');
    if(el)el.hidden=University.storageAvailable();
  };
  const courseText=(state,o)=>{const c=University.course(state,o.courseCode);return c.code+' · '+c.name;};
  const dateText=value=>new Date(value+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  // The administrator keeps the regular dropdowns. Teachers get a search
  // button beside each dropdown, without changing the course selection flow.
  const selectFields = () => {
    if(document.body?.dataset?.portal!=='teacher') return `<div class="workflow-fields" data-picker>
      <label class="field">Course<select data-pick="course" required></select></label>
      <label class="field" data-field="batch" hidden>Batch<select data-pick="batch" required disabled></select></label>
      <label class="field" data-field="session" hidden>Academic session / semester<select data-pick="session" required disabled></select></label>
    </div>`;

    const field = (key,label,searchLabel,hidden=false) => `<div class="field" data-field="${key}" ${hidden?'hidden':''}>
      <label for="picker-${key}">${label}</label>
      <div class="picker-select-row">
        <select id="picker-${key}" data-pick="${key}" required ${hidden?'disabled':''}></select>
        <button type="button" class="icon-button picker-search-button" data-search-toggle aria-label="Search ${searchLabel}" aria-expanded="false" aria-controls="picker-search-${key}">
          <img src="assets/icons/search.svg" alt="">
        </button>
      </div>
      <div class="picker-search-panel" id="picker-search-${key}" data-search-panel hidden>
        <input type="search" data-search-input aria-label="Search ${searchLabel}" placeholder="Search ${searchLabel}..." autocomplete="off">
        <p class="picker-search-count" data-search-count aria-live="polite"></p>
        <div class="picker-search-results" data-search-results></div>
      </div>
    </div>`;
    return `<div class="workflow-fields searchable-picker" data-picker data-searchable-picker>
      ${field('course','Course','courses')}
      ${field('batch','Batch','batches',true)}
      ${field('session','Academic session / semester','sessions',true)}
    </div>`;
  };

  // Search the currently available options only. Choosing a result triggers
  // the normal change event, including the unsaved-attendance confirmation.
  function mountPickerSearch(root) {
    const picker=root.querySelector('[data-searchable-picker]');
    if(!picker)return ()=>{};
    const closeHandlers=[];
    const closeAll=()=>closeHandlers.forEach(close=>close());

    picker.querySelectorAll('[data-field]').forEach(field=>{
      const select=field.querySelector('select');
      const button=field.querySelector('[data-search-toggle]');
      const panel=field.querySelector('[data-search-panel]');
      const input=field.querySelector('[data-search-input]');
      const count=field.querySelector('[data-search-count]');
      const results=field.querySelector('[data-search-results]');
      // Keep the normal select usable even if a search control is missing.
      if(!select||!button||!panel||!input||!count||!results)return;
      let matches=[];

      function close(){
        panel.hidden=true;
        button.setAttribute('aria-expanded','false');
        input.value='';
        count.textContent='';
        results.replaceChildren();
        matches=[];
      }
      closeHandlers.push(close);

      function choose(value){
        if(value!==select.value){
          select.value=value;
          select.dispatchEvent(new Event('change',{bubbles:true}));
        }
        closeAll();
        select.focus();
      }

      function filter(){
        const terms=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
        matches=Array.from(select.options).filter(option=>{
          const label=((option.label||option.textContent)+' '+option.value).toLowerCase();
          return option.value&&!option.disabled&&terms.every(term=>label.includes(term));
        });
        results.replaceChildren();
        count.textContent=matches.length?matches.length+' matching option'+(matches.length===1?'':'s'):'No matching options';
        matches.forEach(option=>{
          const result=document.createElement('button');
          result.type='button';
          result.className='picker-search-result';
          result.textContent=option.label||option.textContent;
          result.setAttribute('aria-pressed',String(option.value===select.value));
          if(option.value===select.value)result.classList.add('is-selected');
          result.addEventListener('click',()=>choose(option.value));
          results.append(result);
        });
      }

      button.addEventListener('click',()=>{
        const wasOpen=!panel.hidden;
        closeAll();
        if(wasOpen||select.disabled)return;
        panel.hidden=false;
        button.setAttribute('aria-expanded','true');
        filter();
        input.focus();
      });
      input.addEventListener('input',filter);
      input.addEventListener('keydown',event=>{
        if(event.key==='Enter'){
          event.preventDefault();
          if(matches.length===1)choose(matches[0].value);
        }
        if(event.key==='ArrowDown'){
          const first=results.querySelector('button');
          if(first){event.preventDefault();first.focus();}
        }
      });
      field.addEventListener('keydown',event=>{
        if(event.key==='Escape'&&!panel.hidden){
          event.preventDefault();
          close();
          button.focus();
        }
      });
    });
    return closeAll;
  }
  // Select the subject, then the batch, then the session. A session identifies
  // exactly one offering; all downstream actions use the offering's stable ID.
  function mountPicker(root,getOfferings,onChange,initialId='',beforeChange=null) {
    const c=root.querySelector('[data-pick="course"]'),b=root.querySelector('[data-pick="batch"]'),s=root.querySelector('[data-pick="session"]');
    const resetSearch=mountPickerSearch(root);
    let offeringId='', previous={course:'',batch:'',session:''};
    const show=(select,visible)=>{select.closest('[data-field]').hidden=!visible;select.disabled=!visible;};
    function context(){const state=University.read();return {state,offerings:getOfferings(state)};}
    function render(values,notify=true) {
      resetSearch();
      const {state,offerings}=context();
      const courseIds=[...new Set(offerings.map(o=>o.courseCode))];
      options(c,courseIds.map(id=>({value:id,label:University.course(state,id).code+' · '+University.course(state,id).name})),'Choose a course',values.course);
      const related=offerings.filter(o=>o.courseCode===c.value);
      const batches=[...new Set(related.map(o=>University.cohort(state,o.cohortId).batch))];
      show(b,!!c.value);
      options(b,batches.map(x=>({value:x,label:'Batch '+x})),'Choose a batch',values.batch);
      const sessions=related.filter(o=>University.cohort(state,o.cohortId).batch===b.value);
      show(s,!!b.value&&!!c.value);
      options(s,sessions.map(o=>{const h=University.cohort(state,o.cohortId);return {value:o.id,label:h.session+' · Semester '+h.semester};}),'Choose a session',values.session);
      offeringId=s.value||'';
      previous={course:c.value,batch:b.value,session:s.value};
      if(notify)onChange(offeringId);
    }
    function handle(stage) {
      if(beforeChange&&!beforeChange()){render(previous,false);return;}
      const values={course:c.value,batch:stage==='course'?'':b.value,session:stage==='session'?s.value:''};
      render(values);
    }
    c.addEventListener('change',()=>handle('course'));b.addEventListener('change',()=>handle('batch'));s.addEventListener('change',()=>handle('session'));
    const initial=University.offering(University.read(),initialId);
    render(initial?{course:initial.courseCode,batch:University.cohort(University.read(),initial.cohortId).batch,session:initial.id}:{course:'',batch:'',session:''});
    return {value:()=>offeringId,refresh:()=>render(previous),reset:()=>render({course:'',batch:'',session:''})};
  }
  // Native dialog makes destructive actions explicit and keeps keyboard focus.
  function dialog(title,markup,submitLabel,onSubmit,setup=null) {
    const previous=document.activeElement;
    const d=document.createElement('dialog');d.className='workflow-dialog';
    d.setAttribute('aria-labelledby','dialog-title');
    d.innerHTML=`<form>
      <div class="dialog-heading"><h2 id="dialog-title">${esc(title)}</h2><button type="button" class="icon-button" data-close aria-label="Close dialog"><img src="assets/icons/x.svg" alt=""></button></div>
      ${markup}<p class="dialog-error" role="alert" hidden></p>
      <div class="dialog-actions"><button type="button" class="secondary-button" data-close>Cancel</button><button type="submit" class="primary-button">${esc(submitLabel)}</button></div>
    </form>`;
    document.body.append(d);const form=d.querySelector('form');
    d.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>d.close()));
    d.addEventListener('close',()=>{d.remove();if(previous?.isConnected)previous.focus();});
    form.addEventListener('submit',event=>{
      event.preventDefault();
      try {onSubmit(new FormData(form),form);d.close();}
      catch(err){const el=d.querySelector('.dialog-error');el.textContent=err.message;el.hidden=false;}
    });
    if(setup)setup(form);
    d.showModal(); return d;
  }
  function reasons(list) {return `<label class="field">Reason<select name="reason" required><option value="">Choose a reason</option>${list.map(r=>'<option>'+esc(r)+'</option>').join('')}</select></label><label class="field">Additional explanation (required for Other)<textarea name="note" rows="2" placeholder="Optional details"></textarea></label>`;}
  function rosterHTML(state,offeringId,admin=false,search='') {
    const rows=University.roster(state,offeringId).filter(({student:s})=>[s.name,s.id,s.email].join(' ').toLowerCase().includes(search.toLowerCase()));
    if(!rows.length)return '<p class="workflow-empty">No matching students in this course session.</p>';
    return `<div class="table-scroll" tabindex="0" role="region" aria-label="Course roster"><table class="workflow-table">
      <thead><tr><th>Student</th><th>Student ID</th><th>University status</th><th>GPA (sample)</th>${admin?'<th>Action</th>':''}</tr></thead>
      <tbody>${rows.map(({student:s,enrollment:e})=>`<tr><td><div class="roster-name"><span class="student-avatar" aria-hidden="true">${esc(initials(s.name))}</span><div>${esc(s.name)}<p class="detail-text">${esc(s.email)}</p></div></div></td><td>${esc(s.id)}</td><td><span class="status-badge" data-status="${esc(s.status)}">${esc(s.status)}</span></td><td>${s.gpa==null?'—':Number(s.gpa).toFixed(2)}</td>${admin?`<td><button class="danger-button" type="button" data-remove-enrollment="${esc(e.id)}">Remove</button></td>`:''}</tr>`).join('')}</tbody>
      </table></div>`;
  }
  return {esc,byId,initials,options,message,report,storageNotice,courseText,dateText,selectFields,mountPicker,dialog,reasons,rosterHTML};
})();
