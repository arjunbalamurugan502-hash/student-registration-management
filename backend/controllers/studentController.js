const studentColumns = `
  id AS studentId,
  full_name AS fullName,
  email AS emailAddress,
  department,
  age,
  registration_date AS registrationDate
`;

function createStudentController(pool) {
  return {
    async listStudents(request, response) {
      const [students] = await pool.execute(
        `SELECT ${studentColumns} FROM students ORDER BY id DESC`,
      );
      response.json({ students });
    },

    async getStudent(request, response) {
      const [students] = await pool.execute(
        `SELECT ${studentColumns} FROM students WHERE id = ?`,
        [request.studentId],
      );
      if (students.length === 0) {
        response.status(404).json({
          error: { message: "Student was not found." },
        });
        return;
      }

      response.json({ student: students[0] });
    },

    async createStudent(request, response) {
      const { fullName, emailAddress, department, age } = request.studentDetails;
      const [result] = await pool.execute(
        `INSERT INTO students (full_name, email, department, age)
         VALUES (?, ?, ?, ?)`,
        [fullName, emailAddress, department, age],
      );
      const [students] = await pool.execute(
        `SELECT ${studentColumns} FROM students WHERE id = ?`,
        [result.insertId],
      );

      response.status(201).json({
        message: "Student registered successfully.",
        student: students[0],
      });
    },

    async updateStudent(request, response) {
      const { fullName, emailAddress, department, age } = request.studentDetails;
      await pool.execute(
        `UPDATE students
         SET full_name = ?, email = ?, department = ?, age = ?
         WHERE id = ?`,
        [fullName, emailAddress, department, age, request.studentId],
      );
      const [students] = await pool.execute(
        `SELECT ${studentColumns} FROM students WHERE id = ?`,
        [request.studentId],
      );
      if (students.length === 0) {
        response.status(404).json({
          error: { message: "Student was not found." },
        });
        return;
      }

      response.json({
        message: "Student updated successfully.",
        student: students[0],
      });
    },

    async deleteStudent(request, response) {
      const [result] = await pool.execute(
        "DELETE FROM students WHERE id = ?",
        [request.studentId],
      );
      if (result.affectedRows === 0) {
        response.status(404).json({
          error: { message: "Student was not found." },
        });
        return;
      }

      response.json({ message: "Student deleted successfully." });
    },
  };
}

module.exports = { createStudentController };
