UPDATE users
SET role = 'staff'
WHERE role = 'stuff';

ALTER TABLE users
  MODIFY COLUMN role ENUM('member', 'staff', 'admin', 'shop') NOT NULL DEFAULT 'member';

CREATE TABLE IF NOT EXISTS shops (
  id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  address VARCHAR(255) NOT NULL DEFAULT '',
  phone VARCHAR(50) NOT NULL DEFAULT '',
  opening_hours VARCHAR(255) NOT NULL DEFAULT '',
  website VARCHAR(500) NOT NULL DEFAULT '',
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_shops_owner (owner_id)
);

CREATE TABLE IF NOT EXISTS shop_applications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  owner_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  address VARCHAR(255) NOT NULL DEFAULT '',
  phone VARCHAR(50) NOT NULL DEFAULT '',
  opening_hours VARCHAR(255) NOT NULL DEFAULT '',
  website VARCHAR(500) NOT NULL DEFAULT '',
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  status ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  rejection_reason VARCHAR(1000) NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TIMESTAMP NULL,
  reviewed_by INT NULL,
  INDEX idx_shop_applications_status_submitted (status, submitted_at),
  INDEX idx_shop_applications_owner_submitted (owner_id, submitted_at)
);

CREATE TABLE IF NOT EXISTS shop_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  shop_id INT NOT NULL,
  file_name VARCHAR(64) NOT NULL UNIQUE,
  content_type VARCHAR(32) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL,
  UNIQUE KEY uq_shop_images_order (shop_id, sort_order)
);

CREATE TABLE IF NOT EXISTS shop_application_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  application_id INT NOT NULL,
  file_name VARCHAR(64) NOT NULL UNIQUE,
  content_type VARCHAR(32) NOT NULL,
  file_size INT UNSIGNED NOT NULL,
  sort_order TINYINT UNSIGNED NOT NULL,
  UNIQUE KEY uq_shop_application_images_order (application_id, sort_order)
);
