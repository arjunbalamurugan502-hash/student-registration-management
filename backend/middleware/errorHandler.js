function notFound(request, response) {
  response.status(404).json({
    error: { message: "API endpoint was not found." },
  });
}

function errorHandler(error, request, response, next) {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error.type === "entity.parse.failed") {
    response.status(400).json({
      error: { message: "Request body must contain valid JSON." },
    });
    return;
  }

  if (error.type === "entity.too.large") {
    response.status(413).json({
      error: { message: "Request body must be 16 KB or smaller." },
    });
    return;
  }

  if (error.code === "ER_DUP_ENTRY") {
    response.status(409).json({
      error: { message: "A student with this email address already exists." },
    });
    return;
  }

  console.error("Student API request failed.", error);
  response.status(500).json({
    error: { message: "An unexpected server error occurred." },
  });
}

module.exports = { errorHandler, notFound };
