import { useEffect, useRef, useState } from "react";
import {
  createStudent,
  deleteStudent,
  getAdminSession,
  getStudents,
  loginAdmin,
  logoutAdmin,
  updateStudent,
} from "./api/students.js";
import AdminLogin from "./components/AdminLogin.jsx";
import Dashboard from "./components/Dashboard.jsx";
import Navbar from "./components/Navbar.jsx";
import SearchBar from "./components/SearchBar.jsx";
import StudentForm from "./components/StudentForm.jsx";
import StudentList from "./components/StudentList.jsx";
import "./App.css";

function App() {
  const [students, setStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [editingStudent, setEditingStudent] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const formRef = useRef(null);

  useEffect(() => {
    let active = true;
    getAdminSession()
      .then(({ authenticated }) => {
        if (!active) return undefined;
        setIsAdmin(authenticated);
        if (!authenticated) return undefined;
        return getStudents().then((savedStudents) => {
          if (active) setStudents(savedStudents);
        });
      })
      .catch((error) => {
        console.error("Could not initialize the student app.", error);
        if (active) setApiError(error.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timeoutId = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timeoutId);
  }, [notice]);

  const filteredStudents = students.filter((student) => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return true;
    return [student.id, student.name, student.email, student.department].some(
      (value) => String(value || "").toLowerCase().includes(query),
    );
  });

  async function handleSaveStudent(studentDetails) {
    if (editingStudent) {
      const updatedStudent = await updateStudent(
        editingStudent.id,
        studentDetails,
      );
      setStudents((currentStudents) =>
        currentStudents.map((student) =>
          student.id === updatedStudent.id ? updatedStudent : student,
        ),
      );
      setApiError("");
      setNotice({ type: "success", text: "Student details updated successfully." });
      setEditingStudent(null);
      return;
    }

    const newStudent = await createStudent(studentDetails);
    if (isAdmin) {
      setStudents((currentStudents) => [newStudent, ...currentStudents]);
    }
    setApiError("");
    setNotice({
      type: "success",
      text: isAdmin
        ? "Student registered successfully."
        : "Your registration was submitted successfully.",
    });
  }

  async function handleLogin(password) {
    await loginAdmin(password);
    const savedStudents = await getStudents();
    setStudents(savedStudents);
    setIsAdmin(true);
    setApiError("");
    setNotice({ type: "success", text: "Signed in as administrator." });
  }

  async function handleLogout() {
    try {
      await logoutAdmin();
      setStudents([]);
      setEditingStudent(null);
      setIsAdmin(false);
      setNotice(null);
      setApiError("");
    } catch (error) {
      console.error("Could not sign out.", error);
      setApiError(error.message);
    }
  }

  function handleEditStudent(student) {
    setEditingStudent(student);
    setNotice(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleCancelEdit() {
    setEditingStudent(null);
  }

  async function handleDeleteStudent(student) {
    const confirmed = window.confirm(
      `Delete ${student.name} (${student.id})? This action cannot be undone.`,
    );
    if (!confirmed) return;

    try {
      await deleteStudent(student.id);
      setStudents((currentStudents) =>
        currentStudents.filter((currentStudent) => currentStudent.id !== student.id),
      );
      if (editingStudent?.id === student.id) setEditingStudent(null);
      setApiError("");
      setNotice({ type: "success", text: `${student.name} was deleted.` });
    } catch (error) {
      console.error("Could not delete the student.", error);
      setApiError(error.message);
    }
  }

  return (
    <div className="app-shell" id="top">
      <Navbar isAdmin={isAdmin} onLogout={handleLogout} />
      <main className="page-content">
        <section className="welcome-section" aria-labelledby="page-title">
          <div>
            <p className="eyebrow">
              {isAdmin ? "CAMPUS ADMINISTRATION" : "STUDENT REGISTRATION"}
            </p>
            <h1 id="page-title">
              {isAdmin ? "Student management" : "Student registration"}
            </h1>
            <p className="welcome-copy">
              {isAdmin
                ? "A clear view of your student community, all in one place."
                : "Complete the form to submit your student registration."}
            </p>
          </div>
          <a className="primary-button welcome-action" href="#registration">
            <span aria-hidden="true">＋</span> Register student
          </a>
        </section>

        {apiError && (
          <div className="storage-warning" role="alert">
            <span aria-hidden="true">!</span>
            {apiError}
          </div>
        )}

        {isAdmin && <Dashboard students={students} />}

        <section className="content-grid" aria-label="Student administration">
          <div className="panel registration-panel" id="registration" ref={formRef}>
            <div className="panel-heading">
              <div>
                  <p className="eyebrow">STUDENT RECORD</p>
                  <h2>{editingStudent ? "Edit student" : "Register a student"}</h2>
              </div>
              <span className="heading-icon" aria-hidden="true">
                {editingStudent ? "✎" : "＋"}
              </span>
            </div>
            {!isAdmin && !editingStudent && (
              <p className="privacy-note">
                Your personal information is visible only to authorized
                administrators.
              </p>
            )}
            {notice && (
              <div className={`notice notice-${notice.type}`} role="status">
                <span aria-hidden="true">✓</span> {notice.text}
              </div>
            )}
            <StudentForm
              editingStudent={editingStudent}
              onSave={handleSaveStudent}
              onCancelEdit={handleCancelEdit}
            />
          </div>

          <section className="panel students-panel" id="students">
            <div className="panel-heading students-heading">
              <div>
                <p className="eyebrow">
                  {isAdmin ? "DIRECTORY" : "ADMINISTRATOR"}
                </p>
                <h2>{isAdmin ? "All students" : "Admin access"}</h2>
              </div>
              {isAdmin && (
                <span className="student-count">
                  {filteredStudents.length}{" "}
                  {filteredStudents.length === 1 ? "student" : "students"}
                </span>
              )}
            </div>
            {isAdmin ? (
              <>
                <SearchBar searchTerm={searchTerm} onSearch={setSearchTerm} />
                <StudentList
                  students={filteredStudents}
                  isLoading={isLoading}
                  hasSearch={Boolean(searchTerm.trim())}
                  onEdit={handleEditStudent}
                  onDelete={handleDeleteStudent}
                />
              </>
            ) : (
              <AdminLogin onLogin={handleLogin} />
            )}
          </section>
        </section>

        <footer className="page-footer">
          <span>Campus Student Management</span>
          <span>
            Student records are visible only to authorized administrators.
          </span>
        </footer>
      </main>
    </div>
  );
}

export default App;
