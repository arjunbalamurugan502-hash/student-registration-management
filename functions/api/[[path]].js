import { validateStudentDetails } from "../../shared/studentData.js";

const BODY_LIMIT = 16 * 1024;
const SESSION_COOKIE = "student_session";
const SESSION_DURATION = 8 * 60 * 60;
const FIELDS = [
  "name",
  "email",
  "phone",
  "dateOfBirth",
  "gender",
  "department",
  "course",
  "yearOfStudy",
  "admissionDate",
  "address",
];
const COLUMNS = `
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

class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function jsonResponse(status, value, headers = {}) {
  return new Response(status === 204 ? null : JSON.stringify(value), {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...(status === 204 ? {} : { "Content-Type": "application/json; charset=utf-8" }),
      ...headers,
    },
  });
}

async function readJson(request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > BODY_LIMIT) {
    throw new HttpError(413, "Request body must be 16 KB or smaller.");
  }

  const text = await request.text();
  if (new TextEncoder().encode(text).length > BODY_LIMIT) {
    throw new HttpError(413, "Request body must be 16 KB or smaller.");
  }

  try {
    const body = JSON.parse(text);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new Error("Expected an object.");
    }
    return body;
  } catch {
    throw new HttpError(400, "Request body must be a valid JSON object.");
  }
}

function getStudentDetails(body) {
  const details = Object.fromEntries(
    FIELDS.map((field) => [
      field,
      field === "yearOfStudy"
        ? Number(body[field])
        : typeof body[field] === "string"
          ? body[field].trim()
          : "",
    ]),
  );
  const errors = validateStudentDetails(details);
  if (Object.keys(errors).length > 0) {
    throw new HttpError(400, "Please correct the invalid student details.", errors);
  }
  return details;
}

function bytesToBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(value) {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function sessionCookie(request) {
  const cookies = request.headers.get("cookie") || "";
  const entry = cookies
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`));
  return entry?.slice(SESSION_COOKIE.length + 1) || "";
}

async function getSigningKey(secret) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function createSession(secret) {
  const expiresAt = Date.now() + SESSION_DURATION * 1000;
  const payload = `${expiresAt}.${crypto.randomUUID()}`;
  const encodedPayload = bytesToBase64Url(new TextEncoder().encode(payload));
  const key = await getSigningKey(secret);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload),
  );
  const value = `${encodedPayload}.${bytesToBase64Url(new Uint8Array(signature))}`;
  return `${SESSION_COOKIE}=${value}; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=${SESSION_DURATION}`;
}

async function isAuthenticated(request, secret) {
  const [encodedPayload, encodedSignature, extra] = sessionCookie(request).split(".");
  if (!encodedPayload || !encodedSignature || extra || !secret) return false;

  try {
    const payload = new TextDecoder().decode(base64UrlToBytes(encodedPayload));
    const expiresAt = Number(payload.split(".", 1)[0]);
    if (!Number.isSafeInteger(expiresAt) || expiresAt <= Date.now()) return false;
    const key = await getSigningKey(secret);
    return crypto.subtle.verify(
      "HMAC",
      key,
      base64UrlToBytes(encodedSignature),
      new TextEncoder().encode(payload),
    );
  } catch {
    return false;
  }
}

function secureStringEqual(first, second) {
  const left = new TextEncoder().encode(first);
  const right = new TextEncoder().encode(second);
  let difference = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    difference |= (left[index] || 0) ^ (right[index] || 0);
  }
  return difference === 0;
}

function getConfiguration(env) {
  const configured =
    typeof env.ADMIN_PASSWORD === "string" &&
    env.ADMIN_PASSWORD.length >= 16 &&
    typeof env.SESSION_SECRET === "string" &&
    env.SESSION_SECRET.length >= 32;
  return configured;
}

