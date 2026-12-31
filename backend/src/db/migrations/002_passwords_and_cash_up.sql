ALTER TABLE staff
  ADD COLUMN must_change_password TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN token_version INT NOT NULL DEFAULT 0;

-- Every account so far has a password that was written down in the code.
UPDATE staff SET must_change_password = 1;

-- One row per cashier shift. open_staff_id is filled only while the till is
-- open, so its unique key stops anyone opening two at once. No foreign key to
-- staff: the record has to outlive the account.
CREATE TABLE cash_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  staff_id INT NOT NULL,
  open_staff_id INT NULL UNIQUE,
  staff_name VARCHAR(120) NOT NULL,
  opened_at DATETIME NOT NULL,
  opening_cash DECIMAL(12,2) NOT NULL,
  closed_at DATETIME NULL,
  closed_by VARCHAR(120) NULL,
  cash_sales DECIMAL(12,2) NULL,
  cash_refunds DECIMAL(12,2) NULL,
  counted_cash DECIMAL(12,2) NULL,
  note VARCHAR(300) NOT NULL DEFAULT '',
  KEY idx_cash_staff (staff_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Which till took the sale, and which one paid out the refund.
ALTER TABLE transactions
  ADD COLUMN cash_session_id INT NULL,
  ADD COLUMN refund_session_id INT NULL,
  ADD KEY idx_tx_cash_session (cash_session_id),
  ADD KEY idx_tx_refund_session (refund_session_id);
