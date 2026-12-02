const express = require("express");
const { createStudentController } = require("../controllers/studentController");
const {
  validateStudent,
  validateStudentId,
} = require("../middleware/validateStudent");

function createStudentRouter(pool, requireAdmin, registrationLimiter) {
  const router = express.Router();
  const controller = createStudentController(pool);

  router.get("/", requireAdmin, controller.listStudents);
  router.get("/search/:keyword", requireAdmin, controller.searchStudents);
  router.post("/", registrationLimiter, validateStudent, controller.createStudent);
  router.get("/:id", requireAdmin, validateStudentId, controller.getStudent);
  router.put(
    "/:id",
    requireAdmin,
    validateStudentId,
    validateStudent,
    controller.updateStudent,
  );
  router.delete("/:id", requireAdmin, validateStudentId, controller.deleteStudent);

  return router;
}

module.exports = { createStudentRouter };
