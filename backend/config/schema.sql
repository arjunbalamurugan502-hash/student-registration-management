CREATE DATABASE IF NOT EXISTS student_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE student_management;

CREATE TABLE IF NOT EXISTS students (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  date_of_birth DATE NOT NULL,
  gender VARCHAR(32) NOT NULL,
  email VARCHAR(254) NOT NULL,
  phone_number VARCHAR(32) NOT NULL,
  address VARCHAR(500) NOT NULL,
  department VARCHAR(100) NOT NULL,
  course VARCHAR(120) NOT NULL,
  year_of_study TINYINT UNSIGNED NOT NULL,
  admission_date DATE NOT NULL,
  registration_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_students_email UNIQUE (email),
  CONSTRAINT chk_students_year CHECK (year_of_study BETWEEN 1 AND 8)
);
