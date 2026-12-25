# Yoneten University — V8.1

A responsive, dependency-free HTML/CSS/vanilla JavaScript university frontend.
V8 is a major release based on V7 and the teacher selector fix. It keeps the
dark purple design, full-page layout, desktop navigation dock, tablet sidebar,
phone drawer and existing administrator, teacher and student dashboards.

## Run and upgrade

**Corrected build:** the V8.1 ZIP contains the complete project. Stop any previous
Yoneten HTTP server with Ctrl+C before starting the new release. Do not clear
browser storage or delete your old copy.

1. Extract Yoneten-v8.1.zip into a new directory.
2. Open a terminal inside the extracted Yoneten-v8.1 folder.
3. Run:

   ```sh
   python3 serve.py
   ```

4. Open http://localhost:8000/ in your browser. Press Ctrl+Shift+R once.
5. The sign-in page and browser tab must show **V8.1**. If you still see V7 or
   V8, an old server or old folder is still open. Stop that server and use
   serve.py from the newly extracted release.

serve.py serves its own directory regardless of shell working directory, adds
no-store response headers, and reports if an existing process is using port 8000.
All local script/stylesheet links include the V8.1 release identifier to
prevent mixed cached copies. If your earlier project used a different port,
run python3 serve.py --port YOUR_PORT and use the same hostname and port.

Use the same host, protocol, port and browser profile as V7 to retain existing
local records. The storage key is intentionally still **yoneten-university-v7**.
V8 extends the saved university record with an optional academic object on the
first grading write. It does not reset enrollment, faculty, lecture or attendance
records. If you change the port or browser profile, the data will be separate.
Do not delete your original V7 folder or erase browser storage to install V8.

Choose Administrator, Teacher or Student. For a useful teacher demo, choose
**Mr. Imran**: there are three assigned offerings, including Mathematics in two
different batches. The source data contains sample students and courses but no
verified assessment-level marks, credit hours, sections or official CLO text.

## Teacher workflow

### Student Management

The old Students and Attendance navigation entries are replaced by **Student
Management**; Grades is now a contextual action rather than a separate entry.
Overview and Courses remain. The landing page shows clickable cards for the
teacher's assigned course offerings.

- Search by course code/name, batch, session, semester or section.
- Filter optionally by course, batch, academic session or section.
- Sort by course, batch or number of students.
- Open a card to reach the class's dedicated student list.
- The student-list toolbar has Search, Filter, Sort, Attendance and Grades.
  Filters cover university status and saved attendance; sort by name, roll
  number or attendance. The university's student ID is used as roll number
  because no separate official roll-number field exists.

The selected offering ID is carried in the URL together with the demo teacher
ID. The old teacher-students.html?offering=... bookmark redirects to the
appropriate class page if the teacher is assigned to it. Unknown or unassigned
class IDs return to Student Management. Faculty can still access class pages
from the existing Courses panel.

### Attendance

Choose a class, then Attendance. The exact V7 calendar, lecture-time selection,
student register, Present/Absent/Leave controls, Mark all present, unsaved
draft confirmation, save operation and historical marks are retained.
The teacher does not select the course, batch or session again. The administrator
Attendance panel continues to use the existing progressive dropdowns and can
see archived registers. Each lecture has its own independent register.

### Grades

Choose a class, then Grades. The main table uses the actual enrolled roster,
with category contributions, total, rounded result, grade and grade points.
A category is pending until all assessments currently defined in that category
have been marked (unless its configured weight is zero). The course grade stays
pending until every positive-weight category is complete. Adding further
assessments may change the calculated result; this prototype does not publish
or lock final examination results.

- Click **+ Assessment / bulk marks** to create a shared assessment or select an
  existing one. Specify name, category, Bloom taxonomy level, total marks and
  one or more CLOs. If the course has separate theory/lab components, choose
  its component.
- Allocate maximum marks to selected CLOs. With one CLO the allocation is
  automatic; with several, the allocations must sum to the assessment total.
- Choose **Prepare mark fields**. Enter per-CLO obtained marks for each student.
  A student's obtained total is the sum of those marks. The fields support
  decimal values, Tab and Enter (next row in the same marks column).
- Typing a mark sets status Marked. A confirmed zero is a valid numeric mark.
  Absent is a distinct explicit status that contributes zero; Unentered
  creates no mark record. The store rejects negative, nonnumeric, missing or
  above-maximum entered marks. Changes are validated as a batch before write.
- Save. Each individual student's record immediately uses the same assessment
  definition and stored marks. Select a student in the Grades table to view
  the Midterm, Sessional and Final tables with raw and weighted totals.
- The individual + action supports new assessment definitions (visible to the
  entire class, with marks only for the selected student) or existing definitions.
