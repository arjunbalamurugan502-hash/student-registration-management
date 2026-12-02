const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const { createApp } = require("./app");
const pool = require("./db");

if (
  typeof process.env.ADMIN_PASSWORD !== "string" ||
  process.env.ADMIN_PASSWORD.length < 16
) {
  throw new Error("ADMIN_PASSWORD must contain at least 16 characters.");
}
if (
  typeof process.env.SESSION_SECRET !== "string" ||
  process.env.SESSION_SECRET.length < 32
) {
  throw new Error("SESSION_SECRET must contain at least 32 characters.");
}

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}

async function startServer() {
  await pool.query("SELECT 1");

  const server = createApp(pool).listen(port, host, () => {
    console.log(`Student API listening at http://localhost:${port}`);
  });

  server.on("error", (error) => {
    console.error("Could not start the student API server.", error);
    pool.end().catch((closeError) => {
      console.error("Could not close the MySQL connection pool.", closeError);
    });
    process.exitCode = 1;
  });

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => {
      server.close((error) => {
        if (error) {
          console.error("Could not shut down the API server cleanly.", error);
          process.exitCode = 1;
        }
        pool.end().catch((closeError) => {
          console.error("Could not close the MySQL connection pool.", closeError);
          process.exitCode = 1;
        });
      });
    });
  }
}

startServer().catch(async (error) => {
  console.error(
    "Could not connect to MySQL. Check that MySQL is running and verify backend/.env.",
    error,
  );
  try {
    await pool.end();
  } catch (closeError) {
    console.error("Could not close the MySQL connection pool.", closeError);
  }
  process.exitCode = 1;
});
