const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { createApp } = require("../app");

class MemoryPool {
  constructor() {
    this.students = [];
    this.nextId = 1;
  }

  async execute(sql, values = []) {
    const query = sql.replace(/\s+/g, " ").trim();
    if (query.startsWith("INSERT INTO students")) {
      const [
        name,
        email,
        phone,
        dateOfBirth,
        gender,
        department,
        course,
        yearOfStudy,
        admissionDate,
        address,
      ] = values;
      if (this.students.some((student) => student.email === email)) {
        const error = new Error("Duplicate email");
        error.code = "ER_DUP_ENTRY";
        throw error;
      }

      const id = this.nextId++;
      this.students.push({
        id,
        name,
        email,
        phone,
        dateOfBirth,
        gender,
        department,
        course,
        yearOfStudy,
        admissionDate,
        address,
        registrationDate: "2026-01-15 10:30:00",
        createdAt: "2026-01-15 10:30:00",
        updatedAt: null,
      });
      return [{ insertId: id }];
    }

    if (query.startsWith("UPDATE students SET")) {
      const [
        name,
        email,
        phone,
        dateOfBirth,
        gender,
        department,
        course,
        yearOfStudy,
        admissionDate,
        address,
        id,
      ] = values;
      if (this.students.some((student) => student.email === email && student.id !== id)) {
        const error = new Error("Duplicate email");
        error.code = "ER_DUP_ENTRY";
        throw error;
      }
      const student = this.students.find((item) => item.id === id);
      if (!student) return [{ affectedRows: 0 }];
      Object.assign(student, {
        name,
        email,
        phone,
        dateOfBirth,
        gender,
        department,
        course,
        yearOfStudy,
        admissionDate,
        address,
        updatedAt: "2026-01-16 10:30:00",
      });
      return [{ affectedRows: 1 }];
    }

    if (query.startsWith("DELETE FROM students")) {
      const index = this.students.findIndex((item) => item.id === values[0]);
      if (index < 0) return [{ affectedRows: 0 }];
      this.students.splice(index, 1);
      return [{ affectedRows: 1 }];
    }

    if (query.includes("WHERE CAST(id AS CHAR) LIKE ?")) {
      const keyword = values[0].slice(1, -1).toLowerCase();
      const search = values[1].slice(1, -1).toLowerCase();
      return [[
        ...this.students.filter(
          (student) =>
            String(student.id).includes(keyword) ||
            student.name.toLowerCase().includes(search),
        ),
      ]];
    }

    if (query.includes("FROM students WHERE id = ?")) {
      const student = this.students.find((item) => item.id === values[0]);
      return [student ? [student] : []];
    }

    if (query.includes("FROM students ORDER BY registration_date DESC")) {
      return [[...this.students].reverse()];
    }

    throw new Error(`Unexpected SQL in test: ${query}`);
  }
}

let server;
let baseUrl;
const adminPassword = "test-admin-password-for-api";
const sessionSecret = "test-session-secret-with-at-least-32-characters";
const validStudent = {
  name: "Jordan Lee",
  email: "jordan@example.com",
  phone: "+1 555 123 4567",
  dateOfBirth: "2004-04-15",
  gender: "Prefer not to say",
  department: "Computer Science",
  course: "Data Science",
  yearOfStudy: 2,
  admissionDate: "2024-09-01",
  address: "10 Example Street, Springfield",
};

before(async () => {
  server = createApp(new MemoryPool(), { adminPassword, sessionSecret }).listen(
    0,
    "127.0.0.1",
  );
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("health endpoint reports the API is ready", async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });

  const homeResponse = await fetch(`${baseUrl}/`);
  assert.equal(homeResponse.status, 200);
  assert.equal((await homeResponse.json()).name, "Student Management API");
});

test("student CRUD, search, validation, and administrator access work", async () => {
  const unauthenticatedSessionResponse = await fetch(
    `${baseUrl}/api/auth/session`,
  );
  assert.deepEqual(await unauthenticatedSessionResponse.json(), {
    authenticated: false,
  });

  const unauthenticatedListResponse = await fetch(`${baseUrl}/api/students`);
  assert.equal(unauthenticatedListResponse.status, 401);

  const badLoginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: "wrong-password" }),
  });
  assert.equal(badLoginResponse.status, 401);

  const invalidResponse = await fetch(`${baseUrl}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...validStudent, yearOfStudy: 9 }),
  });
  assert.equal(invalidResponse.status, 400);
  assert.equal(
    (await invalidResponse.json()).error.errors[0].field,
    "yearOfStudy",
  );

  const createResponse = await fetch(`${baseUrl}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...validStudent, email: " Jordan@Example.com " }),
  });
  assert.equal(createResponse.status, 201);
  const created = await createResponse.json();
  assert.equal(created.id, 1);
  assert.equal(created.email, "jordan@example.com");
  assert.equal(created.yearOfStudy, validStudent.yearOfStudy);
  assert.equal(created.admissionDate, validStudent.admissionDate);

  const duplicateResponse = await fetch(`${baseUrl}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(validStudent),
  });
  assert.equal(duplicateResponse.status, 409);

  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: adminPassword }),
  });
  assert.equal(loginResponse.status, 200);
  const sessionCookie = loginResponse.headers.get("set-cookie").split(";")[0];

  const unauthenticatedStudentResponse = await fetch(
    `${baseUrl}/api/students/${created.id}`,
  );
  assert.equal(unauthenticatedStudentResponse.status, 401);

  const listResponse = await fetch(`${baseUrl}/api/students`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal((await listResponse.json()).students.length, 1);

  const searchResponse = await fetch(
    `${baseUrl}/api/students/search/${encodeURIComponent("Jordan")}`,
    { headers: { Cookie: sessionCookie } },
  );
  assert.equal((await searchResponse.json()).students[0].id, created.id);
  const searchByIdResponse = await fetch(
    `${baseUrl}/api/students/search/${created.id}`,
    { headers: { Cookie: sessionCookie } },
  );
  assert.equal((await searchByIdResponse.json()).students[0].name, created.name);

  const getResponse = await fetch(`${baseUrl}/api/students/${created.id}`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal((await getResponse.json()).name, validStudent.name);

  const updatedDetails = {
    ...validStudent,
    department: "Engineering",
    course: "Mechanical Engineering",
    yearOfStudy: 3,
  };
  const updateResponse = await fetch(`${baseUrl}/api/students/${created.id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Cookie: sessionCookie,
    },
    body: JSON.stringify(updatedDetails),
  });
  assert.equal(updateResponse.status, 200);
  assert.equal((await updateResponse.json()).yearOfStudy, 3);

  const deleteResponse = await fetch(`${baseUrl}/api/students/${created.id}`, {
    method: "DELETE",
    headers: { Cookie: sessionCookie },
  });
  assert.equal(deleteResponse.status, 204);
  const deletedResponse = await fetch(`${baseUrl}/api/students/${created.id}`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal(deletedResponse.status, 404);
});

test("malformed JSON receives a client error", async () => {
  const response = await fetch(`${baseUrl}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{invalid",
  });
  assert.equal(response.status, 400);
});
