START TRANSACTION;

ALTER TABLE payments
  MODIFY currency CHAR(3) NOT NULL DEFAULT 'RM';

UPDATE payments
SET currency = 'RM'
WHERE currency IN ('USD', 'MYR', 'myr', 'Rm', 'rm');

COMMIT;