- Pencil icons beside individual assessment rows edit that student's marks.
  The shared-assessment area in the main Grades view offers a separate pencil
  action for editing a definition class-wide. Shared edits cannot invalidate
  existing awarded marks, and cannot change CLO membership once marks exist.
  Use **Enter marks** for bulk changes to an existing assessment.

A new assessment makes every currently enrolled student's result pending for
that assessment until the teacher enters marks or explicitly marks absence.
No existing marks are fabricated or converted from the old sample GPA/score.

## Academic rules

### Grading and weightages

Defaults are the supplied Midterm 35%, Sessional 25%, Final 40%. Each complete
category contributes (raw obtained / raw available) × weight. The course is
the sum of weighted contributions. When theory and laboratory are configured,
each component is calculated separately and combined by its credit hours.
Internal values retain precision; the final percentage is rounded upward
before applying the supplied absolute Punjab University scale:

| Minimum rounded % | Grade | Points |
|---:|---|---:|
| 85 | A | 4.00 |
| 80 | A- | 3.70 |
| 75 | B+ | 3.30 |
| 70 | B | 3.00 |
| 65 | B- | 2.70 |
| 61 | C+ | 2.30 |
| 58 | C | 2.00 |
| 55 | C- | 1.70 |
| 50 | D | 1.00 |
| 0 | F | 0.00 |

No relative curves are applied.

### CLO and OBE

Cognitive C1–C6, psychomotor P1–P7 and affective A1–A5 levels are supported.
CLO identifiers, official descriptions, taxonomy mapping and PLO mapping are
configurable. The configuration has 12 PLO identifiers and a field for official
PEOs and PLO-to-PEO mappings; the provided brief did not include official wording
or program-specific mappings. The fallback three CLO identifiers per course
are **placeholders** until approved definitions are entered. No official CLO
descriptions are invented.

Individual attainment = evaluated obtained CLO marks / evaluated available CLO
marks × 100. Unentered marks are excluded from evaluated totals and shown as
pending; explicit absence is zero, so it is evaluated. Default individual
achievement threshold is 50%. Class attainment = achieving evaluated students /
all eligible evaluated students. W/FW students are excluded from active cohort
CLO reporting; students without evaluated marks are not counted. Default cohort
target is 65%, and below-target outcomes are marked for CQI review.

CLO results are separate from course percentages and grades. If a course
explicitly configures requiresAllCLO:true, an otherwise complete result with
unachieved/unassessed CLOs is flagged Review and its grade points are held
pending academic review. This does not silently change its absolute percentage
or invent an alternative letter-grade conversion. CLO results are not part of
the transcript-like student result history.

### Academic office configuration

Edit **data/academic-config.js** to add approved details. These are configuration
values, not teacher-editable inputs, to preserve academic authority boundaries.
The file contains an example (commented out) of a 3+1 course with theory/lab
weights. For example, after verifying the official values:

```js
courses: {
  'CS-150': {
    creditHours: 4,
    components: [
      {id:'theory', label:'Theory', credits:3,
       weights:{Midterm:35, Sessional:25, Final:40}},
      {id:'lab', label:'Laboratory', credits:1,
       weights:{Midterm:20, Sessional:40, Final:40}}
    ],
    cohortTarget: 65,
    requiresAllCLO: false
  }
}
```

The example numbers demonstrate configuration only — they are not official
credit or weightage data. Use offerings for overrides, e.g. section and
withdrawalDeadline, approved CLOs, and course-specific weights. The actual
source dataset has no sections; until configured, the card reads "Not specified".
Each component's weights must sum to 100. When multiple components exist, their
credits must be configured. Configure components and CLO membership before
creating assessments; an incompatible later config is rejected instead of
silently orphaning existing results.

### Administrator Grades and student Results

The existing Administrator Grades panel now shows calculated course results
and a student's academic history. The old sample GPA chart is retained under a
collapsed, clearly labelled reference section. Only the admin UI offers an
official status dialog; teachers cannot set transcript codes.

- **W**: verified withdrawal before the configured official deadline, excluded
  from GPA. Without a configured deadline, a W cannot be recorded.
- **FW**: verified official forced withdrawal. Requires recorded scheduled
  attendance below 75%, and explicit administrative confirmation. Counts as
  0.00 grade points.
- **I**: verified medical/emergency missed final. Requires reason and official
  confirmation; cannot be set if all recorded final assessments are marked.
  Held incomplete until the academic office verifies and clears it in the
  next semester. Official actions are logged; clearing needs a reason too.
  No automatic withdrawal, promotion or enrollment removal is triggered.

