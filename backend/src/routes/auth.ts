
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
      `SELECT user_id, full_name, email, password_hash, role, is_active, avatar_url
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

    if (!user.is_active) {
      return res.status(403).json({ error: "This account has been deactivated. Please contact CINEMAX administration." });
    }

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
        avatar_url: user.avatar_url || null,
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


// Get the complete customer profile for the signed-in account.
router.get("/profile", authenticateToken, async (_req: Request, res: Response) => {
  const user = res.locals.authUser as AuthUser;
  try {
    const result = await pool.query(
      `SELECT user_id, full_name, email, phone, address, avatar_url, role
       FROM users WHERE user_id = $1 AND is_active = TRUE`,
      [user.userId]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Profile not found." });
    return res.json({ user: result.rows[0] });
  } catch (error) {
    console.error("Profile fetch error:", error);
    return res.status(500).json({ error: "Unable to load profile." });
  }
});

// Update customer profile fields and optional base64 image.
router.patch("/profile", authenticateToken, async (req: Request, res: Response) => {
  const user = res.locals.authUser as AuthUser;
  const { full_name, email, phone, address, avatar_url } = req.body;
  if (full_name !== undefined && (typeof full_name !== "string" || !full_name.trim()))
    return res.status(400).json({ error: "Full name is required." });
  if (email !== undefined && (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())))
    return res.status(400).json({ error: "Enter a valid email address." });
  if (avatar_url !== undefined && avatar_url !== null &&
      (typeof avatar_url !== "string" || avatar_url.length > 4_500_000 ||
       !/^data:image\/(png|jpeg|webp);base64,/.test(avatar_url)))
    return res.status(400).json({ error: "Profile photo must be PNG, JPG or WebP and under 3 MB." });
  try {
    const result = await pool.query(
      `UPDATE users SET
         full_name = COALESCE($1, full_name),
         email = COALESCE(LOWER($2), email),
         phone = COALESCE($3, phone),
         address = COALESCE($4, address),
         avatar_url = COALESCE($5, avatar_url)
       WHERE user_id = $6 AND is_active = TRUE
       RETURNING user_id, full_name, email, phone, address, avatar_url, role`,
      [
        full_name === undefined ? null : full_name.trim(),
        email === undefined ? null : email.trim(),
        phone === undefined ? null : String(phone).trim(),
        address === undefined ? null : String(address).trim(),
        avatar_url === undefined ? null : avatar_url,
        user.userId,
      ]
    );
    if (!result.rows.length) return res.status(404).json({ error: "Profile not found." });
    return res.json({ message: "Profile updated successfully.", user: result.rows[0] });
  } catch (error: any) {
    if (error.code === "23505") return res.status(409).json({ error: "This email is already used by another account." });
    console.error("Profile update error:", error);
    return res.status(500).json({ error: "Unable to update profile." });
  }
});

export default router;
