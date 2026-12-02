import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

const studentColumns = `
  id,
  name,
  email,
  phone,
  date_of_birth AS dateOfBirth,
  gender,
  department,
  course,
  year_of_study AS yearOfStudy,
  admission_date AS admissionDate,
  address,
  created_at AS createdAt,
  created_at AS registrationDate,
  updated_at AS updatedAt
`;

export function createDatabase(databasePath) {
  mkdirSync(dirname(databasePath), { recursive: true });

  const database = new DatabaseSync(databasePath);
  database.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      date_of_birth TEXT NOT NULL,
      gender TEXT NOT NULL,
      department TEXT NOT NULL,
      course TEXT NOT NULL,
      year_of_study INTEGER NOT NULL DEFAULT 1,
      admission_date TEXT NOT NULL DEFAULT '1970-01-01',
      address TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT
    );
  `);

  const existingColumns = new Set(
    database.prepare("PRAGMA table_info(students)").all().map((column) => column.name),
  );
  if (!existingColumns.has("year_of_study")) {
    database.exec(
      "ALTER TABLE students ADD COLUMN year_of_study INTEGER NOT NULL DEFAULT 1",
    );
  }
  if (!existingColumns.has("admission_date")) {
    database.exec("ALTER TABLE students ADD COLUMN admission_date TEXT");
    database.exec(`
      UPDATE students
      SET admission_date = substr(created_at, 1, 10)
      WHERE admission_date IS NULL
    `);
  } else {
    database.exec(`
      UPDATE students
      SET admission_date = substr(created_at, 1, 10)
      WHERE admission_date = '1970-01-01'
    `);
  }
  database.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS uq_students_email
    ON students(email COLLATE NOCASE)
  `);

  const findStudent = database.prepare(
    `SELECT ${studentColumns} FROM students WHERE id = ?`,
  );
  const createStudent = database.prepare(`
    INSERT INTO students (
      id, name, email, phone, date_of_birth, gender, department, course,
      year_of_study, admission_date, address, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
  `);
  const updateStudent = database.prepare(`
    UPDATE students
    SET name = ?, email = ?, phone = ?, date_of_birth = ?, gender = ?,
        department = ?, course = ?, year_of_study = ?, admission_date = ?,
        address = ?, updated_at = ?
    WHERE id = ?
  `);
  const deleteStudent = database.prepare("DELETE FROM students WHERE id = ?");
  const listStudents = database.prepare(
    `SELECT ${studentColumns} FROM students ORDER BY created_at DESC, id DESC`,
  );
  const searchStudents = database.prepare(`
    SELECT ${studentColumns}
    FROM students
    WHERE id LIKE ? OR name LIKE ? COLLATE NOCASE
    ORDER BY created_at DESC, id DESC
  `);

  function makeUniqueId() {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const id = `STU-${Date.now().toString(36).toUpperCase()}-${randomBytes(5)
        .toString("hex")
        .toUpperCase()}`;
      if (!findStudent.get(id)) return id;
    }
    throw new Error("Could not generate a unique student ID.");
  }

  return {
    listStudents: () => listStudents.all(),
    searchStudents(keyword) {
      const search = `%${keyword}%`;
      return searchStudents.all(search, search);
    },
    getStudent: (id) => findStudent.get(id),
    createStudent(details) {
      const student = {
        ...details,
        id: makeUniqueId(),
        createdAt: new Date().toISOString(),
        updatedAt: null,
      };
      createStudent.run(
        student.id,
        student.name,
        student.email,
        student.phone,
        student.dateOfBirth,
        student.gender,
        student.department,
        student.course,
        student.yearOfStudy,
        student.admissionDate,
        student.address,
        student.createdAt,
      );
      return student;
    },
    updateStudent(id, details) {
      const updatedAt = new Date().toISOString();
      const result = updateStudent.run(
        details.name,
        details.email,
        details.phone,
        details.dateOfBirth,
        details.gender,
        details.department,
        details.course,
        details.yearOfStudy,
        details.admissionDate,
        details.address,
        updatedAt,
        id,
      );
      return result.changes ? findStudent.get(id) : null;
    },
    deleteStudent: (id) => deleteStudent.run(id).changes > 0,
    close: () => database.close(),
  };
}
