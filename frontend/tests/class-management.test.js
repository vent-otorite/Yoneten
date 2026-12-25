/* Actual page scripts against a small mock DOM. This verifies routing, filter
   results, grade list and individual rendering. No live browser dependency. */
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const storage=new Map(),window={localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},confirm:()=>true};
const ctx=vm.createContext({console,URLSearchParams,Date,window,document:{},Option:function(label,value){this.label=label;this.value=value}});
vm.runInContext(['data/university-seed.js','js/university-store.js','data/academic-config.js','js/academic-store.js','js/university-ui.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n')+'\nthis.U=University;this.A=Academic;this.UI=UniversityUI;',ctx);
const {U,A}=ctx,teacher='T-1001',id='MTH-201--2025-fall-3',other='MTH-201--2026-fall-1';
const link=(path,offering='',student='')=>path+'?teacher='+teacher+(offering?'&offering='+offering:'')+(student?'&student='+student:'');
class Element {
  constructor(id){this.id=id;this.hidden=false;this.value='';this.innerHTML='';this.textContent='';this.events={};this.attrs={};this.options=[];}
  replaceChildren(...x){this.options=x;this.value='';this.innerHTML='';}
  append(x){this.options.push(x);}
  addEventListener(k,fn){this.events[k]=fn;}
  setAttribute(k,v){this.attrs[k]=v;}
  trigger(k,target){this.events[k]?.({target:{closest:()=>target}});}
  set(v,k='change'){this.value=v;this.trigger(k);}
}
function page(script,query,landing=false,initial={}){
  const elements=new Map(),el=key=>{if(!elements.has(key))elements.set(key,new Element(key));return elements.get(key)};
  const byId=key=>key==='class-cards'&&!landing?null:el(key);
  let redirect='',dialog;
  const location={search:query,replace:v=>redirect=v},params=new URLSearchParams(query);
  const UI={...ctx.UI,byId,storageNotice(){},message(t){el('workflow-message').textContent=t||''},
    dialog(title,markup,submit,save,setup){dialog={title,markup,submit,save,setup};return {classList:{add(){}}};}};
  const TeacherContext={id:teacher,link,requireClass(){
    const o=U.teacherOfferings(U.read(),teacher).find(x=>x.id===params.get('offering'));
    if(!o)location.replace(link('teacher-students.html')+'&notice=unassigned');
    return o;
  }};
  for(const [key,value] of Object.entries(initial))el(key).value=value;
  el('management-filters').hidden=el('management-sort').hidden=true;
  vm.runInContext(fs.readFileSync(script,'utf8'),vm.createContext({University:U,Academic:A,UniversityUI:UI,TeacherContext,document:{body:{dataset:{portal:'teacher'}}},URLSearchParams,window,location,Date}));
  return {el,redirect:()=>redirect,dialog:()=>dialog};
}
let p=page('js/teacher-management.js','?teacher=T-1001',true,{'sort-order':'course'});
assert.equal((p.el('class-cards').innerHTML.match(/class="dashboard-card class-card"/g)||[]).length,3);
assert(p.el('class-cards').innerHTML.includes('teacher-class.html?teacher=T-1001&amp;offering='+id));
assert(!p.el('class-cards').innerHTML.includes('PHY-210'));
p.el('management-search').set('mathematics 2025','input');assert.equal(p.el('management-count').textContent,'1 of 3 assigned classes');
p.el('management-search').set('','input');p.el('filter-course').set('MTH-201');p.el('filter-batch').set('2026');
assert.equal(p.el('management-count').textContent,'1 of 3 assigned classes');assert(p.el('class-cards').innerHTML.includes(other));
p.el('filter-session').set('Fall 2026 · Semester 3');assert(p.el('class-cards').innerHTML.includes('No classes match'));
p.el('clear-filters').trigger('click');p.el('sort-order').set('course-desc');assert(p.el('class-cards').innerHTML.indexOf('Mathematics')<p.el('class-cards').innerHTML.indexOf('Computer Science'));
p.el('filter-toggle').trigger('click');assert(!p.el('management-filters').hidden);p.el('sort-toggle').trigger('click');assert(p.el('management-filters').hidden&&!p.el('management-sort').hidden);
assert(page('js/teacher-management.js','?teacher=T-1001&offering='+id,true).redirect().includes('teacher-class.html'));
p=page('js/teacher-management.js','?teacher=T-1001&offering='+id,false,{'sort-order':'name'});
assert(p.el('page-title').textContent.includes('Mathematics'));assert(p.el('class-attendance').href.includes(id));assert(p.el('class-grades').href.includes(id));
assert(p.el('class-roster').innerHTML.includes('Ayesha Khan'));assert(!p.el('class-roster').innerHTML.includes('Fatima Noor'));
p.el('management-search').set('bilal','input');assert(p.el('class-roster').innerHTML.includes('Bilal Ahmed'));assert(!p.el('class-roster').innerHTML.includes('Ayesha Khan'));
p.el('management-search').set('','input');p.el('filter-status').set('On leave');assert(p.el('class-roster').innerHTML.includes('Hamza Ali'));assert(!p.el('class-roster').innerHTML.includes('Ayesha Khan'));
p.el('clear-filters').trigger('click');p.el('sort-order').set('id');assert(p.el('class-roster').innerHTML.indexOf('Ayesha Khan')<p.el('class-roster').innerHTML.indexOf('Bilal Ahmed'));
assert(page('js/teacher-management.js','?teacher=T-1001&offering=PHY-210--2025-fall-3').redirect().includes('notice=unassigned'));
console.log('PASS: landing search, optional course/batch/session filters, sort, class cards, contextual routes, roster search/filter/sort, and unauthorized class redirection.');
const a=A.createAssessment(teacher,id,{name:'Quiz 1',category:'Sessional',component:'course',taxonomy:'C2',total:10,allocations:[{clo:'CLO-1',max:10}]},[{studentId:'S-1001',status:'Marked',scores:{'CLO-1':8}},{studentId:'S-1002',status:'Absent'}]);
p=page('js/teacher-grading.js','?teacher=T-1001&offering='+id);
assert(!p.el('grade-list-panel').hidden&&p.el('grade-list').innerHTML.includes('Ayesha Khan'));assert(p.el('grade-list').innerHTML.includes('Pending'));
assert(p.el('clo-results').innerHTML.includes('CQI review'));
p.el('grade-search').set('bilal','input');assert(!p.el('grade-list').innerHTML.includes('Ayesha Khan'));
p.el('bulk-add').trigger('click');assert(p.dialog().markup.includes('Create new assessment'));assert(p.dialog().markup.includes('Quiz 1'));assert(p.dialog().markup.includes('Bloom taxonomy'));
p.el('shared-assessments').trigger('click',{dataset:{sharedEdit:a,bulk:a}});assert(p.dialog().title==='Edit shared assessment');assert(p.dialog().markup.includes('Changes apply to every student'));
p=page('js/teacher-grading.js','?teacher=T-1001&offering='+id+'&student=S-1001');
assert(!p.el('individual-panel').hidden);assert(p.el('individual-tables').innerHTML.includes('Midterm — 35%'));assert(p.el('individual-tables').innerHTML.includes('Sessional — 25%'));
assert(p.el('individual-tables').innerHTML.includes('Final — 40%'));assert(p.el('individual-tables').innerHTML.includes('Quiz 1'));assert(p.el('clo-results').innerHTML.includes('80%'));
p.el('individual-tables').trigger('click',{dataset:{markEdit:a}});assert(p.dialog().markup.includes('selected>Quiz 1'));assert(p.dialog().title.includes('Ayesha Khan'));
assert(page('js/teacher-grading.js','?teacher=T-1001&offering='+id+'&student=S-1005').redirect().includes('notice=student'));
console.log('PASS: grade-list and individual page rendering, search, shared versus student edit actions, assessment modal creation, CLO display and student authorization guards.');
