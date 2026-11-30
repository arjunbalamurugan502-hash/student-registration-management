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

before(async () => {
  directory = await mkdtemp(join(tmpdir(), "student-api-test-"));
  database = createDatabase(join(directory, "students.sqlite"));
  server = createApiServer(database);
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

  const emptyListResponse = await fetch(`${baseUrl}/api/students`);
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

  const listResponse = await fetch(`${baseUrl}/api/students`);
  assert.equal((await listResponse.json()).students[0].id, createdStudent.id);

  const updatedResponse = await fetch(
    `${baseUrl}/api/students/${encodeURIComponent(createdStudent.id)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...details, name: "Jordan Morgan" }),
    },
  );
  assert.equal(updatedResponse.status, 200);
  assert.equal((await updatedResponse.json()).name, "Jordan Morgan");

  const deletedResponse = await fetch(
    `${baseUrl}/api/students/${encodeURIComponent(createdStudent.id)}`,
    { method: "DELETE" },
  );
  assert.equal(deletedResponse.status, 204);

  const finalListResponse = await fetch(`${baseUrl}/api/students`);
  assert.deepEqual((await finalListResponse.json()).students, []);
});
