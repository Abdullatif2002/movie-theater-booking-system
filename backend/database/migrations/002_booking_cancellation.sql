BEGIN;

ALTER TABLE bookings
DROP CONSTRAINT IF EXISTS bookings_status_check;

ALTER TABLE bookings
ADD CONSTRAINT bookings_status_check
CHECK (
    status IN (
        'pending_payment',
        'paid',
        'expired',
        'failed',
        'cancelled'
    )
);

COMMIT;