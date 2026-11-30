const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { createApp } = require("../app");

class MemoryPool {
  constructor() {
    this.students = [];
    this.nextId = 1;
  }

  async execute(sql, values = []) {
    if (sql.includes("INSERT INTO students")) {
      const [fullName, emailAddress, department, age] = values;
      if (this.students.some((student) => student.emailAddress === emailAddress)) {
        const error = new Error("Duplicate email");
        error.code = "ER_DUP_ENTRY";
        throw error;
      }

      const student = {
        studentId: this.nextId++,
        fullName,
        emailAddress,
        department,
        age,
        registrationDate: "2026-01-15 10:30:00",
      };
      this.students.push(student);
      return [{ insertId: student.studentId }];
    }

    if (sql.includes("UPDATE students")) {
      const [fullName, emailAddress, department, age, id] = values;
      if (this.students.some(
        (student) =>
          student.emailAddress === emailAddress && student.studentId !== id,
      )) {
        const error = new Error("Duplicate email");
        error.code = "ER_DUP_ENTRY";
        throw error;
      }
      const student = this.students.find((item) => item.studentId === id);
      if (!student) return [{ affectedRows: 0 }];
      const changed =
        student.fullName !== fullName ||
        student.emailAddress !== emailAddress ||
        student.department !== department ||
        student.age !== age;
      Object.assign(student, { fullName, emailAddress, department, age });
      return [{ affectedRows: changed ? 1 : 0 }];
    }

    if (sql.includes("DELETE FROM students")) {
      const index = this.students.findIndex((item) => item.studentId === values[0]);
      if (index < 0) return [{ affectedRows: 0 }];
      this.students.splice(index, 1);
      return [{ affectedRows: 1 }];
    }

    if (sql.includes("FROM students WHERE id = ?")) {
      const student = this.students.find((item) => item.studentId === values[0]);
      return [student ? [student] : []];
    }

    if (sql.includes("FROM students ORDER BY id DESC")) {
      return [[...this.students].reverse()];
    }

    throw new Error(`Unexpected SQL in test: ${sql}`);
  }
}

let server;
let baseUrl;
const validStudent = {
  fullName: "Jordan Lee",
  emailAddress: "jordan@example.com",
  department: "Computer Science",
  age: 21,
};

before(async () => {
  server = createApp(new MemoryPool()).listen(0, "127.0.0.1");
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
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("student endpoints validate, register, list, read, update, and delete", async () => {
  const invalidResponse = await fetch(`${baseUrl}/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...validStudent, age: 0 }),
  });
  assert.equal(invalidResponse.status, 400);
  assert.equal((await invalidResponse.json()).error.errors[0].field, "age");

  const createResponse = await fetch(`${baseUrl}/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...validStudent, emailAddress: " Jordan@Example.com " }),
  });
  assert.equal(createResponse.status, 201);
  const created = (await createResponse.json()).student;
  assert.equal(created.studentId, 1);
  assert.equal(created.emailAddress, "jordan@example.com");
  assert.equal(created.registrationDate, "2026-01-15 10:30:00");

  const duplicateResponse = await fetch(`${baseUrl}/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(validStudent),
  });
  assert.equal(duplicateResponse.status, 409);

  const listResponse = await fetch(`${baseUrl}/students`);
  assert.equal((await listResponse.json()).students.length, 1);

  const getResponse = await fetch(`${baseUrl}/students/1`);
  assert.equal((await getResponse.json()).student.fullName, "Jordan Lee");
  assert.equal((await fetch(`${baseUrl}/students/0`)).status, 400);
  assert.equal((await fetch(`${baseUrl}/students/999`)).status, 404);

  const updateResponse = await fetch(`${baseUrl}/students/1`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...validStudent, department: "Mathematics" }),
  });
  assert.equal(updateResponse.status, 200);
  assert.equal((await updateResponse.json()).student.department, "Mathematics");

  const unchangedUpdateResponse = await fetch(`${baseUrl}/students/1`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...validStudent, department: "Mathematics" }),
  });
  assert.equal(unchangedUpdateResponse.status, 200);

  const deleteResponse = await fetch(`${baseUrl}/students/1`, {
    method: "DELETE",
  });
  assert.equal(deleteResponse.status, 200);
  assert.equal((await fetch(`${baseUrl}/students/1`)).status, 404);
});

test("malformed JSON receives a client error", async () => {
  const response = await fetch(`${baseUrl}/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{invalid",
  });
  assert.equal(response.status, 400);
});
