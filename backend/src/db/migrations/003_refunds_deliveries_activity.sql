-- Average costs need more than two decimals: a bolt can cost 0.2433.
ALTER TABLE products MODIFY cost DECIMAL(12,4) NOT NULL DEFAULT 0;

-- The cost when it was sold. Empty for sales made before this was recorded.
ALTER TABLE transaction_lines
  ADD COLUMN unit_cost DECIMAL(12,4) NULL,
  ADD COLUMN refunded_qty INT NOT NULL DEFAULT 0;

-- Running totals of everything given back on the sale.
ALTER TABLE transactions
  ADD COLUMN refunded_total DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN refunded_discount DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN refunded_tax DECIMAL(10,2) NOT NULL DEFAULT 0;

-- A sale can be refunded in several goes, each paid out of a different till.
CREATE TABLE refunds (
  id INT AUTO_INCREMENT PRIMARY KEY,
  transaction_id INT NOT NULL,
  cash_session_id INT NULL,
  staff_name VARCHAR(120) NOT NULL,
  refunded_at DATETIME NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  restocked TINYINT(1) NOT NULL DEFAULT 1,
  note VARCHAR(200) NOT NULL DEFAULT '',
  KEY idx_refund_session (cash_session_id),
  CONSTRAINT fk_refund_tx FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Carry over earlier refunds, which were always for the whole sale.
UPDATE transaction_lines l JOIN transactions t ON t.id = l.transaction_id SET l.refunded_qty = l.qty WHERE t.status = 'refunded';
UPDATE transactions SET refunded_total = total, refunded_discount = discount, refunded_tax = tax WHERE status = 'refunded';
INSERT INTO refunds (transaction_id, cash_session_id, staff_name, refunded_at, amount)
  SELECT id, refund_session_id, '', TIMESTAMP(occurred_date, CONCAT(occurred_time, ':00')), total FROM transactions WHERE status = 'refunded';
ALTER TABLE transactions DROP COLUMN refund_session_id;

CREATE TABLE deliveries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  received_at DATETIME NOT NULL,
  supplier VARCHAR(160) NOT NULL DEFAULT '',
  reference VARCHAR(80) NOT NULL DEFAULT '',
  staff_name VARCHAR(120) NOT NULL,
  units INT NOT NULL,
  total_cost DECIMAL(12,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE delivery_lines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  delivery_id INT NOT NULL,
  product_id INT NULL,
  product_name VARCHAR(160) NOT NULL,
  qty INT NOT NULL,
  unit_cost DECIMAL(12,4) NOT NULL,
  CONSTRAINT fk_delivery_line FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE,
  CONSTRAINT fk_delivery_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE inventory_log MODIFY type ENUM('sale','purchase_return','adjustment','delivery') NOT NULL;

-- No foreign key to staff: the record has to outlive the account.
CREATE TABLE activity_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  occurred_at DATETIME NOT NULL,
  staff_id INT NULL,
  staff_name VARCHAR(120) NOT NULL,
  kind VARCHAR(20) NOT NULL,
  summary VARCHAR(500) NOT NULL,
  KEY idx_activity_kind (kind, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
