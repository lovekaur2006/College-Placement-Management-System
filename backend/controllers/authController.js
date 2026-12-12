import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import query from "../utils/dbQuery.js";

// =====================================================
// REGISTER  (students only - admins are seeded)
// =====================================================

export const register = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        if (String(password).length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters"
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();

        // Only students pre-approved by the placement cell can register
        const authorizedStudent = await query(
            "SELECT * FROM authorized_students WHERE email = ?",
            [normalizedEmail]
        );

        if (authorizedStudent.length === 0) {
            return res.status(403).json({
                success: false,
                message:
                    "This email is not authorized. Contact the placement department."
            });
        }

        const existingUser = await query(
            "SELECT id FROM users WHERE email = ?",
            [normalizedEmail]
        );

        if (existingUser.length > 0) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists"
            });
        }

        // BUG FIX: the original file imported bcrypt as `bycrypt`
        // but called `bcrypt.hash(...)`, so every registration threw
        // a ReferenceError and returned 500.
        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await query(
            `INSERT INTO users (email, password, role)
             VALUES (?, ?, 'STUDENT')`,
            [normalizedEmail, hashedPassword]
        );

        return res.status(201).json({
            success: true,
            message: "Registration successful. Please sign in.",
            user: {
                id: result.insertId,
                email: normalizedEmail,
                role: "STUDENT",
                // handy for pre-filling the profile form
                name: authorizedStudent[0].name,
                roll_no: authorizedStudent[0].roll_no,
                branch: authorizedStudent[0].branch,
                batch: authorizedStudent[0].batch
            }
        });

    } catch (error) {
        console.error("register:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// LOGIN
// =====================================================

export const login = async (req, res) => {
    try {
        const { email, password, role } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();

        const users = await query(
            "SELECT * FROM users WHERE email = ?",
            [normalizedEmail]
        );

        // Same message for "no such user" and "wrong password"
        // so the form can't be used to discover valid emails.
        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const user = users[0];

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // The login form sends the role the user picked.
        // Reject a mismatch instead of silently logging them in
        // to the wrong dashboard.
        if (role && String(role).toUpperCase() !== user.role) {
            return res.status(403).json({
                success: false,
                message: `This account is registered as ${user.role}. Please select ${user.role} and try again.`
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        // The frontend needs studentId (student_profiles.id), not just
        // users.id - notifications and eligibility are keyed on it.
        let profile = null;

        if (user.role === "STUDENT") {
            const rows = await query(
                `SELECT id, full_name, roll_no, branch, batch, course,
                        profile_completed
                 FROM student_profiles
                 WHERE user_id = ?`,
                [user.id]
            );

            profile = rows[0] || null;
        }

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                studentId: profile?.id ?? null,
                name: profile?.full_name ?? null,
                rollNo: profile?.roll_no ?? null,
                branch: profile?.branch ?? null,
                batch: profile?.batch ?? null,
                className: profile?.course ?? null,
                profileCompleted: Boolean(profile?.profile_completed)
            }
        });

    } catch (error) {
        console.error("login:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// GET CURRENT USER  (used on page refresh to restore session)
// =====================================================

export const me = async (req, res) => {
    try {
        const users = await query(
            "SELECT id, email, role, created_at FROM users WHERE id = ?",
            [req.user.id]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const user = users[0];
        let profile = null;

        if (user.role === "STUDENT") {
            const rows = await query(
                `SELECT id, full_name, roll_no, branch, batch, course,
                        profile_completed
                 FROM student_profiles
                 WHERE user_id = ?`,
                [user.id]
            );

            profile = rows[0] || null;
        }

        return res.status(200).json({
            success: true,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                studentId: profile?.id ?? null,
                name: profile?.full_name ?? null,
                rollNo: profile?.roll_no ?? null,
                branch: profile?.branch ?? null,
                batch: profile?.batch ?? null,
                className: profile?.course ?? null,
                profileCompleted: Boolean(profile?.profile_completed)
            }
        });

    } catch (error) {
        console.error("me:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};
