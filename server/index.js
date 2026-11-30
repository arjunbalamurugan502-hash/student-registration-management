import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { createApiServer } from "./api.js";
import { createDatabase } from "./database.js";

const envFile = resolve(process.cwd(), ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const databasePath = fileURLToPath(new URL("./data/students.sqlite", import.meta.url));
const database = createDatabase(databasePath);
const server = createApiServer(database);
const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.API_PORT || process.env.PORT || 3001);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("API_PORT must be a valid TCP port.");
}

server.on("error", (error) => {
  console.error("Could not start the student API server.", error);
  database.close();
  process.exitCode = 1;
});

server.listen(port, host, () => {
  console.log(`Student API listening at http://${host}:${port}`);
  console.log(`SQLite database: ${databasePath}`);
});

function shutDown() {
  server.close((error) => {
    database.close();
    if (error) {
      console.error("Could not shut down the student API cleanly.", error);
      process.exitCode = 1;
    }
  });
}

process.once("SIGINT", shutDown);
process.once("SIGTERM", shutDown);

if (process.argv[1] && resolve(process.argv[1]) !== fileURLToPath(import.meta.url)) {
  server.close();
  database.close();
  throw new Error("Run server/index.js directly to start the API.");
}
