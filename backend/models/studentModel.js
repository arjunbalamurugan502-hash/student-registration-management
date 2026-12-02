const studentColumns = `
  id,
  full_name AS name,
  email,
  phone_number AS phone,
  date_of_birth AS dateOfBirth,
  gender,
  department,
  course,
  year_of_study AS yearOfStudy,
  admission_date AS admissionDate,
  address,
  registration_date AS registrationDate,
  registration_date AS createdAt,
  updated_at AS updatedAt
`;

const editableColumns = [
  "full_name",
  "email",
  "phone_number",
  "date_of_birth",
  "gender",
  "department",
  "course",
  "year_of_study",
  "admission_date",
  "address",
];

function studentValues(details) {
  return [
    details.name,
    details.email,
    details.phone,
    details.dateOfBirth,
    details.gender,
    details.department,
    details.course,
    details.yearOfStudy,
    details.admissionDate,
    details.address,
  ];
}

function createStudentModel(pool) {
  return {
    async list() {
      const [students] = await pool.execute(
        `SELECT ${studentColumns} FROM students ORDER BY registration_date DESC, id DESC`,
      );
      return students;
    },

    async search(keyword) {
      const [students] = await pool.execute(
        `SELECT ${studentColumns}
         FROM students
        WHERE CAST(id AS CHAR) LIKE ? OR full_name LIKE ?
         ORDER BY registration_date DESC, id DESC`,
        [`%${keyword}%`, `%${keyword}%`],
      );
      return students;
    },

    async findById(id) {
      const [students] = await pool.execute(
        `SELECT ${studentColumns} FROM students WHERE id = ?`,
        [id],
      );
      return students[0] || null;
    },

    async create(details) {
      const values = studentValues(details);
      const columns = editableColumns.join(", ");
      const placeholders = values.map(() => "?").join(", ");
      const [result] = await pool.execute(
        `INSERT INTO students (${columns}) VALUES (${placeholders})`,
        values,
      );
      return this.findById(result.insertId);
    },

    async update(id, details) {
      const values = studentValues(details);
      const assignments = editableColumns
        .map((column) => `${column} = ?`)
        .join(", ");
      await pool.execute(
        `UPDATE students SET ${assignments}, updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [...values, id],
      );
      return this.findById(id);
    },

    async delete(id) {
      const [result] = await pool.execute(
        "DELETE FROM students WHERE id = ?",
        [id],
      );
      return result.affectedRows > 0;
    },
  };
}

module.exports = { createStudentModel };
