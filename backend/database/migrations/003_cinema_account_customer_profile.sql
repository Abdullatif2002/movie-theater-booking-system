-- Archive cinema halls without deleting dependent rooms, showtimes or bookings.
ALTER TABLE cinemas
ADD COLUMN IF NOT EXISTS archived_at TIMESTAMP NULL;

-- Deactivated accounts cannot authenticate; their booking history remains.
ALTER TABLE users
ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE;

-- Customer profile information.
ALTER TABLE users
ADD COLUMN IF NOT EXISTS phone VARCHAR(40),
ADD COLUMN IF NOT EXISTS address TEXT,
ADD COLUMN IF NOT EXISTS avatar_url TEXT;

CREATE INDEX IF NOT EXISTS idx_cinemas_active
ON cinemas(cinema_id)
WHERE archived_at IS NULL;
