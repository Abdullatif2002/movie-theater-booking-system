-- Soft archive for past showtimes.
-- Keeps bookings, payments, seats and ticket-price history linked and intact.
ALTER TABLE showtimes
ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP NULL;

CREATE INDEX IF NOT EXISTS idx_showtimes_active_schedule
ON showtimes(screening_time)
WHERE archived_at IS NULL;
