import {
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";

const COOKIE_NAME = "student_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;

function readCookie(request) {
  const cookies = request.headers.cookie || "";
  const entry = cookies
    .split(";")
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${COOKIE_NAME}=`));
  return entry?.slice(COOKIE_NAME.length + 1) || "";
}

function safeEqual(first, second) {
  const firstBuffer = Buffer.from(first);
  const secondBuffer = Buffer.from(second);
  if (firstBuffer.length !== secondBuffer.length) return false;
  return timingSafeEqual(firstBuffer, secondBuffer);
}

export function createAdminAuth({
  adminPassword,
  sessionSecret,
  secureCookies = false,
}) {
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

      const expectedSignature = sign(payload);
      if (!safeEqual(signature, expectedSignature)) return false;

      const expiresAt = Number(payload.split(".", 1)[0]);
      return Number.isSafeInteger(expiresAt) && expiresAt > Date.now();
    },
    createCookie() {
      const expiresAt = Date.now() + SESSION_TTL_SECONDS * 1000;
      const payload = `${expiresAt}.${randomBytes(32).toString("base64url")}`;
      const encodedPayload = Buffer.from(payload).toString("base64url");
      const value = `${encodedPayload}.${sign(payload)}`;
      return [
        `${COOKIE_NAME}=${value}`,
        "HttpOnly",
        "SameSite=Strict",
        "Path=/api",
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
        "Path=/api",
        "Max-Age=0",
        secureCookies ? "Secure" : "",
      ]
        .filter(Boolean)
        .join("; ");
    },
  };
}
