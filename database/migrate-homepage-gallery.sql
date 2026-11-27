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

INSERT IGNORE INTO homepage_gallery_images
  (seed_key, alt_text, image_url, sort_order)
VALUES
  ('routecraft-infographic',
   'อินโฟกราฟิกแนะนำสถานที่ท่องเที่ยวยอดนิยมในกรุงเทพฯ พร้อมหมวดหมู่และไอเดียวางแผนเที่ยว',
   '/images/homepage/routecraft-infographic.png',
   1);
