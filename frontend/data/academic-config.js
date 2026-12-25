/* Academic office configuration for Yoneten V8.
   The supplied data has no official credits, sections, CLO descriptions, PLO
   mappings, or withdrawal deadlines. Configure those here before real use.
   These defaults implement the supplied assessment policy, not invented grades. */
const ACADEMIC_CONFIG = {
  weights: {Midterm:35, Sessional:25, Final:40},
  individualTarget: 50,
  cohortTarget: 65,
  plo: Array.from({length:12},(_,i)=>({id:'PLO-'+(i+1),name:'',description:'',peo:[]})),
  // Populate official program objectives and PLO-to-PEO links here.
  // e.g. peo: [{id:'PEO-1',name:'Official program objective'}]
  peo: [],
  // Fallback identifiers are placeholders, not approved syllabus outcomes.
  defaultClos: ['CLO-1','CLO-2','CLO-3'].map(id=>({id,name:'',taxonomy:[],plo:[]})),
  courses: {
    /* Populate official course configuration. For example:
    'CS-150': {
      creditHours:4,
      components:[
        {id:'theory',label:'Theory',credits:3,weights:{Midterm:35,Sessional:25,Final:40}},
        {id:'lab',label:'Laboratory',credits:1,weights:{Midterm:20,Sessional:40,Final:40}}
      ],
      clos:[{id:'CLO-1',name:'Official outcome text',taxonomy:['C3'],plo:['PLO-1']}],
      cohortTarget:65, requiresAllCLO:false
    }
    */
  },
  offerings: {
    /* For a particular offering: override the course policy, section, deadline.
    'MTH-201--2025-fall-3': {section:'A',withdrawalDeadline:'2026-10-01'}
    */
  }
};
