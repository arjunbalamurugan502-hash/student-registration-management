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
const adminPassword = "test-admin-password-for-api";
const sessionSecret = "test-session-secret-with-at-least-32-characters";
const validStudent = {
  fullName: "Jordan Lee",
  emailAddress: "jordan@example.com",
  department: "Computer Science",
  age: 21,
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
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });

  const homeResponse = await fetch(`${baseUrl}/`);
  assert.equal(homeResponse.status, 200);
  assert.equal((await homeResponse.json()).name, "Student Management API");
});

test("public registration and administrator-only student management", async () => {
  const unauthenticatedSessionResponse = await fetch(`${baseUrl}/admin/session`);
  assert.deepEqual(await unauthenticatedSessionResponse.json(), {
    authenticated: false,
  });

  const unauthenticatedListResponse = await fetch(`${baseUrl}/students`);
  assert.equal(unauthenticatedListResponse.status, 401);

  const badLoginResponse = await fetch(`${baseUrl}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: "wrong-password" }),
  });
  assert.equal(badLoginResponse.status, 401);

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

  const unauthenticatedGetResponse = await fetch(
    `${baseUrl}/students/${created.studentId}`,
  );
  assert.equal(unauthenticatedGetResponse.status, 401);
  const unauthenticatedDeleteResponse = await fetch(
    `${baseUrl}/students/${created.studentId}`,
    { method: "DELETE" },
  );
  assert.equal(unauthenticatedDeleteResponse.status, 401);
  const unauthenticatedUpdateResponse = await fetch(
    `${baseUrl}/students/${created.studentId}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validStudent),
    },
  );
  assert.equal(unauthenticatedUpdateResponse.status, 401);

  const loginResponse = await fetch(`${baseUrl}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: adminPassword }),
  });
  assert.equal(loginResponse.status, 200);
  const sessionCookie = loginResponse.headers.get("set-cookie").split(";")[0];

  const authenticatedSessionResponse = await fetch(`${baseUrl}/admin/session`, {
    headers: { Cookie: sessionCookie },
  });
  assert.deepEqual(await authenticatedSessionResponse.json(), {
    authenticated: true,
  });

  const listResponse = await fetch(`${baseUrl}/students`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal((await listResponse.json()).students.length, 1);

  const getResponse = await fetch(
    `${baseUrl}/students/${created.studentId}`,
    { headers: { Cookie: sessionCookie } },
  );
  assert.equal((await getResponse.json()).student.fullName, validStudent.fullName);
  assert.equal(
    (
      await fetch(`${baseUrl}/students/0`, {
        headers: { Cookie: sessionCookie },
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await fetch(`${baseUrl}/students/999`, {
        headers: { Cookie: sessionCookie },
      })
    ).status,
    404,
  );

  const updateResponse = await fetch(
    `${baseUrl}/students/${created.studentId}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: sessionCookie,
      },
      body: JSON.stringify({ ...validStudent, department: "Mathematics" }),
    },
  );
  assert.equal(updateResponse.status, 200);
  assert.equal((await updateResponse.json()).student.department, "Mathematics");

  const unchangedUpdateResponse = await fetch(
    `${baseUrl}/students/${created.studentId}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: sessionCookie,
      },
      body: JSON.stringify({ ...validStudent, department: "Mathematics" }),
    },
  );
  assert.equal(unchangedUpdateResponse.status, 200);

  const deleteResponse = await fetch(
    `${baseUrl}/students/${created.studentId}`,
    { method: "DELETE", headers: { Cookie: sessionCookie } },
  );
  assert.equal(deleteResponse.status, 200);
  const deletedResponse = await fetch(
    `${baseUrl}/students/${created.studentId}`,
    { headers: { Cookie: sessionCookie } },
  );
  assert.equal(deletedResponse.status, 404);

  const logoutResponse = await fetch(`${baseUrl}/admin/logout`, {
    method: "POST",
    headers: { Cookie: sessionCookie },
  });
  assert.deepEqual(await logoutResponse.json(), { authenticated: false });
  const loggedOutListResponse = await fetch(`${baseUrl}/students`);
  assert.equal(loggedOutListResponse.status, 401);
});

test("malformed JSON receives a client error", async () => {
  const response = await fetch(`${baseUrl}/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{invalid",
  });
  assert.equal(response.status, 400);
});
