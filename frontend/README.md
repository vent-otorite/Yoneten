# Yoneten University — v7

A responsive university management frontend written in understandable HTML, CSS and vanilla JavaScript. It uses the existing dark/purple Overview design, desktop dock, tablet sidebar and phone drawer.

## Run the website

**Use a local HTTP server for this version.** The different pages must share the same browser origin for enrollment, faculty, lecture and attendance edits to persist across role switches.

1. Extract the ZIP.
2. Open a terminal in the extracted `Yoneten-v7` folder.
3. Run:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/` in your browser. Stop the server with Ctrl+C. Use the same host and port each time to keep your saved demo changes. Opening HTML files directly may prevent the different pages from sharing browser storage.

Choose **Administrator**, **Teacher**, or **Student** at the sign-in screen. Teacher sign-in lists the active faculty records. Try **Mr. Imran** first: the sample includes Mathematics in two different batches/semesters, and Computer Science in another assigned offering.

## How the workflows connect

The model separates a catalog course (subject) from a **course offering**, which is the combination of a course, batch and academic session/semester. A scheduled lecture belongs to one offering, one teacher, one date, and one time interval. Attendance is saved against its unique lecture ID, not simply a course name or date.

### Administrator — Students

1. Open Students.
2. Choose a course, then a batch, then its session/semester.
3. View or search the active roster.
4. Add student: enroll an existing eligible student from that cohort, or create a new student with an ID, name and optional email.
5. Remove: choose a reason and select either the current course session only, or withdrawal from the university (all active enrollments for that student). Removed enrollments remain in the history. A university withdrawal sets the student status to Withdrawn. Course-only removal can be reversed by re-enrolling an eligible student.

### Administrator — Teachers

1. Open Teachers (the old Courses panel).
2. Add teacher: enter name, optional email, and choose Visiting or Permanent faculty.
3. Click **Assign lecture** on a faculty member.
4. Choose the course, batch, academic session/semester, date (native browser calendar), start/end times and optional classroom.
5. Save. The lecture appears in that faculty member's course list. The same teacher can have multiple lectures, subjects and cohorts.
6. **Edit** changes the selected lecture, including course/session and date/time. **Delete** cancels one lecture. **Remove session** cancels every scheduled lecture for that teacher and offering. Removal requires a reason.
7. Remove teacher: select a reason. The inactive record is retained and its scheduled lectures are cancelled. It no longer appears at teacher sign-in.

The store rejects overlapping scheduled times for the same faculty member or the same course offering, duplicate enrollments, invalid dates and end times before start times. It does not yet implement a full university-wide timetable conflict solver across different offerings/electives.

### Teacher — Courses, Students and Attendance

- **Courses:** lists only offerings with scheduled lectures assigned to the selected teacher. Each course shows its batches, semesters, student counts, exact lecture dates and times.
- **Students:** choose an assigned course, batch and session to see that roster. The teacher cannot manage enrollment in this view.
- **Attendance:** choose course → batch → session. The calendar highlights dates with that teacher's assigned lectures. Select a date; if several lectures exist that day, choose the particular time. The register lists the enrolled students and starts unmarked. Select **Present**, **Absent** or **Leave** for each student, then Save attendance. All current enrolled students must be marked before saving. Existing marks are recalled when reopening the same lecture. Marks from different lectures and sessions are independent.
- **Grades:** shows the supplied overall sample GPAs for the selected course's enrolled students; subject-specific grades have not been supplied.
- **Overview:** keeps the shared dashboard layout and derives assigned course count, unique enrolled students, pending registers and attendance from the selected teacher's local data.

The admin Attendance page uses the same workflow for all course offerings and allows viewing archived saved registers as read-only records.

### Student portal

The existing Ayesha Khan demo identity displays current course enrollments, assigned lecture dates and faculty, and saved personal attendance in Results. Its Overview uses the existing responsive card layout with the connected schedule and course progress. The original sample academic scores, GPA and assignment records remain as historical/demo data; no actual assignment submission or course-specific grade-editing backend is added.

## Historical records and privacy

- Dropping an enrollment never silently deletes previous marks.
- If a lecture with saved attendance is moved to another course/session/date/time, the old lecture and register are archived and a new scheduled lecture is created. Room-only edits retain the existing register.
- Faculty and lecture removals cancel active assignments instead of hard-deleting historical marks.
- Historical attendance is preserved when enrollments change. An open active register uses the current roster; prior marks of removed students are shown separately. This prototype does not reconstruct an effective-date enrollment roster for historical lectures.
- The personal student view only displays the existing sample student account. Faculty/demo roles are selected locally, **not authenticated**.

**This is a frontend prototype, not a production university system.** Data is persisted in browser `localStorage` under `yoneten-university-v7`; it is not synchronized across devices or concurrent users and is not protected by real authorization. Do not put sensitive real student/faculty records into the demo. Local storage can be cleared by the browser. When unavailable, the store falls back to in-memory records for the current page only.

## Sample data and implementation choices

The original six course names and eight student records, sample scores and reference JSON files remain. The new `data/university-seed.js` is the editable university prototype seed. Because actual university enrollment and faculty schedules were not provided, two illustrative university cohorts were created (Batch 2025/Fall 2026/Semester 3 and Batch 2026/Fall 2026/Semester 1), with sample faculty types, enrollments, assigned dates and times. These mappings are not verified real university records. No external datasets were introduced.

The admin Overview enrollment count and monthly attendance marks are derived from the local model; the pre-existing illustrative trend chart, sample notice/events, top performer and syllabus coverage remain sample values.

## Code structure

```text
Yoneten-v7/
├── index.html                    Role selection
├── teacher-login.html            Choose active demo faculty
├── overview.html                 Admin Overview
├── students.html                 Admin enrollment management
├── teachers.html                 Admin faculty and lecture management
├── attendance.html               Admin course/lecture attendance
├── grades.html                   Original sample GPA snapshot
├── settings.html                 University profile/settings demo
├── courses.html                  Compatibility redirect to Teachers
├── teacher.html                  Teacher Overview
├── teacher-courses.html          Assigned courses, sessions and lectures
├── teacher-students.html         Course-specific roster
├── teacher-attendance.html       Calendar and attendance register
├── teacher-grades.html           Course-specific sample GPA roster
├── student/                      Personal demo pages
├── data/
│   ├── university-seed.js        Shared editable prototype seed
│   └── *.json                    Original reference datasets
├── css/
│   ├── styles.css                Shared theme, cards and navigation
│   ├── overview.css              Height-aware desktop dashboards
│   ├── role-overview.css         Role dashboard visuals
│   ├── pages.css                 Shared internal-page components
│   ├── login.css                 Role selection
│   ├── student.css               Student components
│   ├── university.css            Forms, faculty, calendar and registers
│   ├── phone.css                 Phone layout
│   └── tablet.css                Tablet layout
├── js/
│   ├── university-store.js       Single shared data model and validation
│   ├── university-ui.js          Form, selector, dialog and roster helpers
│   ├── course-roster.js          Admin and teacher roster workflows
│   ├── faculty.js               Faculty/lecture management
│   ├── lecture-attendance.js     Calendar and register workflow
│   ├── teacher-context.js        Demo faculty identity and links
│   ├── teacher-login.js          Active faculty picker
│   ├── teacher-courses.js        Assigned offerings
│   ├── teacher-overview.js       Teacher metrics
│   ├── admin-overview.js         Connected admin metrics
│   ├── student-university.js     Personal enrolled courses and saved marks
│   ├── navigation.js            Responsive sidebar
│   └── assignments.js           Sample assignment status filter
├── assets/                      Local icons and chart images
└── tests/
    ├── workflow.test.js         Dependency-free data-layer checks
    └── ui-flow.test.js          Mocked selector/calendar interaction checks
```

From the project directory, run the included test if Node.js is installed:

```sh
node tests/workflow.test.js
node tests/ui-flow.test.js
```

The tests use mock browser storage, so it doesn't change your real demo data. Static checks covered all 20 HTML pages and local references, JavaScript syntax, branding, role navigation and data consistency. The data-layer test covers enrollment, withdrawal, faculty addition/removal, lecture assignments, overlapping schedules, persistence, status validation and historical register retention. The mocked UI test covers teacher-filtered selection, course/batch/session progression, calendar date selection, register scoping and saving each of the three attendance statuses. Live visual and click-through browser testing was unavailable in this environment; please verify the responsive layout in your target browser.

## Limitations / next implementation steps

Real sign-in, server-side roles and access control, a database, multi-user synchronization, university-managed course catalog/batch CRUD, effective-date enrollment history, real assignment submissions and grade editing are future backend work. Admin settings, original notices, and some supplied illustrative charts are still sample frontend features. The existing online Outfit font has a system fallback.
