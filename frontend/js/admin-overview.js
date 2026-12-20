/* Update the existing admin card structure from the shared demo records.
   The supplied course progress and illustrative performance charts remain. */
(() => {
  const state=University.read();
  const ids=new Set(state.enrollments.filter(e=>e.status==='Enrolled').map(e=>e.studentId));
  document.querySelector('.student-count').textContent=ids.size.toLocaleString();
  document.querySelectorAll('.course-progress .course').forEach((card,i)=>{const c=state.courses[i];if(!c)return;const set=new Set(state.offerings.filter(o=>o.courseCode===c.code).flatMap(o=>University.roster(state,o.id).map(r=>r.student.id)));const label=card.querySelector('.stat-label');if(label)label.textContent=set.size+' enrolled';});
  const today=University.today(),month=today.slice(0,7);
  const regs=state.registers.filter(r=>state.lectures.find(l=>l.id===r.lectureId)?.date.startsWith(month));
  const marks=regs.flatMap(r=>Object.values(r.marks));
  const numbers=document.querySelectorAll('.attendance-count'),labels=document.querySelectorAll('.attendance-summary .stat-label');
  ['Present','Absent','Leave'].forEach((status,i)=>{if(numbers[i])numbers[i].textContent=marks.filter(x=>x===status).length;if(labels[i])labels[i].textContent=status.toLowerCase();});
  const heading=document.querySelector('.attendance-calendar .card-subtitle');
  if(heading)heading.textContent=new Date(today+'T12:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'})+' · saved marks';
  const calendar=document.querySelector('.calendar-grid'),date=new Date(today+'T12:00:00'),m=date.getMonth(),y=date.getFullYear();
  const total=new Date(y,m+1,0).getDate(),offset=(new Date(y,m,1).getDay()+6)%7;
  const markedDates=new Set(regs.map(r=>state.lectures.find(l=>l.id===r.lectureId).date));
  if(calendar){
    calendar.replaceChildren();
    calendar.dataset.weeks=String(Math.ceil((offset+total)/7));
    for(let i=0;i<offset;i++)calendar.append(document.createElement('span'));
    for(let day=1;day<=total;day++){
      const d=month+'-'+String(day).padStart(2,'0'),span=document.createElement('span');
      span.className='calendar-day'+(markedDates.has(d)?' calendar-day--highlighted':'');
      span.textContent=String(day).padStart(2,'0');span.title=markedDates.has(d)?'Saved attendance register':'No saved register';calendar.append(span);
    }
  }
})();