GPA and CGPA use credit-hour-weighted points. Unknown official credits prevent
a fabricated GPA; known completed courses may show a provisional calculation.
Incomplete grades are excluded from the calculated denominator and academic
status remains pending while records are incomplete. History keeps all attempts,
replacing an eligible D, C-, F (including FW as fail) attempt in CGPA with the
new graded attempt; an unexpected duplicate passing attempt is flagged for
review. Promotion rules use the supplied semester 1 GPA thresholds 2.00/1.50
and semester 2+ CGPA thresholds 2.00/1.70; they are informational rather than
automated academic actions.

Student Results now displays the demo student's recorded course results,
GPA/CGPA and academic history. The old static sample results remain collapsed
as reference only. Saved attendance history and timetable remain connected.
No student private CLO report appears on this academic-history view.

## Existing V7 administration

Administrator Students still supports course/batch/session roster, enroll,
remove or re-enroll, university withdrawal with reasons, and enrollment history.
Administrator Teachers still supports visiting/permanent faculty, adding and
removing faculty, assigning/editing/cancelling lectures and sessions, and overlap
validation. Existing register history survives schedule and enrollment edits.
The teacher only reads current enrolled students and writes assigned lecture
attendance and class assessment marks.

## Implementation structure and modified files

New files:
- teacher-class.html — selected class student list.
- css/academic.css — responsive class cards, toolbars, grade and CLO UI.
- data/academic-config.js — academic-office course, grading and OBE configuration.
- js/academic-store.js — shared assessments, mark validation, calculation,
  transcript status and academic history.
- js/teacher-management.js — landing and roster search/filter/sort/context.
- js/teacher-grading.js — class gradebook, individual records, entry/edit dialogs.
- js/academic-results.js — admin and student academic results.
- assets/icons/pencil.svg — assessment editing action.
- tests/academic.test.js, tests/class-management.test.js — new regression tests.

Modified:
- teacher.html, teacher-courses.html, teacher-students.html,
  teacher-attendance.html, teacher-grades.html — teacher navigation and context.
- js/teacher-context.js, js/teacher-courses.js, js/lecture-attendance.js —
  class routing and attendance initialization.
- grades.html, student/results.html — connected results and official admin codes.
- js/university-ui.js and css/university.css already include the V7 selector fix.
- tests/ui-flow.test.js — class-context attendance regression.
- README.md — updated release and configuration instructions.

All other V7 files, original JSON data and existing University storage
architecture remain. No new dependencies or external datasets added.

## Automated tests

From the project root with Node.js:

```sh
node tests/workflow.test.js
node tests/ui-flow.test.js
node tests/academic.test.js
node tests/class-management.test.js
node tests/html-integration.test.js
```

The tests cover enrollment, faculty, scheduling, teacher/class scope, the
calendar/register workflow, class and roster search/filter/sort, grade-list and
individual rendering, shared assessment synchronization, atomic invalid-mark
rejection, decimal/zero/absence/incomplete entries, absolute grading and
rounding, multi-CLO allocation and attainment, alternate weights, 3+1 grading,
transcript codes, persistence, credit-weighted GPA and repeat history. The UI
tests use simulated DOM interactions. They are not a substitute for a live
browser accessibility or responsive visual test.

## Important limitations

This project is a browser-local frontend prototype, not a production university
backend. Teacher identity and admin/student roles are demo URL/navigation
contexts; guards reject unassigned class/student operations in the frontend
but cannot protect records against a user who can inspect or modify browser
storage or change demo identity. Real authentication, server-side authorization,
database and multi-user synchronization are still needed. Do not use real
sensitive student data in this demo. Existing seed enrollments and schedules
are illustrative. Official credits, sections, withdrawal deadlines and academic
outcome definitions must be configured before relying on academic decisions.
No finalization workflow, formal transcript generation, effective-date enrollment
history or official appeal/approval backend is provided. The prototype preserves
removed records but does not reconstruct a past lecture's roster. Browser
storage is local to the origin and may be cleared by the browser.

V8.1 repair checks: the new html-integration.test.js executes the real HTML
script references, not substituted page-specific functions. It tests teacher
login, navigation, search, exact class context, calendar registration, bulk
entry and decimal/zero/absence handling, invalid entry rejection, individual
mark editing, shared assessment editing and reopening, plus display in
administrator Grades and student Results. It uses a lightweight simulated DOM,
not a browser. An HTTP check also verified that the launcher served the exact
files from the new release, returned successful local asset/link responses and
sent no-cache headers. A malformed grading configuration now displays a
gradebook error without blocking class selection or attendance.

Visual verification in a live browser was unavailable in the execution
environment. The new CSS uses the existing palette, card and responsive
breakpoints; please verify actual phone, tablet and desktop presentation.
