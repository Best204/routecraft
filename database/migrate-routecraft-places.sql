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
