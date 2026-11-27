CREATE DATABASE IF NOT EXISTS dit205_rbac_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE dit205_rbac_db;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  fullname VARCHAR(255) NOT NULL,
  role ENUM('member', 'staff', 'admin', 'shop') NOT NULL DEFAULT 'member',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS news (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  category ENUM('general', 'exam', 'event') NOT NULL DEFAULT 'general',
  image_url VARCHAR(500) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS places (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  place_type VARCHAR(50) NOT NULL DEFAULT 'attraction',
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  description TEXT NOT NULL,
  visit_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 60,
  address VARCHAR(255) NOT NULL DEFAULT '',
  is_builtin TINYINT(1) NOT NULL DEFAULT 0,
  created_by INT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_places_is_builtin (is_builtin)
);

CREATE TABLE IF NOT EXISTS place_reviews (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  place_id VARCHAR(64) NOT NULL,
  user_id INT NOT NULL,
  rating TINYINT UNSIGNED NOT NULL,
  comment VARCHAR(1000) NOT NULL DEFAULT '',
  status ENUM('visible', 'hidden') NOT NULL DEFAULT 'visible',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_place_reviews_user_place (place_id, user_id),
  INDEX idx_place_reviews_place_status_created (place_id, status, created_at),
  INDEX idx_place_reviews_user (user_id)
);

CREATE TABLE IF NOT EXISTS place_search_events (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  query VARCHAR(100) NOT NULL,
  context ENUM('start', 'destination') NOT NULL,
  result_count INT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_place_search_events_created_query (created_at, query),
  INDEX idx_place_search_events_created_result (created_at, result_count)
);

CREATE TABLE IF NOT EXISTS place_plan_selections (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  plan_id CHAR(36) NOT NULL,
  place_id VARCHAR(64) NOT NULL,
  place_name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_place_plan_selection (plan_id, place_id),
  INDEX idx_place_plan_selections_created_place (created_at, place_id)
);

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

CREATE TABLE IF NOT EXISTS destination_carousel_slides (
  id INT AUTO_INCREMENT PRIMARY KEY,
  location VARCHAR(120) NOT NULL DEFAULT '',
  title VARCHAR(180) NOT NULL,
  description VARCHAR(1000) NOT NULL DEFAULT '',
  button_label VARCHAR(60) NOT NULL DEFAULT 'วางแผนเที่ยว',
  image_url VARCHAR(500) NULL,
  image_file_name VARCHAR(64) NULL UNIQUE,
  image_content_type VARCHAR(32) NULL,
  image_file_size INT UNSIGNED NULL,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  seed_key VARCHAR(64) NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_destination_carousel_order (sort_order, id)
);

CREATE TABLE IF NOT EXISTS homepage_gallery_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alt_text VARCHAR(240) NOT NULL,
  image_url VARCHAR(500) NULL,
  image_file_name VARCHAR(64) NULL UNIQUE,
  image_content_type VARCHAR(32) NULL,
  image_file_size INT UNSIGNED NULL,
  sort_order INT UNSIGNED NOT NULL DEFAULT 0,
  seed_key VARCHAR(64) NULL UNIQUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_homepage_gallery_order (sort_order, id)
);

INSERT INTO news (title, content, category, image_url)
SELECT 'Welcome to Semester 2/2026',
       'Classes start on 9 November 2026. Check the faculty timetable for room changes.',
       'general',
       '/images/news/campus-semester.png'
WHERE NOT EXISTS (SELECT 1 FROM news WHERE title = 'Welcome to Semester 2/2026');

INSERT INTO news (title, content, category, image_url)
SELECT 'Midterm Exam Schedule Released',
       'The midterm exam schedule is now available on the faculty notice board.',
       'exam',
       '/images/news/exam-schedule.png'
WHERE NOT EXISTS (SELECT 1 FROM news WHERE title = 'Midterm Exam Schedule Released');

INSERT INTO news (title, content, category, image_url)
SELECT 'Faculty Open House',
       'Join the faculty open house on 20 November 2026 at Building 2, 9:00-16:00.',
       'event',
       '/images/news/faculty-open-house.png'
WHERE NOT EXISTS (SELECT 1 FROM news WHERE title = 'Faculty Open House');

INSERT IGNORE INTO destination_carousel_slides
  (seed_key, location, title, description, button_label, image_url, sort_order)
VALUES
  ('doi-inthanon', 'เชียงใหม่ · ภาคเหนือ', 'สัมผัสอากาศเย็นบนดอยอินทนนท์',
   'ชมพระมหาธาตุคู่ท่ามกลางสวนดอกไม้และวิวภูเขา', 'วางแผนเที่ยว',
   '/images/destinations/doi-inthanon.png', 1),
  ('krabi', 'กระบี่ · ภาคใต้', 'ออกไปฟังเสียงคลื่นที่กระบี่',
   'เที่ยวทะเลสีฟ้า หาดทราย และชมวิวภูเขาหินปูน', 'วางแผนเที่ยว',
   '/images/destinations/krabi.png', 2);
