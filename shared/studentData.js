export const departmentCourses = {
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

export const genderOptions = [
  "Female",
  "Male",
  "Non-binary",
  "Prefer not to say",
];

const requiredFields = {
  name: "Student name",
  email: "Email address",
  phone: "Phone number",
  dateOfBirth: "Date of birth",
  gender: "Gender",
  department: "Department",
  course: "Course",
  yearOfStudy: "Year of study",
  admissionDate: "Admission date",
  address: "Address",
};

export function validateStudentDetails(values) {
  const errors = {};

  Object.entries(requiredFields).forEach(([field, label]) => {
    if (!String(values[field] || "").trim()) {
      errors[field] = `${label} is required.`;
    }
  });

  const email = String(values.email || "").trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  } else if (email.length > 254) {
    errors.email = "Email address must be 254 characters or fewer.";
  }

  const phone = String(values.phone || "").trim();
  if (phone) {
    const digits = phone.replace(/\D/g, "");
    if (!/^[+\d\s().-]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
      errors.phone = "Enter a valid phone number (7–15 digits).";
    }
  }

  const dateOfBirth = String(values.dateOfBirth || "");
  if (dateOfBirth) {
    const parsedDate = new Date(`${dateOfBirth}T00:00:00.000Z`);
    const isValidDate =
      /^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) &&
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.toISOString().slice(0, 10) === dateOfBirth;
    if (!isValidDate) {
      errors.dateOfBirth = "Enter a valid date of birth.";
    } else if (dateOfBirth > new Date().toISOString().slice(0, 10)) {
      errors.dateOfBirth = "Date of birth cannot be in the future.";
    }
  }

  const admissionDate = String(values.admissionDate || "");
  if (admissionDate) {
    const parsedDate = new Date(`${admissionDate}T00:00:00.000Z`);
    const isValidDate =
      /^\d{4}-\d{2}-\d{2}$/.test(admissionDate) &&
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.toISOString().slice(0, 10) === admissionDate;
    if (!isValidDate) {
      errors.admissionDate = "Enter a valid admission date.";
    }
  }

  const yearOfStudy = Number(values.yearOfStudy);
  if (
    !Number.isInteger(yearOfStudy) ||
    yearOfStudy < 1 ||
    yearOfStudy > 8
  ) {
    errors.yearOfStudy = "Select a year of study from 1 to 8.";
  }

  if (values.gender && !genderOptions.includes(values.gender)) {
    errors.gender = "Select a valid gender option.";
  }

  if (values.department && !Object.hasOwn(departmentCourses, values.department)) {
    errors.department = "Select a valid department.";
  }

  if (values.course && !departmentCourses[values.department]?.includes(values.course)) {
    errors.course = "Select a course offered by the chosen department.";
  }

  const maximumLengths = {
    name: 120,
    phone: 32,
    course: 120,
    address: 500,
  };
  Object.entries(maximumLengths).forEach(([field, maximum]) => {
    if (String(values[field] || "").trim().length > maximum) {
      errors[field] = `${requiredFields[field]} must be ${maximum} characters or fewer.`;
    }
  });

  return errors;
}
