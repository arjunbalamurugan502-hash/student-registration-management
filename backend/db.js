const fs = require("node:fs");
const mysql = require("mysql2/promise");

const port = Number(process.env.DB_PORT || 3306);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("DB_PORT must be a valid TCP port.");
}

const poolOptions = {
  host: process.env.DB_HOST || "localhost",
  port,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "student_management",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: "utf8mb4",
  timezone: "Z",
  dateStrings: true,
};

if (process.env.DB_SSL_CA) {
  poolOptions.ssl = { ca: fs.readFileSync(process.env.DB_SSL_CA, "utf8") };
} else if (process.env.DB_SERVER_PUBLIC_KEY) {
  poolOptions.serverPublicKey = fs.readFileSync(
    process.env.DB_SERVER_PUBLIC_KEY,
    "utf8",
  );
}

const pool = mysql.createPool(poolOptions);

module.exports = pool;
