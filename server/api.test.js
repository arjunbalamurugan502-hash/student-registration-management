import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { createApiServer } from "./api.js";
import { createDatabase } from "./database.js";

let directory;
let database;
let server;
let baseUrl;
const adminPassword = "test-admin-password-for-api";
const sessionSecret = "test-session-secret-with-at-least-32-characters";

before(async () => {
  directory = await mkdtemp(join(tmpdir(), "student-api-test-"));
  database = createDatabase(join(directory, "students.sqlite"));
  server = createApiServer(database, { adminPassword, sessionSecret });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  database.close();
  await rm(directory, { recursive: true, force: true });
});

test("student API validates, persists, updates, and deletes records", async () => {
  const healthResponse = await fetch(`${baseUrl}/api/health`);
  assert.deepEqual(await healthResponse.json(), { status: "ok" });

  const unauthenticatedListResponse = await fetch(`${baseUrl}/api/students`);
  assert.equal(unauthenticatedListResponse.status, 401);

  const badLoginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: "wrong-password" }),
  });
  assert.equal(badLoginResponse.status, 401);

  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: adminPassword }),
  });
  assert.equal(loginResponse.status, 200);
  const sessionCookie = loginResponse.headers
    .get("set-cookie")
    .split(";")[0];

  const emptyListResponse = await fetch(`${baseUrl}/api/students`, {
    headers: { Cookie: sessionCookie },
  });
  assert.deepEqual((await emptyListResponse.json()).students, []);

  const invalidResponse = await fetch(`${baseUrl}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "invalid" }),
  });
  assert.equal(invalidResponse.status, 400);
  assert.ok((await invalidResponse.json()).errors.name);

  const details = {
    name: "Jordan Lee",
    email: "jordan@example.com",
    phone: "+1 555 123 4567",
    dateOfBirth: "2002-04-15",
    gender: "Prefer not to say",
    department: "Computer Science",
    course: "Data Science",
    yearOfStudy: 2,
    admissionDate: "2024-09-01",
    address: "10 Example Street",
  };
  const createResponse = await fetch(`${baseUrl}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(details),
  });
  assert.equal(createResponse.status, 201);
  const createdStudent = await createResponse.json();
  assert.match(createdStudent.id, /^STU-/);
  assert.equal(createdStudent.name, details.name);
  assert.equal(createdStudent.yearOfStudy, 2);
  assert.equal(createdStudent.admissionDate, details.admissionDate);

  const duplicateResponse = await fetch(`${baseUrl}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...details, email: details.email.toUpperCase() }),
  });
  assert.equal(duplicateResponse.status, 409);

  const listResponse = await fetch(`${baseUrl}/api/students`);
  assert.equal(listResponse.status, 401);

  const authenticatedListResponse = await fetch(`${baseUrl}/api/students`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal(
    (await authenticatedListResponse.json()).students[0].id,
    createdStudent.id,
  );

  const searchResponse = await fetch(
    `${baseUrl}/api/students/search/${encodeURIComponent("Jordan")}`,
    { headers: { Cookie: sessionCookie } },
  );
  assert.equal((await searchResponse.json()).students[0].id, createdStudent.id);
  const searchByIdResponse = await fetch(
    `${baseUrl}/api/students/search/${encodeURIComponent(createdStudent.id)}`,
    { headers: { Cookie: sessionCookie } },
  );
  assert.equal(
    (await searchByIdResponse.json()).students[0].id,
    createdStudent.id,
  );

  const updatedResponse = await fetch(
    `${baseUrl}/api/students/${encodeURIComponent(createdStudent.id)}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Cookie: sessionCookie,
      },
      body: JSON.stringify({
        ...details,
        name: "Jordan Morgan",
        yearOfStudy: 3,
      }),
    },
  );
  assert.equal(updatedResponse.status, 200);
  const updatedStudent = await updatedResponse.json();
  assert.equal(updatedStudent.name, "Jordan Morgan");
  assert.equal(updatedStudent.yearOfStudy, 3);

  const deletedResponse = await fetch(
    `${baseUrl}/api/students/${encodeURIComponent(createdStudent.id)}`,
    { method: "DELETE", headers: { Cookie: sessionCookie } },
  );
  assert.equal(deletedResponse.status, 204);

  const finalListResponse = await fetch(`${baseUrl}/api/students`);
  assert.equal(finalListResponse.status, 401);
  const authenticatedFinalListResponse = await fetch(`${baseUrl}/api/students`, {
    headers: { Cookie: sessionCookie },
  });
  assert.deepEqual(
    (await authenticatedFinalListResponse.json()).students,
    [],
  );

  const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
    method: "POST",
    headers: { Cookie: sessionCookie },
  });
  assert.equal((await logoutResponse.json()).authenticated, false);
  assert.match(logoutResponse.headers.get("set-cookie"), /Max-Age=0/);
  const loggedOutListResponse = await fetch(`${baseUrl}/api/students`);
  assert.equal(loggedOutListResponse.status, 401);
});
