/* Tests the real data layer against persistent localStorage without touching
   real browser data. Run from the project root: node tests/academic.test.js */
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const store=new Map();
function context(){
  const c=vm.createContext({console,Date,window:{localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}}});
  vm.runInContext(['data/university-seed.js','js/university-store.js','data/academic-config.js','js/academic-store.js'].map(p=>fs.readFileSync(p,'utf8')).join('\n')+'\nthis.U=University;this.A=Academic;this.cfg=ACADEMIC_CONFIG;',c);return c;
}
const {U,A,cfg}=context(),teacher='T-1001',classId='MTH-201--2025-fall-3',other='MTH-201--2026-fall-1',s1='S-1001',s2='S-1002',s3='S-1003';
const def=(name,category,total,allocations=[{clo:'CLO-1',max:total}],component='course',taxonomy='C3')=>({name,category,total,allocations,component,taxonomy});
const mark=(id,scores)=>({studentId:id,status:'Marked',scores}),absent=id=>({studentId:id,status:'Absent'}),unentered=id=>({studentId:id,status:'Unentered'});
const close=(x,y)=>assert(Math.abs(x-y)<1e-8,x+' != '+y);
const V7=U.read();U.commit(V7);
assert(!V7.academic);assert(A.assigned(V7,teacher,classId));assert(!A.assigned(V7,'T-1002',classId));assert(!A.assigned(V7,'',classId));
assert.throws(()=>A.createAssessment('T-1002',classId,def('Forbidden','Midterm',10)),/not assigned/);
assert.throws(()=>A.createAssessment(teacher,classId,def('Invalid','Midterm',10,[{clo:'CLO-1',max:6},{clo:'CLO-2',max:5}])),/add up/);
assert.throws(()=>A.createAssessment(teacher,classId,def('Invalid','Midterm',10,[{clo:'CLO-1',max:5},{clo:'CLO-1',max:5}])),/distinct/);
assert.throws(()=>A.createAssessment(teacher,classId,def('Invalid','Midterm',10),[mark('S-1005',{'CLO-1':8})]),/not currently enrolled/);
const mid=A.createAssessment(teacher,classId,def('Midterm Q1','Midterm',35,[{clo:'CLO-1',max:20},{clo:'CLO-2',max:15}]),[mark(s1,{'CLO-1':16,'CLO-2':12}),mark(s2,{'CLO-1':0,'CLO-2':0}),absent(s3)]);
assert.equal(A.assessments(U.read(),classId).length,1);
assert.equal(A.record(U.read(),mid,s1).obtained,28);assert.equal(A.record(U.read(),mid,s2).status,'Marked');assert.equal(A.record(U.read(),mid,s2).obtained,0);assert.equal(A.record(U.read(),mid,s3).status,'Absent');
assert.equal(A.record(U.read(),mid,'S-1004'),undefined);
assert.equal(A.result(U.read(),classId,s1).percentage,null);
assert.equal(A.result(U.read(),classId,s1).groups[0].weighted,28);
assert.throws(()=>A.createAssessment(teacher,classId,def('Midterm Q1','Midterm',35)),/already exists/);
const before=JSON.stringify(A.data(U.read()));
for(const invalid of [-1,21,'',' ',Infinity]){
  assert.throws(()=>A.saveMarks(teacher,classId,mid,[mark(s1,{'CLO-1':10,'CLO-2':9}),mark(s2,{'CLO-1':invalid,'CLO-2':0})]));
  assert.equal(JSON.stringify(A.data(U.read())),before);
}
assert.throws(()=>A.saveMarks(teacher,other,mid,[mark('S-1005',{'CLO-1':1,'CLO-2':2})]),/does not belong/);
assert.throws(()=>A.saveMarks(teacher,classId,mid,[mark(s1,{'CLO-1':1,'CLO-2':1}),mark(s1,{'CLO-1':2,'CLO-2':1})]),/Duplicate/);
const sessional=A.createAssessment(teacher,classId,def('Assignments','Sessional',80,[{clo:'CLO-2',max:80}]),[mark(s1,{'CLO-2':64})]);
const final=A.createAssessment(teacher,classId,def('Final Q1','Final',40,[{clo:'CLO-3',max:40}]),[mark(s1,{'CLO-3':31.1})]);
let r=A.result(U.read(),classId,s1);close(r.groups[1].weighted,20);close(r.percentage,79.1);assert.equal(r.absolute.rounded,80);assert.equal(r.letter,'A-');assert.equal(r.points,3.7);
const clo1=r.clos.find(x=>x.id==='CLO-1'),clo2=r.clos.find(x=>x.id==='CLO-2');close(clo1.percent,80);close(clo2.percent,100*76/95);
assert.equal(clo2.available,95);assert.equal(A.cloAttainment(U.read(),classId,'S-1004')[0].status,'Not Assessed');
const cohort=A.cohortAttainment(U.read(),classId);assert.equal(cohort[0].eligible,3);assert.equal(cohort[0].achieved,1);assert.equal(cohort[0].cqi,true);
A.saveMarks(teacher,classId,mid,[mark(s2,{'CLO-1':10,'CLO-2':7.5})]);
assert.equal(A.record(U.read(),mid,s2).obtained,17.5);assert.equal(A.cohortAttainment(U.read(),classId)[0].achieved,2);
assert.equal(A.cohortAttainment(U.read(),classId)[0].cqi,false);
assert.throws(()=>A.updateAssessment(teacher,classId,mid,def('Midterm Q1','Midterm',10,[{clo:'CLO-1',max:5},{clo:'CLO-2',max:5}])),/exceed/);
assert.throws(()=>A.updateAssessment(teacher,classId,mid,def('Midterm Q1','Midterm',35,[{clo:'CLO-1',max:35}])),/membership/);
A.updateAssessment(teacher,classId,mid,def('Midterm revised','Midterm',35,[{clo:'CLO-1',max:20},{clo:'CLO-2',max:15}]));
assert.equal(A.byId(U.read(),mid).name,'Midterm revised');assert.equal(A.record(U.read(),mid,s2).obtained,17.5);
A.saveMarks(teacher,classId,final,[unentered(s1)]);
assert.equal(A.result(U.read(),classId,s1).absolute,null);assert.equal(A.record(U.read(),final,s1),undefined);
A.saveMarks(teacher,classId,final,[mark(s1,{'CLO-3':31.1})]);
for(const [value,letter] of [[100,'A'],[85,'A'],[84.1,'A'],[84,'A-'],[79.1,'A-'],[74.5,'B+'],[69.1,'B'],[64.1,'B-'],[60.1,'C+'],[57.1,'C'],[54.1,'C-'],[49.1,'D'],[49,'F'],[0,'F']])assert.equal(A.grade(value).letter,letter);
assert.equal(A.grade(null),null);assert.throws(()=>A.grade(101));
assert.equal(A.assessments(U.read(),other).length,0);
const fresh=context();assert.equal(fresh.A.record(fresh.U.read(),mid,s1).obtained,28);assert.equal(fresh.A.result(fresh.U.read(),classId,s1).letter,'A-');
assert.equal(JSON.stringify(U.read().registers),JSON.stringify(V7.registers));
assert.equal(JSON.stringify(U.read().enrollments),JSON.stringify(V7.enrollments));
console.log('PASS: shared definitions, individual/bulk synchronization, decimal and missing/zero/absent validation, permissions, atomicity, rounding, independent CLOs, CQI, class scoping and V7 migration.');
// Configured split theory/lab and different component weightages.
cfg.offerings[other]={creditHours:4,components:[{id:'theory',label:'Theory',credits:3,weights:{Midterm:35,Sessional:25,Final:40}},{id:'lab',label:'Lab',credits:1,weights:{Midterm:20,Sessional:40,Final:40}}],section:'B'};
for(const [component,score] of [['theory',80],['lab',60]])for(const category of A.categories)
  A.createAssessment(teacher,other,def(component+' '+category,category,100,[{clo:'CLO-1',max:100}],component),[mark('S-1005',{'CLO-1':score})]);
