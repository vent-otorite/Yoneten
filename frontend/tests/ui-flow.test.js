/* Lightweight DOM mocks test workflow wiring without a browser dependency.
   Visual layout and actual browser accessibility still require a browser. */
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const store=new Map();
const ctx=vm.createContext({console,URLSearchParams,Date,Option:function(label,value){this.label=label;this.value=value;},
 window:{localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},confirm:()=>true,addEventListener(){}},
 document:{},location:{search:''}});
vm.runInContext(fs.readFileSync('data/university-seed.js','utf8')+'\n'+fs.readFileSync('js/university-store.js','utf8')+'\n'+fs.readFileSync('js/university-ui.js','utf8')+'\nthis.U=University;this.UI=UniversityUI;',ctx);
function field(){
 const label={hidden:false};return {opts:[],value:'',disabled:false,events:{},closest(){return label},
 replaceChildren(...x){this.opts=x;this.value='';},append(x){this.opts.push(x);},addEventListener(k,f){this.events[k]=f;},change(v){this.value=v;this.events.change();}};
}
const course=field(),batch=field(),session=field();
const root={querySelector(sel){return {'[data-pick="course"]':course,'[data-pick="batch"]':batch,'[data-pick="session"]':session}[sel];}};
let selected='',allowed=true;
const picker=ctx.UI.mountPicker(root,s=>ctx.U.teacherOfferings(s,'T-1001'),id=>selected=id,'',()=>allowed);
assert(course.opts.some(o=>o.value==='MTH-201'));assert(!course.opts.some(o=>o.value==='PHY-210'));assert(batch.disabled&&session.disabled);
course.change('MTH-201');assert(!batch.disabled&&session.disabled);assert(batch.opts.some(o=>o.value==='2025'));assert(batch.opts.some(o=>o.value==='2026'));
batch.change('2025');assert(!session.disabled);
session.change('MTH-201--2025-fall-3');assert.equal(selected,'MTH-201--2025-fall-3');
allowed=false;course.change('CS-150');assert.equal(picker.value(),'MTH-201--2025-fall-3');
allowed=true;course.change('CS-150');assert.equal(picker.value(),'');assert(session.disabled);
console.log('PASS: progressive course/batch/session chooser and teacher-scoped options.');
// Run the actual lecture-attendance page script with the store and simulated UI events.
const elements=new Map();
const elem=id=>{if(!elements.has(id))elements.set(id,{id,hidden:false,innerHTML:'',textContent:'',events:{},addEventListener(k,f){this.events[k]=f;},querySelectorAll(){return[];},click(target={}){this.events.click({target:{closest:()=>target}});}});return elements.get(id);};

const U=ctx.U;
const UI={...ctx.UI,byId:elem,selectFields:()=>'',mountPicker:()=>{throw Error('Teacher attendance must not show a course picker');},
 message:(s)=>{elem('workflow-message').textContent=s||'';},report:(fn,success,onSuccess)=>{try{fn();onSuccess();elem('workflow-message').textContent=success;return true;}catch(e){elem('workflow-message').textContent=e.message;return false;}},storageNotice(){}};
const flow=vm.createContext({University:U,UniversityUI:UI,Academic:{classLabel:(state,o)=>U.cohortLabel(U.cohort(state,o.cohortId))},TeacherContext:{id:'T-1001',requireClass:()=>U.teacherOfferings(U.read(),'T-1001').find(o=>o.id==='MTH-201--2025-fall-3'),link:(path,offering)=>path+'?teacher=T-1001&offering='+offering},document:{body:{dataset:{portal:'teacher'}}},location:{search:''},URLSearchParams,Date,window:{confirm:()=>true,addEventListener(){}}});
vm.runInContext(fs.readFileSync('js/lecture-attendance.js','utf8'),flow);
assert(elem('attendance-back').href.includes('teacher-class.html?teacher=T-1001&offering=MTH-201--2025-fall-3'));
assert(!elem('calendar-workspace').hidden);
assert(elem('calendar-days').innerHTML.includes('data-date="2026-12-10"'));
elem('calendar-days').click({dataset:{date:'2026-12-10'},disabled:false});
assert(!elem('register-panel').hidden);assert(elem('register-title').textContent.includes('10 Dec 2026'));
const roster=U.roster(U.read(),'MTH-201--2025-fall-3');
assert(roster.every(({student})=>elem('register-students').innerHTML.includes(student.name)));
assert(!elem('register-students').innerHTML.includes('Fatima Noor'));
elem('save-register').click();assert(elem('save-status').textContent.includes('Mark every'));
roster.forEach(({student},i)=>elem('register-students').click({dataset:{student:student.id,mark:['Present','Absent','Leave'][i%3]}}));
elem('save-register').click();assert(U.register(U.read(),'L-0001'));
assert.equal(U.register(U.read(),'L-0001').marks[roster[2].student.id],'Leave');
elem('calendar-days').click({dataset:{date:'2026-12-17'},disabled:false});
assert(!U.register(U.read(),'L-0002'));assert(elem('register-students').innerHTML.includes('Unmarked'));
console.log('PASS: simulated calendar day selection, exact student roster, unmarked validation, Present/Absent/Leave saving, and independent lecture registers.');
