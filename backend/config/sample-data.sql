USE student_management;

INSERT INTO students (
  full_name,
  date_of_birth,
  gender,
  email,
  phone_number,
  address,
  department,
  course,
  year_of_study,
  admission_date
) VALUES
  (
    'Jordan Lee',
    '2004-04-15',
    'Prefer not to say',
    'jordan.lee@example.com',
    '+1 555 123 4567',
    '10 Example Street, Springfield',
    'Computer Science',
    'Data Science',
    2,
    '2024-09-01'
  ),
  (
    'Avery Morgan',
    '2003-11-02',
    'Female',
    'avery.morgan@example.com',
    '+1 555 234 5678',
    '22 Sample Avenue, Springfield',
    'Business',
    'Marketing',
    3,
    '2023-09-01'
  ),
  (
    'Sam Patel',
    '2005-07-20',
    'Male',
    'sam.patel@example.com',
    '+1 555 345 6789',
    '5 Campus Road, Springfield',
    'Engineering',
    'Mechanical Engineering',
    1,
    '2025-09-01'
  )
ON DUPLICATE KEY UPDATE email = VALUES(email);
