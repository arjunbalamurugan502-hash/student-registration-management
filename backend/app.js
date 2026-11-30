const express = require("express");
const rateLimit = require("express-rate-limit");
const { createAdminAuth, requireAdmin } = require("./middleware/adminAuth");
const { errorHandler, notFound } = require("./middleware/errorHandler");
const { createAdminRouter } = require("./routes/adminRoutes");
const { createStudentRouter } = require("./routes/studentRoutes");

function createApp(pool, authOptions) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", "loopback");
  app.use(express.json({ limit: "16kb" }));

  const adminAuth = createAdminAuth(authOptions);
  const registrationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: { message: "Too many registration attempts. Try again later." },
    },
  });

  app.get("/", (request, response) => {
    response.json({
      name: "Student Management API",
      status: "ok",
      endpoints: {
        health: "GET /health",
        registerStudent: "POST /students",
        adminLogin: "POST /admin/login",
        adminSession: "GET /admin/session",
        listStudents: "GET /students (admin sign-in required)",
        getStudent: "GET /students/:id (admin sign-in required)",
        updateStudent: "PUT /students/:id (admin sign-in required)",
        deleteStudent: "DELETE /students/:id (admin sign-in required)",
      },
    });
  });
  app.get("/health", (request, response) => {
    response.json({ status: "ok" });
  });
  app.use("/admin", createAdminRouter(adminAuth));
  app.use(
    "/students",
    createStudentRouter(pool, requireAdmin(adminAuth), registrationLimiter),
  );
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
