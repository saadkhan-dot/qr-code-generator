-- QR Studio Scan Tracking & Campaign Attribution Schema (MySQL 8+ / MariaDB 10.4+)
-- Privacy-first: stores aggregate daily scan counts by broad device category only.
-- No raw IP addresses, GPS coordinates, or full User-Agent strings are stored.

CREATE TABLE IF NOT EXISTS qr_campaigns (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  token_hash CHAR(64) NOT NULL,
  campaign_name VARCHAR(120) NOT NULL,
  source_channel VARCHAR(80) NOT NULL,
  destination_url VARCHAR(2048) NOT NULL,
  secret_hash VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_qr_campaigns_token_hash (token_hash),
  KEY idx_qr_campaigns_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS qr_scan_daily (
  campaign_id BIGINT UNSIGNED NOT NULL,
  scan_date DATE NOT NULL,
  device_category ENUM('mobile', 'desktop', 'tablet', 'unknown') NOT NULL DEFAULT 'unknown',
  scan_count INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (campaign_id, scan_date, device_category),
  CONSTRAINT fk_qr_scan_daily_campaign
    FOREIGN KEY (campaign_id) REFERENCES qr_campaigns (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
