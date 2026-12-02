import { useEffect, useState } from "react";
import {
  departmentCourses,
  genderOptions,
  validateStudentDetails,
} from "../../shared/studentData.js";

const initialValues = {
  name: "",
  email: "",
  phone: "",
  dateOfBirth: "",
  gender: "",
  department: "",
  course: "",
  yearOfStudy: "1",
  admissionDate: new Date().toISOString().slice(0, 10),
  address: "",
};

function StudentForm({ editingStudent, onSave, onCancelEdit }) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingStudent) {
      setValues({
        ...initialValues,
        ...editingStudent,
      });
      setErrors({});
      setSubmitted(false);
      setSubmitError("");
    } else {
      setValues(initialValues);
      setErrors({});
      setSubmitted(false);
      setSubmitError("");
    }
  }, [editingStudent]);

  function handleChange(event) {
    const { name, value } = event.target;
    const nextValues = { ...values, [name]: value };
    if (name === "department" && !departmentCourses[value]?.includes(values.course)) {
      nextValues.course = "";
    }
    setValues(nextValues);
    setSubmitError("");
    if (submitted) setErrors(validateStudentDetails(nextValues));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateStudentDetails(values);
    setErrors(validationErrors);
    setSubmitted(true);

    if (Object.keys(validationErrors).length > 0) return;

    setIsSubmitting(true);
    setSubmitError("");
    try {
      await onSave({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        dateOfBirth: values.dateOfBirth,
        gender: values.gender,
        department: values.department,
        course: values.course,
        yearOfStudy: Number(values.yearOfStudy),
        admissionDate: values.admissionDate,
        address: values.address.trim(),
      });
      setValues(initialValues);
      setErrors({});
      setSubmitted(false);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Could not save this student.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function renderError(field) {
    return errors[field] ? (
      <span className="field-error" id={`${field}-error`}>
        {errors[field]}
      </span>
    ) : null;
  }

  const courses = departmentCourses[values.department] || [];

  return (
    <form className="student-form" onSubmit={handleSubmit} noValidate>
      <div className="form-grid">
        <div className="form-field full-width">
          <label htmlFor="student-id">Student ID</label>
          <div className="id-field">
            <span className="id-badge" aria-hidden="true">
              ID
            </span>
            <input
              id="student-id"
              type="text"
              value={editingStudent?.id || "Generated automatically"}
              readOnly
              aria-describedby="student-id-help"
            />
          </div>
          <span className="field-hint" id="student-id-help">
            {editingStudent
              ? "Student ID cannot be changed."
              : "A unique ID will be assigned after registration."}
          </span>
        </div>

        <div className="form-field">
          <label htmlFor="name">
            Student name <span className="required-mark">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="e.g. Alex Morgan"
            value={values.name}
            onChange={handleChange}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "name-error" : undefined}
          />
          {renderError("name")}
        </div>

        <div className="form-field">
          <label htmlFor="email">
            Email address <span className="required-mark">*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="alex@example.com"
            value={values.email}
            onChange={handleChange}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          {renderError("email")}
        </div>

        <div className="form-field">
          <label htmlFor="phone">
            Phone number <span className="required-mark">*</span>
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="+1 (555) 000-0000"
            value={values.phone}
            onChange={handleChange}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? "phone-error" : undefined}
          />
          {renderError("phone")}
        </div>

        <div className="form-field">
          <label htmlFor="dateOfBirth">
            Date of birth <span className="required-mark">*</span>
          </label>
          <input
            id="dateOfBirth"
            name="dateOfBirth"
            type="date"
            max={new Date().toISOString().slice(0, 10)}
            value={values.dateOfBirth}
            onChange={handleChange}
            aria-invalid={Boolean(errors.dateOfBirth)}
            aria-describedby={
              errors.dateOfBirth ? "dateOfBirth-error" : undefined
            }
          />
          {renderError("dateOfBirth")}
        </div>

        <div className="form-field">
          <label htmlFor="gender">
            Gender <span className="required-mark">*</span>
          </label>
          <select
            id="gender"
            name="gender"
            value={values.gender}
            onChange={handleChange}
            aria-invalid={Boolean(errors.gender)}
            aria-describedby={errors.gender ? "gender-error" : undefined}
          >
            <option value="">Select gender</option>
            {genderOptions.map((gender) => (
              <option key={gender} value={gender}>
                {gender}
              </option>
            ))}
          </select>
          {renderError("gender")}
        </div>

        <div className="form-field">
          <label htmlFor="department">
            Department <span className="required-mark">*</span>
          </label>
          <select
            id="department"
            name="department"
            value={values.department}
            onChange={handleChange}
            aria-invalid={Boolean(errors.department)}
            aria-describedby={
              errors.department ? "department-error" : undefined
            }
          >
            <option value="">Select department</option>
            {Object.keys(departmentCourses).map((department) => (
              <option key={department} value={department}>
                {department}
              </option>
            ))}
          </select>
          {renderError("department")}
        </div>

        <div className="form-field">
          <label htmlFor="course">
            Course <span className="required-mark">*</span>
          </label>
          <select
            id="course"
            name="course"
            value={values.course}
            onChange={handleChange}
            disabled={!values.department}
            aria-invalid={Boolean(errors.course)}
            aria-describedby={errors.course ? "course-error" : undefined}
          >
            <option value="">
              {values.department ? "Select course" : "Choose a department first"}
            </option>
            {courses.map((course) => (
              <option key={course} value={course}>
                {course}
              </option>
            ))}
          </select>
          {renderError("course")}
        </div>

        <div className="form-field">
          <label htmlFor="yearOfStudy">
            Year of study <span className="required-mark">*</span>
          </label>
          <select
            id="yearOfStudy"
            name="yearOfStudy"
            value={values.yearOfStudy}
            onChange={handleChange}
            aria-invalid={Boolean(errors.yearOfStudy)}
            aria-describedby={
              errors.yearOfStudy ? "yearOfStudy-error" : undefined
            }
          >
            <option value="">Select year</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((year) => (
              <option key={year} value={year}>
                Year {year}
              </option>
            ))}
          </select>
          {renderError("yearOfStudy")}
        </div>

        <div className="form-field">
          <label htmlFor="admissionDate">
            Admission date <span className="required-mark">*</span>
          </label>
          <input
            id="admissionDate"
            name="admissionDate"
            type="date"
            value={values.admissionDate}
            onChange={handleChange}
            aria-invalid={Boolean(errors.admissionDate)}
            aria-describedby={
              errors.admissionDate ? "admissionDate-error" : undefined
            }
          />
          {renderError("admissionDate")}
        </div>

        <div className="form-field full-width">
          <label htmlFor="address">
            Address <span className="required-mark">*</span>
          </label>
          <textarea
            id="address"
            name="address"
            rows="3"
            autoComplete="street-address"
            placeholder="Street address, city, and postal code"
            value={values.address}
            onChange={handleChange}
            aria-invalid={Boolean(errors.address)}
            aria-describedby={errors.address ? "address-error" : undefined}
          />
          {renderError("address")}
        </div>
      </div>

      <div className="form-actions">
        {submitError && (
          <p className="field-error form-submit-error" role="alert">
            {submitError}
          </p>
        )}
        {editingStudent && (
          <button
            className="secondary-button"
            type="button"
            onClick={onCancelEdit}
            disabled={isSubmitting}
          >
            Cancel
          </button>
        )}
        <button
          className="primary-button submit-button"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting
            ? "Saving..."
            : editingStudent
              ? "Save changes"
              : "Register student"}
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </form>
  );
}

export default StudentForm;
