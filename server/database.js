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
  address,
  created_at AS createdAt,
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
      address TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT
    );
  `);

  const findStudent = database.prepare(
    `SELECT ${studentColumns} FROM students WHERE id = ?`,
  );
  const createStudent = database.prepare(`
    INSERT INTO students (
      id, name, email, phone, date_of_birth, gender, department, course,
      address, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
  `);
  const updateStudent = database.prepare(`
    UPDATE students
    SET name = ?, email = ?, phone = ?, date_of_birth = ?, gender = ?,
        department = ?, course = ?, address = ?, updated_at = ?
    WHERE id = ?
  `);
  const deleteStudent = database.prepare("DELETE FROM students WHERE id = ?");
  const listStudents = database.prepare(
    `SELECT ${studentColumns} FROM students ORDER BY created_at DESC, id DESC`,
  );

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
