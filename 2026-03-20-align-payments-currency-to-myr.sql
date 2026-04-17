START TRANSACTION;

ALTER TABLE payments
  MODIFY currency CHAR(3) NOT NULL DEFAULT 'MYR';

UPDATE payments
SET currency = 'MYR'
WHERE currency = 'USD';

COMMIT;