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
