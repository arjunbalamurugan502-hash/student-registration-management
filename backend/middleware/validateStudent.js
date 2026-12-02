const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phonePattern = /^[+\d\s().-]+$/;
const genders = ["Female", "Male", "Non-binary", "Prefer not to say"];
const departmentCourses = {
  "Computer Science": [
    "Computer Science",
    "Software Engineering",
    "Data Science",
    "Cybersecurity",
  ],
  Business: ["Business Administration", "Accounting", "Marketing", "Finance"],
  Engineering: [
    "Electrical Engineering",
    "Mechanical Engineering",
    "Civil Engineering",
  ],
  Arts: ["Graphic Design", "Media Studies", "English Literature"],
  Science: ["Biology", "Chemistry", "Physics", "Mathematics"],
  Education: ["Early Childhood Education", "Secondary Education"],
  Other: ["Other"],
};

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsedDate = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === value
  );
}

function validateStudent(request, response, next) {
  const body = request.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    response.status(400).json({
      error: { message: "Request body must be a JSON object." },
    });
    return;
  }

  const fullName = typeof body.name === "string" ? body.name.trim() : "";
  const emailAddress =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const phoneNumber =
    typeof body.phone === "string" ? body.phone.trim() : "";
  const dateOfBirth =
    typeof body.dateOfBirth === "string" ? body.dateOfBirth.trim() : "";
  const gender = typeof body.gender === "string" ? body.gender.trim() : "";
  const department =
    typeof body.department === "string" ? body.department.trim() : "";
  const course = typeof body.course === "string" ? body.course.trim() : "";
  const address = typeof body.address === "string" ? body.address.trim() : "";
  const admissionDate =
    typeof body.admissionDate === "string" ? body.admissionDate.trim() : "";
  const yearOfStudy = Number(body.yearOfStudy);
  const errors = [];

  if (fullName.length < 2 || fullName.length > 120) {
    errors.push({ field: "name", message: "Must be 2 to 120 characters." });
  }
  if (emailAddress.length > 254 || !emailPattern.test(emailAddress)) {
    errors.push({ field: "email", message: "Must be a valid email address." });
  }
  const phoneDigits = phoneNumber.replace(/\D/g, "").length;
  if (
    phoneNumber.length > 32 ||
    !phonePattern.test(phoneNumber) ||
    phoneDigits < 7 ||
    phoneDigits > 15
  ) {
    errors.push({
      field: "phone",
      message: "Enter a valid phone number with 7 to 15 digits.",
    });
  }
  if (
    !isValidDate(dateOfBirth) ||
    dateOfBirth > new Date().toISOString().slice(0, 10)
  ) {
    errors.push({ field: "dateOfBirth", message: "Enter a valid date of birth." });
  }
  if (!genders.includes(gender)) {
    errors.push({ field: "gender", message: "Select a valid gender." });
  }
  if (
    department.length < 2 ||
    department.length > 100 ||
    !departmentCourses[department]
  ) {
    errors.push({ field: "department", message: "Select a valid department." });
  }
  if (!departmentCourses[department]?.includes(course)) {
    errors.push({
      field: "course",
      message: "Select a course offered by the chosen department.",
    });
  }
  if (!Number.isInteger(yearOfStudy) || yearOfStudy < 1 || yearOfStudy > 8) {
    errors.push({
      field: "yearOfStudy",
      message: "Must be a whole number from 1 to 8.",
    });
  }
  if (!isValidDate(admissionDate)) {
    errors.push({
      field: "admissionDate",
      message: "Enter a valid admission date.",
    });
  }
  if (address.length < 2 || address.length > 500) {
    errors.push({ field: "address", message: "Must be 2 to 500 characters." });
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
    name: fullName,
    email: emailAddress,
    phone: phoneNumber,
    dateOfBirth,
    gender,
    department,
    course,
    yearOfStudy,
    admissionDate,
    address,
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
