/* Editable prototype seed. Course/student names come from the supplied datasets.
   Faculty types, university cohorts, enrollments and lecture dates are demo mappings. */
const UNIVERSITY_SEED = {
  "version": 1,
  "courses": [
    {
      "code": "MTH-201",
      "name": "Mathematics",
      "progress": 72
    },
    {
      "code": "PHY-210",
      "name": "Physics",
      "progress": 58
    },
    {
      "code": "CHM-105",
      "name": "Chemistry",
      "progress": 85
    },
    {
      "code": "ENG-120",
      "name": "English Literature",
      "progress": 40
    },
    {
      "code": "CS-150",
      "name": "Computer Science",
      "progress": 64
    },
    {
      "code": "BIO-130",
      "name": "Biology",
      "progress": 51
    }
  ],
  "cohorts": [
    {
      "id": "2025-fall-3",
      "batch": "2025",
      "session": "Fall 2026",
      "semester": 3
    },
    {
      "id": "2026-fall-1",
      "batch": "2026",
      "session": "Fall 2026",
      "semester": 1
    }
  ],
  "students": [
    {
      "id": "S-1001",
      "name": "Ayesha Khan",
      "email": "ayesha.k@school.edu",
      "attendance": 96,
      "gpa": 3.8,
      "status": "Active",
      "cohortId": "2025-fall-3",
      "legacyGrade": "Grade 10-A"
    },
    {
      "id": "S-1002",
      "name": "Bilal Ahmed",
      "email": "bilal.a@school.edu",
      "attendance": 88,
      "gpa": 3.2,
      "status": "Active",
      "cohortId": "2025-fall-3",
      "legacyGrade": "Grade 10-A"
    },
    {
      "id": "S-1003",
      "name": "Sara Malik",
      "email": "sara.m@school.edu",
      "attendance": 92,
      "gpa": 3.6,
      "status": "Active",
      "cohortId": "2025-fall-3",
      "legacyGrade": "Grade 11-B"
    },
    {
      "id": "S-1004",
      "name": "Hamza Ali",
      "email": "hamza.a@school.edu",
      "attendance": 74,
      "gpa": 2.7,
      "status": "On leave",
      "cohortId": "2025-fall-3",
      "legacyGrade": "Grade 9-C"
    },
    {
      "id": "S-1005",
      "name": "Fatima Noor",
      "email": "fatima.n@school.edu",
      "attendance": 99,
      "gpa": 3.95,
      "status": "Active",
      "cohortId": "2026-fall-1",
      "legacyGrade": "Grade 12-A"
    },
    {
      "id": "S-1006",
      "name": "Usman Tariq",
      "email": "usman.t@school.edu",
      "attendance": 81,
      "gpa": 3,
      "status": "Active",
      "cohortId": "2026-fall-1",
      "legacyGrade": "Grade 11-B"
    },
    {
      "id": "S-1007",
      "name": "Zainab Raza",
      "email": "zainab.r@school.edu",
      "attendance": 94,
      "gpa": 3.7,
      "status": "Graduated",
      "cohortId": "2026-fall-1",
      "legacyGrade": "Grade 12-A"
    },
    {
      "id": "S-1008",
      "name": "Omar Siddiqui",
      "email": "omar.s@school.edu",
      "attendance": 85,
      "gpa": 3.1,
      "status": "Active",
      "cohortId": "2026-fall-1",
      "legacyGrade": "Grade 9-C"
    }
  ],
  "teachers": [
    {
      "id": "T-1001",
      "name": "Mr. Imran",
      "email": "",
      "type": "Permanent",
      "active": true
    },
    {
      "id": "T-1002",
      "name": "Ms. Hina",
      "email": "",
      "type": "Permanent",
      "active": true
    },
    {
      "id": "T-1003",
      "name": "Dr. Kamran",
      "email": "",
      "type": "Visiting",
      "active": true
    },
    {
      "id": "T-1004",
      "name": "Ms. Sadia",
      "email": "",
      "type": "Permanent",
      "active": true
    },
    {
      "id": "T-1005",
      "name": "Mr. Faisal",
      "email": "",
      "type": "Permanent",
      "active": true
    },
    {
      "id": "T-1006",
      "name": "Ms. Rabia",
      "email": "",
      "type": "Visiting",
      "active": true
    }
  ],
  "offerings": [
    {
      "id": "MTH-201--2025-fall-3",
      "courseCode": "MTH-201",
      "cohortId": "2025-fall-3"
    },
    {
      "id": "MTH-201--2026-fall-1",
      "courseCode": "MTH-201",
      "cohortId": "2026-fall-1"
    },
    {
      "id": "PHY-210--2025-fall-3",
      "courseCode": "PHY-210",
      "cohortId": "2025-fall-3"
    },
    {
      "id": "PHY-210--2026-fall-1",
      "courseCode": "PHY-210",
      "cohortId": "2026-fall-1"
    },
    {
      "id": "CHM-105--2025-fall-3",
      "courseCode": "CHM-105",
      "cohortId": "2025-fall-3"
    },
    {
      "id": "CHM-105--2026-fall-1",
      "courseCode": "CHM-105",
      "cohortId": "2026-fall-1"
    },
    {
      "id": "ENG-120--2025-fall-3",
      "courseCode": "ENG-120",
      "cohortId": "2025-fall-3"
    },
    {
      "id": "ENG-120--2026-fall-1",
      "courseCode": "ENG-120",
      "cohortId": "2026-fall-1"
    },
    {
      "id": "CS-150--2025-fall-3",
      "courseCode": "CS-150",
      "cohortId": "2025-fall-3"
    },
    {
      "id": "CS-150--2026-fall-1",
      "courseCode": "CS-150",
      "cohortId": "2026-fall-1"
    },
    {
      "id": "BIO-130--2025-fall-3",
      "courseCode": "BIO-130",
      "cohortId": "2025-fall-3"
    },
    {
      "id": "BIO-130--2026-fall-1",
      "courseCode": "BIO-130",
      "cohortId": "2026-fall-1"
    }
  ],
  "enrollments": [
    {
      "id": "E-0001",
      "offeringId": "MTH-201--2025-fall-3",
      "studentId": "S-1001",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0002",
      "offeringId": "PHY-210--2025-fall-3",
      "studentId": "S-1001",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0003",
      "offeringId": "CHM-105--2025-fall-3",
      "studentId": "S-1001",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0004",
      "offeringId": "ENG-120--2025-fall-3",
      "studentId": "S-1001",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0005",
      "offeringId": "CS-150--2025-fall-3",
      "studentId": "S-1001",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0006",
      "offeringId": "MTH-201--2025-fall-3",
      "studentId": "S-1002",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0007",
      "offeringId": "PHY-210--2025-fall-3",
      "studentId": "S-1002",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0008",
      "offeringId": "CHM-105--2025-fall-3",
      "studentId": "S-1002",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0009",
      "offeringId": "ENG-120--2025-fall-3",
      "studentId": "S-1002",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0010",
      "offeringId": "CS-150--2025-fall-3",
      "studentId": "S-1002",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0011",
      "offeringId": "BIO-130--2025-fall-3",
      "studentId": "S-1002",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0012",
      "offeringId": "MTH-201--2025-fall-3",
      "studentId": "S-1003",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0013",
      "offeringId": "PHY-210--2025-fall-3",
      "studentId": "S-1003",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0014",
      "offeringId": "CHM-105--2025-fall-3",
      "studentId": "S-1003",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0015",
      "offeringId": "ENG-120--2025-fall-3",
      "studentId": "S-1003",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0016",
      "offeringId": "CS-150--2025-fall-3",
      "studentId": "S-1003",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0017",
      "offeringId": "BIO-130--2025-fall-3",
      "studentId": "S-1003",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0018",
      "offeringId": "MTH-201--2025-fall-3",
      "studentId": "S-1004",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0019",
      "offeringId": "PHY-210--2025-fall-3",
      "studentId": "S-1004",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0020",
      "offeringId": "CHM-105--2025-fall-3",
      "studentId": "S-1004",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0021",
      "offeringId": "ENG-120--2025-fall-3",
      "studentId": "S-1004",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0022",
      "offeringId": "CS-150--2025-fall-3",
      "studentId": "S-1004",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0023",
      "offeringId": "BIO-130--2025-fall-3",
      "studentId": "S-1004",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0024",
      "offeringId": "MTH-201--2026-fall-1",
      "studentId": "S-1005",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0025",
      "offeringId": "PHY-210--2026-fall-1",
      "studentId": "S-1005",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0026",
      "offeringId": "CHM-105--2026-fall-1",
      "studentId": "S-1005",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0027",
      "offeringId": "ENG-120--2026-fall-1",
      "studentId": "S-1005",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0028",
      "offeringId": "CS-150--2026-fall-1",
      "studentId": "S-1005",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0029",
      "offeringId": "BIO-130--2026-fall-1",
      "studentId": "S-1005",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0030",
      "offeringId": "MTH-201--2026-fall-1",
      "studentId": "S-1006",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0031",
      "offeringId": "PHY-210--2026-fall-1",
      "studentId": "S-1006",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0032",
      "offeringId": "CHM-105--2026-fall-1",
      "studentId": "S-1006",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0033",
      "offeringId": "ENG-120--2026-fall-1",
      "studentId": "S-1006",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0034",
      "offeringId": "CS-150--2026-fall-1",
      "studentId": "S-1006",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0035",
      "offeringId": "BIO-130--2026-fall-1",
      "studentId": "S-1006",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0036",
      "offeringId": "MTH-201--2026-fall-1",
      "studentId": "S-1008",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0037",
      "offeringId": "PHY-210--2026-fall-1",
      "studentId": "S-1008",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0038",
      "offeringId": "CHM-105--2026-fall-1",
      "studentId": "S-1008",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0039",
      "offeringId": "ENG-120--2026-fall-1",
      "studentId": "S-1008",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0040",
      "offeringId": "CS-150--2026-fall-1",
      "studentId": "S-1008",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    },
    {
      "id": "E-0041",
      "offeringId": "BIO-130--2026-fall-1",
      "studentId": "S-1008",
      "status": "Enrolled",
      "enrolledAt": "2026-09-01",
      "history": []
    }
  ],
  "lectures": [
    {
      "id": "L-0001",
      "teacherId": "T-1001",
      "offeringId": "MTH-201--2025-fall-3",
      "date": "2026-12-10",
      "start": "10:00",
      "end": "11:00",
      "room": "",
      "status": "Scheduled"
    },
    {
      "id": "L-0002",
      "teacherId": "T-1001",
      "offeringId": "MTH-201--2025-fall-3",
      "date": "2026-12-17",
      "start": "10:00",
      "end": "11:00",
      "room": "",
      "status": "Scheduled"
    },
    {
      "id": "L-0003",
      "teacherId": "T-1001",
      "offeringId": "MTH-201--2026-fall-1",
      "date": "2026-12-11",
      "start": "09:00",
      "end": "10:00",
      "room": "",
      "status": "Scheduled"
    },
    {
      "id": "L-0004",
      "teacherId": "T-1001",
      "offeringId": "CS-150--2025-fall-3",
      "date": "2026-12-16",
      "start": "11:00",
      "end": "12:00",
      "room": "",
      "status": "Scheduled"
    },
    {
      "id": "L-0005",
      "teacherId": "T-1002",
      "offeringId": "PHY-210--2025-fall-3",
      "date": "2026-12-11",
      "start": "09:00",
      "end": "10:00",
      "room": "",
      "status": "Scheduled"
    },
    {
      "id": "L-0006",
      "teacherId": "T-1002",
      "offeringId": "PHY-210--2026-fall-1",
      "date": "2026-12-12",
      "start": "09:00",
      "end": "10:00",
      "room": "",
      "status": "Scheduled"
    },
    {
      "id": "L-0007",
      "teacherId": "T-1003",
      "offeringId": "CHM-105--2025-fall-3",
      "date": "2026-12-12",
      "start": "10:00",
      "end": "11:00",
      "room": "",
      "status": "Scheduled"
    },
    {
      "id": "L-0008",
      "teacherId": "T-1003",
      "offeringId": "CHM-105--2026-fall-1",
      "date": "2026-12-13",
      "start": "10:00",
      "end": "11:00",
      "room": "",
      "status": "Scheduled"
    },
    {
      "id": "L-0009",
      "teacherId": "T-1004",
      "offeringId": "ENG-120--2025-fall-3",
      "date": "2026-12-13",
      "start": "11:00",
      "end": "12:00",
      "room": "",
      "status": "Scheduled"
    },
    {
      "id": "L-0010",
      "teacherId": "T-1004",
      "offeringId": "ENG-120--2026-fall-1",
      "date": "2026-12-14",
      "start": "11:00",
      "end": "12:00",
      "room": "",
      "status": "Scheduled"
    },
    {
      "id": "L-0011",
      "teacherId": "T-1005",
      "offeringId": "CS-150--2026-fall-1",
      "date": "2026-12-15",
      "start": "12:00",
      "end": "13:00",
      "room": "",
      "status": "Scheduled"
    },
    {
      "id": "L-0012",
      "teacherId": "T-1006",
      "offeringId": "BIO-130--2025-fall-3",
      "date": "2026-12-15",
      "start": "13:00",
      "end": "14:00",
      "room": "",
      "status": "Scheduled"
    },
    {
      "id": "L-0013",
      "teacherId": "T-1006",
      "offeringId": "BIO-130--2026-fall-1",
      "date": "2026-12-16",
      "start": "13:00",
      "end": "14:00",
      "room": "",
      "status": "Scheduled"
    }
  ],
  "registers": []
};
