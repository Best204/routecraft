UPDATE users
SET role = 'staff'
WHERE role = 'stuff';

ALTER TABLE users
  MODIFY COLUMN role ENUM('member', 'staff', 'admin', 'shop') NOT NULL DEFAULT 'member';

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

INSERT IGNORE INTO destination_carousel_slides
  (seed_key, location, title, description, button_label, image_url, sort_order)
VALUES
  ('doi-inthanon', 'เชียงใหม่ · ภาคเหนือ', 'สัมผัสอากาศเย็นบนดอยอินทนนท์',
   'ชมพระมหาธาตุคู่ท่ามกลางสวนดอกไม้และวิวภูเขา', 'วางแผนเที่ยว',
   '/images/destinations/doi-inthanon.png', 1),
  ('krabi', 'กระบี่ · ภาคใต้', 'ออกไปฟังเสียงคลื่นที่กระบี่',
   'เที่ยวทะเลสีฟ้า หาดทราย และชมวิวภูเขาหินปูน', 'วางแผนเที่ยว',
   '/images/destinations/krabi.png', 2);
