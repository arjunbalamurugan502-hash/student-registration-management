const express = require("express");
const { createStudentRouter } = require("./routes/studentRoutes");
const { errorHandler, notFound } = require("./middleware/errorHandler");

function createApp(pool) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "16kb" }));

  app.get("/health", (request, response) => {
    response.json({ status: "ok" });
  });
  app.use("/students", createStudentRouter(pool));
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
