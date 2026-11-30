const express = require("express");
const { createStudentController } = require("../controllers/studentController");
const {
  validateStudent,
  validateStudentId,
} = require("../middleware/validateStudent");

function createStudentRouter(pool) {
  const router = express.Router();
  const controller = createStudentController(pool);

  router.get("/", controller.listStudents);
  router.post("/", validateStudent, controller.createStudent);
  router.get("/:id", validateStudentId, controller.getStudent);
  router.put("/:id", validateStudentId, validateStudent, controller.updateStudent);
  router.delete("/:id", validateStudentId, controller.deleteStudent);

  return router;
}

module.exports = { createStudentRouter };
