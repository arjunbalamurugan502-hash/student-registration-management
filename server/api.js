import { createServer } from "node:http";
import { validateStudentDetails } from "../shared/studentData.js";
import { createAdminAuth } from "./auth.js";

const MAX_BODY_BYTES = 16 * 1024;
const studentFields = [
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

class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function sendJson(response, status, payload) {
  response.writeHead(status, {
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
  });
  response.end(JSON.stringify(payload));
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw new ApiError(413, "Request body must be 16 KB or smaller.");
    }
    chunks.push(chunk);
  }

  try {
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new Error("Expected an object.");
    }
    return body;
  } catch {
    throw new ApiError(400, "Request body must be a valid JSON object.");
  }
}

function getStudentDetails(body) {
  const details = Object.fromEntries(
    studentFields.map((field) => [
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
    throw new ApiError(400, "Please correct the invalid student details.", errors);
  }
  return details;
}

function sendError(response, error) {
  if (response.headersSent || response.destroyed) return;

  if (error instanceof ApiError) {
    sendJson(response, error.status, {
      message: error.message,
      ...(error.details ? { errors: error.details } : {}),
    });
    return;
  }

  console.error("Student API request failed.", error);
  sendJson(response, 500, { message: "An unexpected server error occurred." });
}

function isDuplicateEmailError(error) {
  return (
    error?.errcode === 2067 ||
    (error?.code === "ERR_SQLITE_CONSTRAINT_UNIQUE" &&
      /students\.email/i.test(error.message || ""))
  );
}

export function createApiServer(
  database,
  {
    adminPassword = process.env.ADMIN_PASSWORD,
    sessionSecret = process.env.SESSION_SECRET,
    secureCookies = process.env.NODE_ENV === "production",
  } = {},
) {
  const adminAuth = createAdminAuth({
    adminPassword,
    sessionSecret,
    secureCookies,
  });

  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url, "http://127.0.0.1");

      if (url.pathname === "/api/health" && request.method === "GET") {
        sendJson(response, 200, { status: "ok" });
        return;
      }

      if (url.pathname === "/api/auth/session" && request.method === "GET") {
        sendJson(response, 200, {
          authenticated: adminAuth.isAuthenticated(request),
        });
        return;
      }

      if (url.pathname === "/api/auth/login" && request.method === "POST") {
        if (!adminAuth.isConfigured()) {
          throw new ApiError(
            503,
            "Administrator access is not configured on this server.",
          );
        }
        const body = await readJsonBody(request);
        if (!adminAuth.matchesPassword(body.password)) {
          throw new ApiError(401, "The administrator password is incorrect.");
        }
        response.setHeader("Set-Cookie", adminAuth.createCookie());
        sendJson(response, 200, { authenticated: true });
        return;
      }

      if (url.pathname === "/api/auth/logout" && request.method === "POST") {
        response.setHeader("Set-Cookie", adminAuth.clearCookie());
        sendJson(response, 200, { authenticated: false });
        return;
      }

      if (
        (url.pathname === "/api/students" ||
          /^\/api\/students\/[^/]+$/.test(url.pathname)) &&
        request.method !== "POST" &&
        !adminAuth.isAuthenticated(request)
      ) {
        throw new ApiError(401, "Administrator sign-in is required.");
      }

      if (url.pathname === "/api/students" && request.method === "GET") {
        sendJson(response, 200, { students: database.listStudents() });
        return;
      }

      if (url.pathname === "/api/students" && request.method === "POST") {
        const details = getStudentDetails(await readJsonBody(request));
        try {
          sendJson(response, 201, database.createStudent(details));
        } catch (error) {
          if (isDuplicateEmailError(error)) {
            throw new ApiError(409, "A student with this email already exists.");
          }
          throw error;
        }
        return;
      }

      const searchMatch = url.pathname.match(/^\/api\/students\/search\/(.+)$/);
      if (searchMatch && request.method === "GET") {
        if (!adminAuth.isAuthenticated(request)) {
          throw new ApiError(401, "Administrator sign-in is required.");
        }
        let keyword;
        try {
          keyword = decodeURIComponent(searchMatch[1]).trim();
        } catch {
          throw new ApiError(400, "Search keyword is invalid.");
        }
        if (!keyword) throw new ApiError(400, "Search keyword cannot be empty.");
        sendJson(response, 200, { students: database.searchStudents(keyword) });
        return;
      }

      const match = url.pathname.match(/^\/api\/students\/([^/]+)$/);
      if (match) {
        let id;
        try {
          id = decodeURIComponent(match[1]);
        } catch {
          throw new ApiError(400, "Student ID is invalid.");
        }

        if (request.method === "GET") {
          const student = database.getStudent(id);
          if (!student) throw new ApiError(404, "Student was not found.");
          sendJson(response, 200, student);
          return;
        }

        if (request.method === "PUT") {
          if (!adminAuth.isAuthenticated(request)) {
            throw new ApiError(401, "Administrator sign-in is required.");
          }
          const details = getStudentDetails(await readJsonBody(request));
          let student;
          try {
            student = database.updateStudent(id, details);
          } catch (error) {
            if (isDuplicateEmailError(error)) {
              throw new ApiError(409, "A student with this email already exists.");
            }
            throw error;
          }
          if (!student) throw new ApiError(404, "Student was not found.");
          sendJson(response, 200, student);
          return;
        }

        if (request.method === "DELETE") {
          if (!adminAuth.isAuthenticated(request)) {
            throw new ApiError(401, "Administrator sign-in is required.");
          }
          if (!database.deleteStudent(id)) {
            throw new ApiError(404, "Student was not found.");
          }
          response.writeHead(204, { "Cache-Control": "no-store" });
          response.end();
          return;
        }

        response.setHeader("Allow", "GET, PUT, DELETE");
        throw new ApiError(405, "Method not allowed.");
      }

      throw new ApiError(404, "API endpoint was not found.");
    } catch (error) {
      sendError(response, error);
    }
  });
}
