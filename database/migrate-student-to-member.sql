ALTER TABLE users
  MODIFY COLUMN role ENUM('student', 'member', 'staff', 'admin', 'shop', 'stuff') NOT NULL DEFAULT 'member';

UPDATE users
SET role = 'staff'
WHERE role = 'stuff';

UPDATE users
SET role = 'member'
WHERE role = 'student';

ALTER TABLE users
  MODIFY COLUMN role ENUM('member', 'staff', 'admin', 'shop') NOT NULL DEFAULT 'member';
