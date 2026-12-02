ALTER TABLE students
  ADD COLUMN year_of_study INTEGER NOT NULL DEFAULT 1;

ALTER TABLE students
  ADD COLUMN admission_date TEXT NOT NULL DEFAULT '1970-01-01';

UPDATE students
SET admission_date = substr(created_at, 1, 10)
WHERE admission_date = '1970-01-01';

CREATE UNIQUE INDEX IF NOT EXISTS uq_students_email
  ON students(email COLLATE NOCASE);
