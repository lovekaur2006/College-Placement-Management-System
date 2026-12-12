/**
 * Creates or resets an admin account with a correctly hashed password.
 *
 * Run from the backend folder:
 *     node scripts/createAdmin.js admin@mmumullana.org Admin@123
 *
 * Why this exists: the rows currently in your users table store the
 * password as the literal string '123'. login() runs bcrypt.compare(),
 * which will never match a plaintext value, so those accounts cannot
 * log in at all. This rewrites them properly.
 */

import bcrypt from "bcrypt";
import dotenv from "dotenv";

dotenv.config();

import pool from "../config/db.js";
import query from "../utils/dbQuery.js";

const [, , emailArg, passwordArg] = process.argv;

const email = (emailArg || "admin@mmumullana.org").trim().toLowerCase();
const password = passwordArg || "Admin@123";

const run = async () => {
    const hash = await bcrypt.hash(password, 10);

    const existing = await query("SELECT id FROM users WHERE email = ?", [
        email
    ]);

    if (existing.length > 0) {
        await query(
            "UPDATE users SET password = ?, role = 'ADMIN' WHERE email = ?",
            [hash, email]
        );
        console.log(`Updated existing admin: ${email}`);
    } else {
        await query(
            "INSERT INTO users (email, password, role) VALUES (?, ?, 'ADMIN')",
            [email, hash]
        );
        console.log(`Created admin: ${email}`);
    }

    console.log(`Password: ${password}`);
    pool.end();
};

run().catch((error) => {
    console.error(error);
    pool.end();
    process.exit(1);
});
