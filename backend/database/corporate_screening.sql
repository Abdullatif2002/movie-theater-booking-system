CREATE TABLE IF NOT EXISTS corporate_screening_requests (
    request_id SERIAL PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(30) NOT NULL,
    preferred_date DATE NOT NULL,
    preferred_time TIME NOT NULL,
    expected_attendees INTEGER NOT NULL,
    preferred_cinema VARCHAR(150),
    message TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    staff_notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT corporate_request_status_check
        CHECK (status IN ('pending', 'contacted', 'approved', 'rejected')),
    CONSTRAINT corporate_request_attendees_check
        CHECK (expected_attendees BETWEEN 1 AND 1000)
);

CREATE INDEX IF NOT EXISTS idx_corporate_requests_status
ON corporate_screening_requests(status);

CREATE INDEX IF NOT EXISTS idx_corporate_requests_created
ON corporate_screening_requests(created_at DESC);