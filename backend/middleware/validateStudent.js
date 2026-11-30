const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateStudent(request, response, next) {
  const body = request.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    response.status(400).json({
      error: { message: "Request body must be a JSON object." },
    });
    return;
  }

  const errors = [];
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  const emailAddress =
    typeof body.emailAddress === "string"
      ? body.emailAddress.trim().toLowerCase()
      : "";
  const department =
    typeof body.department === "string" ? body.department.trim() : "";

  if (fullName.length < 2 || fullName.length > 100) {
    errors.push({ field: "fullName", message: "Must be 2 to 100 characters." });
  }
  if (emailAddress.length > 254 || !emailPattern.test(emailAddress)) {
    errors.push({ field: "emailAddress", message: "Must be a valid email address." });
  }
  if (department.length < 2 || department.length > 100) {
    errors.push({ field: "department", message: "Must be 2 to 100 characters." });
  }
  if (!Number.isInteger(body.age) || body.age < 1 || body.age > 120) {
    errors.push({
      field: "age",
      message: "Must be a whole number from 1 to 120.",
    });
  }

  if (errors.length > 0) {
    response.status(400).json({
      error: {
        message: "Please correct the invalid student details.",
        errors,
      },
    });
    return;
  }

  request.studentDetails = {
    fullName,
    emailAddress,
    department,
    age: body.age,
  };
  next();
}

function validateStudentId(request, response, next) {
  const id = Number(request.params.id);
  if (!/^\d+$/.test(request.params.id) || !Number.isSafeInteger(id) || id < 1) {
    response.status(400).json({
      error: { message: "Student ID must be a positive whole number." },
    });
    return;
  }

  request.studentId = id;
  next();
}

module.exports = { validateStudent, validateStudentId };
