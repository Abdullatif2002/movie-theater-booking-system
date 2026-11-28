
import { Router, Request, Response } from "express";
import { pool } from "../db";
import {
  authenticateToken,
  requireRole,
} from "../middleware/auth";

const router = Router();

// Customer: Submit a corporate screening request
router.post("/", async (req: Request, res: Response) => {
  const {
    full_name,
    email,
    phone,
    preferred_date,
    preferred_time,
    expected_attendees,
    preferred_cinema,
    message,
  } = req.body;

  if (
    typeof full_name !== "string" ||
    !full_name.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    typeof phone !== "string" ||
    !phone.trim() ||
    typeof preferred_date !== "string" ||
    typeof preferred_time !== "string" ||
    !Number.isInteger(expected_attendees) ||
    expected_attendees < 1 ||
    expected_attendees > 1000
  ) {
    return res.status(400).json({
      error: "Please provide all required and valid information.",
    });
  }

  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const validDate = /^\d{4}-\d{2}-\d{2}$/;
  const validTime = /^\d{2}:\d{2}$/;

  if (
    !validEmail.test(email.trim()) ||
    !validDate.test(preferred_date) ||
    !validTime.test(preferred_time)
  ) {
    return res.status(400).json({
      error: "Please provide a valid email, date and time.",
    });
  }

  // Validate date without timezone conversion problems
const year = Number(preferred_date.slice(0, 4));
const month = Number(preferred_date.slice(5, 7));
const day = Number(preferred_date.slice(8, 10));

const parsedDate = new Date(
  Date.UTC(year, month - 1, day)
);

if (
  parsedDate.getUTCFullYear() !== year ||
  parsedDate.getUTCMonth() !== month - 1 ||
  parsedDate.getUTCDate() !== day
) {
  return res.status(400).json({
    error: "Invalid screening date.",
  });
}

const today = new Date();

const todayString = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0"),
].join("-");

if (preferred_date < todayString) {
  return res.status(400).json({
    error: "Screening date cannot be in the past.",
  });
}

  // Validate time
  const hours = Number(preferred_time.slice(0, 2));
  const minutes = Number(preferred_time.slice(3, 5));

  if (hours > 23 || minutes > 59) {
    return res.status(400).json({
      error: "Invalid screening time.",
    });
  }

  try {
    const result = await pool.query(
      `INSERT INTO corporate_screening_requests (
          full_name,
          email,
          phone,
          preferred_date,
          preferred_time,
          expected_attendees,
          preferred_cinema,
          message
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING
          request_id,
          full_name,
          email,
          preferred_date,
          preferred_time,
          expected_attendees,
          status,
          created_at`,
      [
        full_name.trim(),
        email.trim().toLowerCase(),
        phone.trim(),
        preferred_date,
        preferred_time,
        expected_attendees,
        typeof preferred_cinema === "string"
          ? preferred_cinema.trim() || null
          : null,
        typeof message === "string"
          ? message.trim() || null
          : null,
      ]
    );

    return res.status(201).json({
      message: "Corporate screening request submitted successfully.",
      request: result.rows[0],
    });
  } catch (error) {
    console.error("Corporate screening submission error:", error);

    return res.status(500).json({
      error: "Unable to submit your request.",
    });
  }
});

// All management routes below require Staff/Admin authentication
router.use(authenticateToken, requireRole("staff", "admin"));

// GET /api/corporate-screening
// List requests with optional status filter and pagination
router.get("/", async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);

    const limit = Math.min(
      50,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const offset = (page - 1) * limit;

    const status =
      typeof req.query.status === "string"
        ? req.query.status.trim()
        : "";

    const allowedStatuses = [
      "pending",
      "contacted",
      "approved",
      "rejected",
    ];

    if (status && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        error: "Invalid request status.",
      });
    }

    const values: (string | number)[] = [];
    let whereClause = "";

    if (status) {
      values.push(status);
      whereClause = `WHERE status = $${values.length}`;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) AS total
       FROM corporate_screening_requests
       ${whereClause}`,
      values
    );

    const total = Number(countResult.rows[0].total);

    const result = await pool.query(
      `SELECT *
       FROM corporate_screening_requests
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      [...values, limit, offset]
    );

    return res.status(200).json({
      requests: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Corporate screening list error:", error);

    return res.status(500).json({
      error: "Unable to retrieve corporate screening requests.",
    });
  }
});

// PATCH /api/corporate-screening/:requestId
// Staff/Admin: Update request status and notes
router.patch("/:requestId", async (req: Request, res: Response) => {
  const requestId = Number(req.params.requestId);
  const { status, staff_notes } = req.body;

  if (!Number.isInteger(requestId) || requestId <= 0) {
    return res.status(400).json({
      error: "Invalid request ID.",
    });
  }

  const allowedStatuses = [
    "pending",
    "contacted",
    "approved",
    "rejected",
  ];

  if (
    typeof status !== "string" ||
    !allowedStatuses.includes(status)
  ) {
    return res.status(400).json({
      error: "Invalid request status.",
    });
  }

  if (
    staff_notes !== undefined &&
    staff_notes !== null &&
    typeof staff_notes !== "string"
  ) {
    return res.status(400).json({
      error: "Staff notes must be text.",
    });
  }

  try {
    const result = await pool.query(
      `UPDATE corporate_screening_requests
       SET status = $1,
           staff_notes = CASE
             WHEN $2::boolean THEN $3
             ELSE staff_notes
           END,
           updated_at = CURRENT_TIMESTAMP
       WHERE request_id = $4
       RETURNING *`,
      [
        status,
        staff_notes !== undefined,
        typeof staff_notes === "string"
          ? staff_notes.trim() || null
          : null,
        requestId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "Corporate screening request not found.",
      });
    }

    return res.status(200).json({
      message: "Request updated successfully.",
      request: result.rows[0],
    });
  } catch (error) {
    console.error("Corporate screening update error:", error);

    return res.status(500).json({
      error: "Unable to update request.",
    });
  }
});

export default router;
