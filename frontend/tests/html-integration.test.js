/* Release integration test: loads actual HTML, executes its local script tags
   in their declared order, uses a small DOM test model (not a web browser).
   Unlike stubbed page tests, missing elements, misordered scripts, bad hrefs,
   and broken dialog callbacks fail this test. No dependencies or real storage. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const storage=new Map(),origin='http://localhost:8000/';
const entities=s=>s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(_,e)=>e[0]==='#'?String.fromCodePoint(e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):Number(e.slice(1))):({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[e]||'&'+e+';'));
const voids=new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
let activeDocument;
class Evt {
  constructor(type,opts={}){this.type=type;this.bubbles=!!opts.bubbles;this.key=opts.key;this.defaultPrevented=false;}
  preventDefault(){this.defaultPrevented=true;}
}
class TextNode{
  constructor(s){this.textContent=entities(s);this.parentElement=null;}
}
class Element {
  constructor(tag,attrs={}){this.tagName=tag.toUpperCase();this.attrs=attrs;this.parentElement=null;this.nodes=[];this.listeners={};this.style={setProperty(){}};this._value=undefined;}
  get children(){return this.nodes.filter(x=>x instanceof Element);}
  get textContent(){return this.nodes.map(x=>x.textContent).join('');}
  set textContent(v){this.replaceChildren(new TextNode(String(v??'')));}
  get innerHTML(){return this.nodes.map(x=>x instanceof Element?'<'+x.tagName.toLowerCase()+Object.entries(x.attrs).map(([k,v])=>' '+k+'="'+v+'"').join('')+'>'+x.innerHTML+'</'+x.tagName.toLowerCase()+'>':x.textContent).join('');}
  set innerHTML(v){this.replaceChildren(...parse(String(v)).nodes);}
  append(...nodes){for(let n of nodes){if(typeof n==='string')n=new TextNode(n);n.parentElement=this;this.nodes.push(n);}}
  replaceChildren(...nodes){this.nodes.forEach(n=>n.parentElement=null);this.nodes=[];this._value=undefined;this.append(...nodes);}
  getAttribute(k){return Object.hasOwn(this.attrs,k)?this.attrs[k]:null;}
  hasAttribute(k){return this.getAttribute(k)!==null;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  removeAttribute(k){delete this.attrs[k];}
  get id(){return this.getAttribute('id')||'';}
  get name(){return this.getAttribute('name')||'';}
  get href(){return this.getAttribute('href')||'';}
  set href(v){this.setAttribute('href',v);}
  get className(){return this.getAttribute('class')||'';}
  set className(v){this.setAttribute('class',v);}
  get classList(){const el=this;return {contains:c=>el.className.split(/\s+/).includes(c),add:(...cs)=>{el.className=[...new Set([...el.className.split(/\s+/).filter(Boolean),...cs])].join(' ');},toggle:(c,on)=>{const yes=on??!el.classList.contains(c);el.className=[...new Set([...el.className.split(/\s+/).filter(x=>x&&x!==c),...(yes?[c]:[])])].join(' ');return yes;}};}
  get dataset(){return Object.fromEntries(Object.entries(this.attrs).filter(([k])=>k.startsWith('data-')).map(([k,v])=>[k.slice(5).replace(/-([a-z])/g,(_,x)=>x.toUpperCase()),v]));}
  get hidden(){return this.hasAttribute('hidden');}
  set hidden(v){v?this.setAttribute('hidden',''):this.removeAttribute('hidden');}
  get disabled(){return this.hasAttribute('disabled');}
  set disabled(v){v?this.setAttribute('disabled',''):this.removeAttribute('disabled');}
  get checked(){return this.hasAttribute('checked');}
  set checked(v){v?this.setAttribute('checked',''):this.removeAttribute('checked');}
  get options(){return this.querySelectorAll('option');}
  get value(){
    if(this._value!==undefined)return this._value;
    if(this.tagName==='SELECT'){const o=this.options.find(x=>x.hasAttribute('selected'))||this.options[0];return o?.value??'';}
    if(this.tagName==='OPTION')return this.getAttribute('value')??this.textContent.trim();
    return this.getAttribute('value')??'';
  }
  set value(v){this._value=String(v);}
  get elements(){return Object.fromEntries(this.querySelectorAll('[name]').map(x=>[x.name,x]));}
  get isConnected(){let n=this;while(n.parentElement)n=n.parentElement;return n===activeDocument?.root;}
  matches(selector){
    // This test model implements only selectors used in our own pages.
    if(selector.includes(':not(')){
      const m=selector.match(/:not\(([^)]+)\)/);if(m&&this.matches(m[1]))return false;
      selector=selector.replace(m[0],'');
    }
    const attrs=[...selector.matchAll(/\[([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]+)))?\]/g)];
    for(const [,key,dq,sq,bare] of attrs){if(!this.hasAttribute(key))return false;const val=dq??sq??bare;if(val!==undefined&&this.getAttribute(key)!==val)return false;}
    selector=selector.replace(/\[[^\]]+\]/g,'');
    const tag=selector.match(/^[\w-]+/);
    if(tag&&this.tagName!==tag[0].toUpperCase())return false;
    for(const m of selector.matchAll(/\.([\w-]+)/g))if(!this.classList.contains(m[1]))return false;
    for(const m of selector.matchAll(/#([\w-]+)/g))if(this.id!==m[1])return false;
    return true;
  }
  querySelectorAll(selector){
    const choices=selector.split(',').map(s=>s.trim()),result=[];
    function walk(e){for(const x of e.children){if(choices.some(s=>x.matches(s)))result.push(x);walk(x);}}
    walk(this);return result;
  }
  querySelector(s){return this.querySelectorAll(s)[0]||null;}
  closest(s){let n=this;while(n){if(n.matches(s))return n;n=n.parentElement;}return null;}
  contains(x){while(x){if(x===this)return true;x=x.parentElement;}return false;}
  addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);}
  dispatchEvent(event){
    if(!event.target)event.target=this;
    event.currentTarget=this;
    for(const fn of this.listeners[event.type]||[])fn(event);
    if(event.bubbles&&this.parentElement)this.parentElement.dispatchEvent(event);
    return !event.defaultPrevented;
  }
  click(){if(this.disabled)return;const e=new Evt('click',{bubbles:true});if(this.dispatchEvent(e)&&this.tagName==='BUTTON'&&this.getAttribute('type')==='submit')this.closest('form')?.dispatchEvent(new Evt('submit',{bubbles:true}));}
  fill(v,type='input'){this.value=v;this.dispatchEvent(new Evt(type,{bubbles:true}));}
  focus(){activeDocument.activeElement=this;}
  select(){}
  showModal(){this.setAttribute('open','');}
  close(){this.removeAttribute('open');this.dispatchEvent(new Evt('close'));}
  remove(){if(this.parentElement){const p=this.parentElement;p.nodes=p.nodes.filter(x=>x!==this);this.parentElement=null;}}
}
function parse(html){
  const root=new Element('document'),stack=[root];let pos=0;
  const tags=/<(?:!--[\s\S]*?--|![^>]*|\/?[A-Za-z][\w:-]*(?:\s+(?:"[^"]*"|'[^']*'|[^'">])*)?\s*\/?)>/g;
  for(const match of html.matchAll(tags)){
    if(match.index>pos)stack.at(-1).append(new TextNode(html.slice(pos,match.index)));
    pos=match.index+match[0].length;
    const token=match[0];if(token.startsWith('<!'))continue;
    const close=token.startsWith('</'),name=token.match(/^<\/?([\w:-]+)/)[1].toLowerCase();
    if(close){const i=stack.findLastIndex(x=>x.tagName===name.toUpperCase());if(i>0)stack.length=i;continue;}
    const attrs={};
    const part=token.slice(name.length+1,-1);
    for(const a of part.matchAll(/([^\s=\/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))attrs[a[1].toLowerCase()]=entities(a[2]??a[3]??a[4]??'');
    const el=new Element(name,attrs);stack.at(-1).append(el);if(!voids.has(name)&&!token.endsWith('/>'))stack.push(el);
  }
  if(pos<html.length)stack.at(-1).append(new TextNode(html.slice(pos)));return root;
}
class FormDataMock{
  constructor(form){this.entries=new Map();for(const c of form.querySelectorAll('[name]'))if(!c.disabled&&(c.getAttribute('type')!=='checkbox'||c.checked))this.entries.set(c.name,c.getAttribute('type')==='checkbox'?(c.value||'on'):c.value);}
  get(k){return this.entries.get(k)??null;}
}
function load(path,{corruptPolicy=false}={}){
  const url=new URL(path,origin),file=url.pathname.replace(/^\//,'')||'index.html';
  const root=parse(fs.readFileSync(file,'utf8'));
  const doc={root,documentElement:root.querySelector('html'),body:root.querySelector('body'),getElementById:id=>root.querySelector('#'+id),querySelector:s=>root.querySelector(s),querySelectorAll:s=>root.querySelectorAll(s),activeElement:null,createElement:tag=>new Element(tag),addEventListener:(...args)=>root.addEventListener(...args)};
  activeDocument=doc;doc.activeElement=doc.body;
  let redirect='';
  const window={localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},matchMedia:()=>({matches:false,addEventListener(){}}),confirm:()=>true,addEventListener(){}};
  const location={search:url.search,replace:v=>redirect=v};
  const context=vm.createContext({console,document:doc,window,location,URLSearchParams,Date,Event:Evt,FormData:FormDataMock,Option:function(label,value){const o=new Element('option',{value});o.textContent=label;return o;},requestAnimationFrame:fn=>fn()});
  for(const script of doc.querySelectorAll('script[src]')){
    const src=new URL(script.getAttribute('src'),url).pathname.slice(1);
    const code=fs.readFileSync(src,'utf8');
    try{vm.runInContext(code,context,{filename:src});if(corruptPolicy&&src==='data/academic-config.js')vm.runInContext("ACADEMIC_CONFIG.weights.Midterm=99;",context);}
    catch(err){throw Error(file+' failed while executing '+src+': '+err.stack);}
  }
  const $=s=>{const x=doc.querySelector(s);assert(x,file+' missing '+s);return x;};
  return {$,doc,context,redirect:()=>redirect,loadLink:s=>load($(s).href),file};
}

// Actual delivered entry screen and actual link targets, not mock TeacherContext.
let page=load('index.html');
assert(page.doc.body.textContent.includes('V8.1'));
const loginLink=page.doc.querySelectorAll('a').find(x=>x.href.includes('teacher-login.html'));
assert(loginLink);page=load(loginLink.href);
const faculty=page.doc.querySelectorAll('#faculty-login-list')[0].querySelectorAll('a').find(x=>x.textContent.includes('Mr. Imran'));
assert(faculty);page=load(faculty.href);
assert.equal(page.file,'teacher.html');
const nav=page.$('.main-navigation').querySelectorAll('a');
assert.deepEqual(nav.map(a=>a.textContent.trim()),['Overview','Student Management','Courses']);
page=load(nav[1].href);
assert.equal(page.file,'teacher-students.html');assert.equal(page.$('#class-cards').querySelectorAll('a').length,3);
page.$('#management-search').fill('math 2025');assert.equal(page.$('#class-cards').querySelectorAll('a').length,1);
const card=page.$('#class-cards').querySelector('a');assert(card.href.includes('MTH-201--2025-fall-3'));
const classURL=card.href;page=load(classURL);
assert.equal(page.file,'teacher-class.html');assert(page.$('#class-roster').textContent.includes('Ayesha Khan'));
assert(page.$('#class-attendance').href.includes('MTH-201--2025-fall-3'));assert(page.$('#class-grades').href.includes('MTH-201--2025-fall-3'));
const attendanceURL=page.$('#class-attendance').href,gradesURL=page.$('#class-grades').href;
assert.equal(page.doc.querySelector('#offering-picker'),null);
console.log('PASS: actual role picker → teacher overview → Student Management → selected class links and search.');
page=load(attendanceURL);
assert(!page.$('#calendar-workspace').hidden);
page.$('[data-date="2026-12-10"]').click();
assert(!page.$('#register-panel').hidden);
page.$('#all-present').click();page.$('#save-register').click();
assert(page.$('#save-status').textContent.includes('Last saved'));
page=load(attendanceURL);page.$('[data-date="2026-12-10"]').click();assert(page.$('#register-subtitle').textContent.includes('Saved register'));
console.log('PASS: actual contextual calendar → attendance save → reopened saved register.');
// Load main gradebook and invoke the *actual* assessment dialog and submit callback.
page=load(gradesURL);assert(!page.$('#grade-list-panel').hidden);assert(page.$('#grade-list').textContent.includes('Ayesha Khan'));
page.$('#bulk-add').click();
assert(page.$('dialog').hasAttribute('open'));
page.$('[name="assessmentName"]').fill('Integration quiz');
page.$('[name="category"]').fill('Sessional','change');
page.$('[name="taxonomy"]').fill('C2','change');
page.$('[name="total"]').fill('10');
page.$('[data-prepare]').click();
assert(!page.$('[data-marks]').hidden);assert.equal(page.doc.querySelectorAll('[data-mark-row]').length,4);
const ayesha=page.$('[data-mark-row="S-1001"]'),bilal=page.$('[data-mark-row="S-1002"]'),sara=page.$('[data-mark-row="S-1003"]');
ayesha.querySelector('[data-score]').fill('8.5');
bilal.querySelector('[data-score]').fill('0');
sara.querySelector('[data-mark-status]').fill('Absent','change');
page.$('button[type="submit"]').click();
assert.equal(page.doc.querySelector('dialog'),null,'Assessment save should close the dialog');
assert(page.$('#shared-assessments').textContent.includes('Integration quiz'));assert(page.$('#workflow-message').textContent.includes('saved'));
page=load(gradesURL);assert(page.$('#shared-assessments').textContent.includes('Integration quiz'));
const studentLink=page.$('#grade-list').querySelectorAll('a').find(x=>x.textContent.includes('Ayesha Khan'));assert(studentLink);
const studentURL=studentLink.href;page=load(studentURL);
assert(page.$('#individual-tables').textContent.includes('8.5'));assert(page.$('#individual-tables').textContent.includes('Integration quiz'));
page.$('[data-mark-edit]').click();assert.equal(page.$('[data-score]').value,'8.5');
page.$('[data-score]').fill('99');page.$('button[type="submit"]').click();
assert(page.$('dialog').hasAttribute('open'));assert(page.$('.dialog-error').textContent.includes('cannot exceed'));
page.$('[data-score]').fill('9');page.$('button[type="submit"]').click();
assert.equal(page.doc.querySelector('dialog'),null);assert(page.$('#individual-tables').textContent.includes('9'));
page=load(gradesURL);page.$('[data-bulk]').click();assert.equal(page.$('[data-mark-row="S-1001"]').querySelector('[data-score]').value,'9');assert.equal(page.$('[data-mark-row="S-1002"]').querySelector('[data-score]').value,'0');assert.equal(page.$('[data-mark-row="S-1003"]').querySelector('[data-mark-status]').value,'Absent');
page.$('[data-close]').click();assert.equal(page.doc.querySelector('dialog'),null);
page.$('[data-shared-edit]').click();assert.equal(page.$('[name="assessmentName"]').value,'Integration quiz');
page.$('[name="assessmentName"]').fill('Integration quiz edited');
page.$('button[type="submit"]').click();assert.equal(page.doc.querySelector('dialog'),null);
assert(page.$('#shared-assessments').textContent.includes('Integration quiz edited'));
page=load(studentURL);assert(page.$('#individual-tables').textContent.includes('Integration quiz edited'));assert(page.$('#individual-tables').textContent.includes('9'));
console.log('PASS: actual gradebook modal → prepare mark fields → bulk save decimal/zero/absence → individual edit → reopen shared marks.');
page=load(gradesURL,{corruptPolicy:true});assert(page.$('#workflow-message').textContent.includes('Cannot open this gradebook'));
page=load(classURL,{corruptPolicy:true});assert(page.$('#class-roster').textContent.includes('Ayesha Khan'));
page=load(attendanceURL,{corruptPolicy:true});assert(!page.$('#calendar-workspace').hidden);
console.log('PASS: bad grading configuration reports an error without blocking roster or attendance.');
// Real admin and student result page script order and persisted assessment state.
page=load('grades.html?v=8.1');
const courseSelect=page.$('[data-pick="course"]');courseSelect.fill('MTH-201','change');
page.$('[data-pick="batch"]').fill('2025','change');
page.$('[data-pick="session"]').fill('MTH-201--2025-fall-3','change');
assert(page.$('#admin-grade-list').textContent.includes('Ayesha Khan'));
assert(page.$('#admin-grade-list').textContent.includes('Pending'));
page.$('[data-history="S-1001"]').click();assert(!page.$('#admin-history').hidden);
assert(page.$('#admin-history-content').textContent.includes('Mathematics'));
page=load('student/results.html?v=8.1');
assert(page.$('#personal-academic-content').textContent.includes('Mathematics'));
assert(page.$('#personal-attendance-history').textContent.includes('Mathematics'));
console.log('PASS: persisted records render in actual admin Grades and student Results pages.');
