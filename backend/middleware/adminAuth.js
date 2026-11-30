const {
  createHmac,
  randomBytes,
  timingSafeEqual,
} = require("node:crypto");

const COOKIE_NAME = "student_management_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

function readCookie(request) {
  const cookies = request.headers.cookie || "";
  const entry = cookies
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${COOKIE_NAME}=`));
  return entry ? entry.slice(COOKIE_NAME.length + 1) : "";
}

function safeEqual(first, second) {
  const firstBuffer = Buffer.from(first);
  const secondBuffer = Buffer.from(second);
  return (
    firstBuffer.length === secondBuffer.length &&
    timingSafeEqual(firstBuffer, secondBuffer)
  );
}

function createAdminAuth({
  adminPassword = process.env.ADMIN_PASSWORD,
  sessionSecret = process.env.SESSION_SECRET,
  secureCookies = process.env.COOKIE_SECURE === "true",
} = {}) {
  const configured =
    typeof adminPassword === "string" &&
    adminPassword.length >= 16 &&
    typeof sessionSecret === "string" &&
    sessionSecret.length >= 32;

  function sign(value) {
    return createHmac("sha256", sessionSecret).update(value).digest("base64url");
  }

  return {
    isConfigured: () => configured,
    matchesPassword(password) {
      return (
        configured &&
        typeof password === "string" &&
        password.length <= 1024 &&
        safeEqual(password, adminPassword)
      );
    },
    isAuthenticated(request) {
      if (!configured) return false;

      const [encodedPayload, signature, extra] = readCookie(request).split(".");
      if (!encodedPayload || !signature || extra) return false;

      let payload;
      try {
        payload = Buffer.from(encodedPayload, "base64url").toString("utf8");
      } catch {
        return false;
      }

      if (!safeEqual(signature, sign(payload))) return false;

      const expiresAt = Number(payload.split(".", 1)[0]);
      return Number.isSafeInteger(expiresAt) && expiresAt > Date.now();
    },
    createCookie() {
      const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
      const payload = `${expiresAt}.${randomBytes(32).toString("base64url")}`;
      const encodedPayload = Buffer.from(payload).toString("base64url");
      return [
        `${COOKIE_NAME}=${encodedPayload}.${sign(payload)}`,
        "HttpOnly",
        "SameSite=Strict",
        "Path=/",
        `Max-Age=${SESSION_TTL_SECONDS}`,
        secureCookies ? "Secure" : "",
      ]
        .filter(Boolean)
        .join("; ");
    },
    clearCookie() {
      return [
        `${COOKIE_NAME}=`,
        "HttpOnly",
        "SameSite=Strict",
        "Path=/",
        "Max-Age=0",
        secureCookies ? "Secure" : "",
      ]
        .filter(Boolean)
        .join("; ");
    },
  };
}

function requireAdmin(adminAuth) {
  return (request, response, next) => {
    if (!adminAuth.isAuthenticated(request)) {
      response.status(401).json({
        error: { message: "Administrator sign-in is required." },
      });
      return;
    }

    next();
  };
}

module.exports = { createAdminAuth, requireAdmin };
