const express = require("express");
const rateLimit = require("express-rate-limit");

function createAdminRouter(adminAuth) {
  const router = express.Router();
  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: { message: "Too many sign-in attempts. Try again later." },
    },
  });

  router.get("/session", (request, response) => {
    response.json({ authenticated: adminAuth.isAuthenticated(request) });
  });

  router.post("/login", loginLimiter, (request, response) => {
    if (!adminAuth.isConfigured()) {
      response.status(503).json({
        error: { message: "Administrator access is not configured." },
      });
      return;
    }

    if (!adminAuth.matchesPassword(request.body?.password)) {
      response.status(401).json({
        error: { message: "The administrator password is incorrect." },
      });
      return;
    }

    response.setHeader("Set-Cookie", adminAuth.createCookie());
    response.json({ authenticated: true });
  });

  router.post("/logout", (request, response) => {
    response.setHeader("Set-Cookie", adminAuth.clearCookie());
    response.json({ authenticated: false });
  });

  return router;
}

module.exports = { createAdminRouter };
