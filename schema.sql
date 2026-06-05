-- schema.sql  — run once to initialise KhmerBank database
CREATE DATABASE IF NOT EXISTS khmerbank;
USE khmerbank;

CREATE TABLE IF NOT EXISTS accounts (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  number       VARCHAR(20)  NOT NULL UNIQUE,
  owner        VARCHAR(100) NOT NULL,
  type         ENUM('checking','savings') NOT NULL DEFAULT 'checking',
  balance      DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  interest_rate DECIMAL(5,4) DEFAULT 0.0000,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transactions (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  account_id INT NOT NULL,
  type       ENUM('deposit','withdraw','interest') NOT NULL,
  amount     DECIMAL(15,2) NOT NULL,
  note       VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE
);

-- Seed default accounts (mirrors the original demo)
INSERT IGNORE INTO accounts (number, owner, type, balance, interest_rate) VALUES
  ('ACC-001', 'Vanna', 'checking', 1000.00, 0.0000),
  ('ACC-002', 'Vanna', 'savings',   500.00, 0.0300);
