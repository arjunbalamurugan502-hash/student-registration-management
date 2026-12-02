const { createStudentModel } = require("../models/studentModel");

function createStudentController(pool) {
  const students = createStudentModel(pool);

  return {
    async listStudents(request, response) {
      response.json({ students: await students.list() });
    },

    async searchStudents(request, response) {
      const keyword = request.params.keyword.trim();
      if (!keyword) {
        response.status(400).json({
          error: { message: "Search keyword cannot be empty." },
        });
        return;
      }

      response.json({ students: await students.search(keyword) });
    },

    async getStudent(request, response) {
      const student = await students.findById(request.studentId);
      if (!student) {
        response.status(404).json({
          error: { message: "Student was not found." },
        });
        return;
      }

      response.json(student);
    },

    async createStudent(request, response) {
      const student = await students.create(request.studentDetails);
      response.status(201).json(student);
    },

    async updateStudent(request, response) {
      const student = await students.update(
        request.studentId,
        request.studentDetails,
      );
      if (!student) {
        response.status(404).json({
          error: { message: "Student was not found." },
        });
        return;
      }

      response.json(student);
    },

    async deleteStudent(request, response) {
      if (!(await students.delete(request.studentId))) {
        response.status(404).json({
          error: { message: "Student was not found." },
        });
        return;
      }

      response.status(204).end();
    },
  };
}

module.exports = { createStudentController };