r=A.result(U.read(),other,'S-1005');close(r.percentage,75);assert.equal(r.letter,'B+');assert.equal(r.creditHours,4);assert.equal(A.policy(U.read(),other).section,'B');
cfg.offerings[other].requiresAllCLO=true;
const hold=A.result(U.read(),other,'S-1005');assert.equal(hold.absolute.letter,'B+');assert.equal(hold.letter,'Review');assert.equal(hold.points,null);
cfg.offerings[other].requiresAllCLO=false;
cfg.offerings[classId]={creditHours:3,withdrawalDeadline:'2099-01-01'};
close(A.history(U.read(),s1).cgpa,3.7);
assert.equal(A.history(U.read(),s1).provisional,true);
assert.equal(A.weightedGpa([{points:4,creditHours:3},{points:2,creditHours:1}]),3.5);
assert.equal(A.weightedGpa([{points:4,creditHours:null}]),null);
assert.equal(A.promotion(1,1.5,1.3,true),'Academic Probation');assert.equal(A.promotion(1,1.49,3,true),'Dropped');assert.equal(A.promotion(2,1,1.7,true),'Academic Probation');assert.equal(A.promotion(3,1,2,true),'Clear Promotion');
assert.throws(()=>A.setTranscriptStatus('teacher',classId,s1,'W','note',true),/administration/);
assert.throws(()=>A.setTranscriptStatus('admin',classId,s1,'W','',true),/verification/);
A.setTranscriptStatus('admin',classId,s1,'W','Verified before deadline',true);
assert.equal(A.result(U.read(),classId,s1).letter,'W');assert.equal(A.result(U.read(),classId,s1).points,null);
A.setTranscriptStatus('admin',classId,s1,'','Verified correction',true);
assert.equal(A.result(U.read(),classId,s1).letter,'A-');assert.equal(A.transcript(U.read(),classId,s1).history.length,2);
assert.throws(()=>A.setTranscriptStatus('admin',classId,s2,'FW','Official review',true),/attendance/);
U.saveAttendance('L-0001',Object.fromEntries(U.roster(U.read(),classId).map(({student:s})=>[s.id,s.id===s2?'Absent':'Present'])),teacher);
A.setTranscriptStatus('admin',classId,s2,'FW','Verified official decision',true);assert.equal(A.result(U.read(),classId,s2).points,0);
assert.throws(()=>A.setTranscriptStatus('admin',classId,s1,'I','Full final already marked',true),/fully marked/);
A.setTranscriptStatus('admin',classId,s3,'I','Verified medical emergency',true);assert.equal(A.result(U.read(),classId,s3).letter,'I');
cfg.offerings[classId].requiresAllCLO=true;
assert.equal(A.result(U.read(),classId,s1).hold,false);
assert.equal(A.result(U.read(),classId,s3).points,null);
cfg.offerings[classId].requiresAllCLO=false;
console.log('PASS: 3+1 grading, alternate weights, official status checks, configured credits, weighted GPA, promotion rules and history.');
// Import an older failed attempt from a previous semester (history only).
const past=U.read(),oldId='OLD-MTH-201';
past.cohorts.push({id:'previous',batch:'2025',session:'Spring 2026',semester:2});
past.offerings.push({id:oldId,courseCode:'MTH-201',cohortId:'previous'});
past.enrollments.push({id:'E-OLD',offeringId:oldId,studentId:s1,status:'Removed',history:[]});
past.academic.transcript.push({offeringId:oldId,studentId:s1,code:'FW',note:'Historical record',history:[]});
cfg.offerings[oldId]={creditHours:3};U.commit(past);
const history=A.history(U.read(),s1);assert(history.entries.find(x=>x.offeringId===oldId).replaced);close(history.cgpa,3.7);
console.log('PASS: repeat replacement in CGPA without erasing the previous attempt.');
