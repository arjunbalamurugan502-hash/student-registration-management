function StudentList({ students, hasSearch, isLoading, onEdit, onDelete }) {
  if (isLoading) {
    return (
      <div className="empty-state" role="status">
        <span className="empty-icon" aria-hidden="true">
          …
        </span>
        <h3>Loading students</h3>
        <p>Connecting to the student database.</p>
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div className="empty-state">
        <span className="empty-icon" aria-hidden="true">
          {hasSearch ? "⌕" : "♙"}
        </span>
        <h3>{hasSearch ? "No matching students" : "No students yet"}</h3>
        <p>
          {hasSearch
            ? "Try another name, ID, email, or department."
            : "Your registered students will appear here."}
        </p>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="student-table">
        <thead>
          <tr>
            <th scope="col">Student</th>
            <th scope="col">Contact</th>
            <th scope="col">Department</th>
            <th scope="col">Course</th>
            <th scope="col">Year</th>
            <th scope="col">Admission date</th>
            <th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student.id}>
              <td>
                <div className="table-student">
                  <span className="student-avatar" aria-hidden="true">
                    {student.name?.trim().charAt(0).toUpperCase() || "S"}
                  </span>
                  <span className="table-student-info">
                    <strong>{student.name}</strong>
                    <span>{student.id}</span>
                  </span>
                </div>
              </td>
              <td>
                <span className="contact-email">{student.email}</span>
                <span className="contact-phone">{student.phone}</span>
              </td>
              <td>
                <span className="department-tag">{student.department}</span>
              </td>
              <td>{student.course}</td>
              <td>Year {student.yearOfStudy}</td>
              <td>{student.admissionDate}</td>
              <td>
                <div className="row-actions">
                  <button
                    className="icon-button edit-action"
                    type="button"
                    onClick={() => onEdit(student)}
                    aria-label={`Edit ${student.name}`}
                    title="Edit student"
                  >
                    ✎
                  </button>
                  <button
                    className="icon-button delete-action"
                    type="button"
                    onClick={() => onDelete(student)}
                    aria-label={`Delete ${student.name}`}
                    title="Delete student"
                  >
                    ×
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default StudentList;