async function createStudent(database, details) {
  const id = `STU-${Date.now().toString(36).toUpperCase()}-${crypto
    .randomUUID()
    .slice(0, 10)
    .toUpperCase()}`;
  const createdAt = new Date().toISOString();
  await database
    .prepare(
      `INSERT INTO students (
        id, name, email, phone, date_of_birth, gender, department, course,
        year_of_study, admission_date, address, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
    )
    .bind(
      id,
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
      createdAt,
    )
    .run();

  return {
    ...details,
    id,
    createdAt,
    registrationDate: createdAt,
    updatedAt: null,
  };
}

function errorResponse(error) {
  if (error instanceof HttpError) {
    return jsonResponse(error.status, {
      message: error.message,
      ...(error.details ? { errors: error.details } : {}),
    });
  }
  if (/UNIQUE constraint failed: students\.email/i.test(error?.message || "")) {
    return jsonResponse(409, {
      message: "A student with this email already exists.",
    });
  }
  console.error("Student API request failed.", error);
  return jsonResponse(500, { message: "An unexpected server error occurred." });
}

export async function onRequest({ request, env }) {
  try {
    const { pathname } = new URL(request.url);

    if (pathname === "/api/health" && request.method === "GET") {
      return jsonResponse(200, { status: "ok" });
    }

    if (pathname === "/api/auth/session" && request.method === "GET") {
      return jsonResponse(200, {
        authenticated: await isAuthenticated(request, env.SESSION_SECRET),
      });
    }

    if (pathname === "/api/auth/login" && request.method === "POST") {
      if (!getConfiguration(env)) {
        throw new HttpError(
          503,
          "Administrator access is not configured on this server.",
        );
      }
      const body = await readJson(request);
      if (
        typeof body.password !== "string" ||
        body.password.length > 1024 ||
        !secureStringEqual(body.password, env.ADMIN_PASSWORD)
      ) {
        throw new HttpError(401, "The administrator password is incorrect.");
      }
      return jsonResponse(
        200,
        { authenticated: true },
        { "Set-Cookie": await createSession(env.SESSION_SECRET) },
      );
    }

    if (pathname === "/api/auth/logout" && request.method === "POST") {
      return jsonResponse(
        200,
        { authenticated: false },
        {
          "Set-Cookie": `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=0`,
        },
      );
    }

    const studentPath =
      pathname === "/api/students" ||
      /^\/api\/students\/[^/]+$/.test(pathname) ||
      /^\/api\/students\/search\/[^/]+$/.test(pathname);
    if (studentPath && request.method !== "POST") {
      if (!(await isAuthenticated(request, env.SESSION_SECRET))) {
        throw new HttpError(401, "Administrator sign-in is required.");
      }
    }

    if (pathname === "/api/students" && request.method === "GET") {
      const result = await env.STUDENT_DB.prepare(
        `SELECT ${COLUMNS} FROM students ORDER BY created_at DESC, id DESC`,
      ).all();
      return jsonResponse(200, { students: result.results });
    }

    if (pathname === "/api/students" && request.method === "POST") {
      const student = await createStudent(
        env.STUDENT_DB,
        getStudentDetails(await readJson(request)),
      );
      return jsonResponse(201, student);
    }

    const searchMatch = pathname.match(/^\/api\/students\/search\/(.+)$/);
    if (searchMatch && request.method === "GET") {
      let keyword;
      try {
        keyword = decodeURIComponent(searchMatch[1]).trim();
      } catch {
        throw new HttpError(400, "Search keyword is invalid.");
      }
      if (!keyword) throw new HttpError(400, "Search keyword cannot be empty.");
      const result = await env.STUDENT_DB.prepare(`
        SELECT ${COLUMNS}
        FROM students
        WHERE id LIKE ? OR name LIKE ? COLLATE NOCASE
        ORDER BY created_at DESC, id DESC
      `)
        .bind(`%${keyword}%`, `%${keyword}%`)
        .all();
      return jsonResponse(200, { students: result.results });
    }

    const match = pathname.match(/^\/api\/students\/([^/]+)$/);
    if (match) {
      let id;
      try {
        id = decodeURIComponent(match[1]);
      } catch {
        throw new HttpError(400, "Student ID is invalid.");
      }

      if (request.method === "GET") {
        const row = await env.STUDENT_DB.prepare(
          `SELECT ${COLUMNS} FROM students WHERE id = ?`,
        )
          .bind(id)
          .first();
        if (!row) throw new HttpError(404, "Student was not found.");
        return jsonResponse(200, row);
      }

      if (request.method === "PUT") {
        const details = getStudentDetails(await readJson(request));
        const updatedAt = new Date().toISOString();
        const updateResult = await env.STUDENT_DB.prepare(`
          UPDATE students
          SET name = ?, email = ?, phone = ?, date_of_birth = ?, gender = ?,
              department = ?, course = ?, year_of_study = ?, admission_date = ?,
              address = ?, updated_at = ?
          WHERE id = ?
        `)
          .bind(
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
          )
          .run();
        if (updateResult.meta.changes === 0) {
          throw new HttpError(404, "Student was not found.");
        }
        const row = await env.STUDENT_DB.prepare(
          `SELECT ${COLUMNS} FROM students WHERE id = ?`,
        )
          .bind(id)
          .first();
        return jsonResponse(200, row);
      }

      if (request.method === "DELETE") {
        const deleteResult = await env.STUDENT_DB.prepare(
          "DELETE FROM students WHERE id = ?",
        )
          .bind(id)
          .run();
        if (deleteResult.meta.changes === 0) {
          throw new HttpError(404, "Student was not found.");
        }
        return jsonResponse(204, null);
      }

      throw new HttpError(405, "Method not allowed.");
    }

    throw new HttpError(404, "API endpoint was not found.");
  } catch (error) {
    return errorResponse(error);
  }
}
