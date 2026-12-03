
import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db";
import {
  authenticateToken,
  AuthUser,
} from "../middleware/auth";

const router = Router();


// Customer registration
router.post("/register", async (req: Request, res: Response) => {
  const { full_name, email, password } = req.body;

  if (typeof full_name !== "string" || !full_name.trim() ||
      typeof email !== "string" || !email.trim() ||
      typeof password !== "string" || password.length < 8) {
    return res.status(400).json({
      error: "Full name, a valid email address, and a password of at least 8 characters are required.",
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({ error: "Authentication service is not configured." });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role)
       VALUES ($1, LOWER($2), $3, 'customer')
       RETURNING user_id, full_name, email, role`,
      [full_name.trim(), email.trim(), passwordHash]
    );
    const user = result.rows[0];
    const token = jwt.sign(
      { email: user.email, role: user.role }, secret,
      { subject: String(user.user_id), expiresIn: "8h" }
    );
    return res.status(201).json({ message: "Account created successfully.", token, user });
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      return res.status(409).json({ error: "An account with this email already exists. Please sign in." });
    }
    console.error("Customer registration error:", error);
    return res.status(500).json({ error: "Unable to create your account." });
  }
});

// Customer, Staff and Admin Login
router.post("/login", async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return res.status(400).json({
      error: "Email and password are required.",
    });
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    console.error("JWT_SECRET is not configured.");

    return res.status(500).json({
      error: "Authentication service is not configured.",
    });
  }

  try {
    const result = await pool.query(
      `SELECT user_id, full_name, email, password_hash, role
       FROM users
       WHERE LOWER(email) = LOWER($1)
       LIMIT 1`,
      [email.trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        error: "Invalid email or password.",
      });
    }

    const user = result.rows[0];

    // Allow only supported user roles
    if (!["customer", "staff", "admin"].includes(user.role)) {
      return res.status(403).json({
        error: "Access denied. Invalid user role.",
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatches) {
      return res.status(401).json({
        error: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      {
        email: user.email,
        role: user.role,
      },
      secret,
      {
        subject: String(user.user_id),
        expiresIn: "8h",
      }
    );

    return res.status(200).json({
      message: "Login successful.",
      token,
      user: {
        user_id: user.user_id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      error: "Unable to process login.",
    });
  }
});

// Get authenticated user profile
router.get(
  "/me",
  authenticateToken,
  (_req: Request, res: Response) => {
    const user = res.locals.authUser as AuthUser;

    return res.status(200).json({
      user: {
        user_id: user.userId,
        email: user.email,
        role: user.role,
      },
    });
  }
);

export default router;
