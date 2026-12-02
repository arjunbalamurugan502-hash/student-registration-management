function Dashboard({ students }) {
  const today = new Date().toISOString().slice(0, 10);
  const activeCount = students.filter(
    (student) => !student.admissionDate || student.admissionDate <= today,
  ).length;
  const departmentCount = new Set(
    students.map((student) => student.department).filter(Boolean),
  ).size;
  const recentStudents = [...students]
    .sort(
      (first, second) =>
        new Date(second.createdAt || 0).getTime() -
        new Date(first.createdAt || 0).getTime(),
    )
    .slice(0, 5);

  return (
    <section className="dashboard-grid" aria-label="Student dashboard">
      <article className="stat-card">
        <div className="stat-card-top">
          <span className="stat-label">Total students</span>
          <span className="stat-icon stat-blue" aria-hidden="true">
            ♙
          </span>
        </div>
        <strong className="stat-value">{students.length}</strong>
        <span className="stat-caption">Registered student records</span>
      </article>

      <article className="stat-card">
        <div className="stat-card-top">
          <span className="stat-label">Active students</span>
          <span className="stat-icon stat-violet" aria-hidden="true">
            ✓
          </span>
        </div>
        <strong className="stat-value">{activeCount}</strong>
        <span className="stat-caption">Admission date reached</span>
      </article>

      <article className="stat-card">
        <div className="stat-card-top">
          <span className="stat-label">Departments</span>
          <span className="stat-icon stat-violet" aria-hidden="true">
            ▦
          </span>
        </div>
        <strong className="stat-value">{departmentCount}</strong>
        <span className="stat-caption">Represented in your directory</span>
      </article>

      <article className="stat-card recent-card">
        <div className="stat-card-top">
          <span className="stat-label">Recently registered</span>
          <span className="recent-indicator">
            <span /> Latest
          </span>
        </div>
        {recentStudents.length > 0 ? (
          <ul className="recent-list">
            {recentStudents.map((student) => (
              <li key={student.id}>
                <span className="recent-avatar" aria-hidden="true">
                  {student.name?.trim().charAt(0).toUpperCase() || "S"}
                </span>
                <span className="recent-student-info">
                  <strong>{student.name}</strong>
                  <span>{student.department}</span>
                </span>
                <time dateTime={student.createdAt}>
                  {student.createdAt
                    ? new Date(student.createdAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })
                    : ""}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="recent-empty">New registrations will appear here.</p>
        )}
      </article>
    </section>
  );
}

export default Dashboard;
