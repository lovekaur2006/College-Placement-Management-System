import fs from "fs";
import csv from "csv-parser";

import query from "../utils/dbQuery.js";
import { withFileUrls } from "../utils/fileUrl.js";

// =====================================================
// UPLOAD AUTHORIZED STUDENTS CSV
// POST /api/admin/upload-students   (field name: file)
//
// Expected header row:
//   roll_no,name,email,branch,batch
// =====================================================

export const uploadStudentCSV = async (req, res) => {

    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: "CSV file is required (field name: file)"
        });
    }

    const rows = [];

    // The original version called res.json() inside the stream's
    // "end" handler but had its try/catch outside the stream, so a
    // DB error inside the loop became an unhandled rejection and the
    // request hung forever. Wrapping the stream in a Promise fixes it.
    try {
        await new Promise((resolve, reject) => {
            fs.createReadStream(req.file.path)
                .pipe(
                    csv({
                        mapHeaders: ({ header }) =>
                            header.trim().toLowerCase().replace(/\s+/g, "_")
                    })
                )
                .on("data", (row) => rows.push(row))
                .on("end", resolve)
                .on("error", reject);
        });

        let inserted = 0;
        let skipped = 0;
        const errors = [];

        for (const [index, row] of rows.entries()) {
            const lineNumber = index + 2; // +1 header, +1 for 1-based

            const rollNo = (row.roll_no || row.rollno || "").trim();
            const name = (row.name || row.full_name || "").trim();
            const email = (row.email || "").trim().toLowerCase();
            const branch = (row.branch || "").trim().toUpperCase();
            const batch = (row.batch || "").trim();

            if (!rollNo || !name || !email || !branch || !batch) {
                errors.push(`Row ${lineNumber}: missing required field`);
                skipped++;
                continue;
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                errors.push(`Row ${lineNumber}: invalid email "${email}"`);
                skipped++;
                continue;
            }

            const existing = await query(
                `SELECT id FROM authorized_students
                 WHERE email = ? OR roll_no = ?`,
                [email, rollNo]
            );

            if (existing.length > 0) {
                skipped++;
                continue;
            }

            await query(
                `INSERT INTO authorized_students
                 (roll_no, name, email, branch, batch)
                 VALUES (?,?,?,?,?)`,
                [rollNo, name, email, branch, batch]
            );

            inserted++;
        }

        // Don't leave uploaded CSVs on disk.
        fs.unlink(req.file.path, () => {});

        return res.status(200).json({
            success: true,
            message: "CSV processed successfully",
            totalRecords: rows.length,
            insertedRecords: inserted,
            skippedRecords: skipped,
            errors: errors.slice(0, 20)
        });

    } catch (error) {
        console.error("uploadStudentCSV:", error);

        fs.unlink(req.file.path, () => {});

        return res.status(500).json({
            success: false,
            message: "Failed to process CSV file"
        });
    }
};

// =====================================================
// AUTHORIZED STUDENTS LIST
// GET /api/admin/authorized-students
// =====================================================

export const getAuthorizedStudents = async (req, res) => {
    try {
        const { branch, batch, search } = req.query;

        const conditions = [];
        const values = [];

        if (branch) {
            conditions.push("a.branch = ?");
            values.push(branch);
        }

        if (batch) {
            conditions.push("a.batch = ?");
            values.push(batch);
        }

        if (search) {
            conditions.push(
                "(a.name LIKE ? OR a.email LIKE ? OR a.roll_no LIKE ?)"
            );
            values.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        const where = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const students = await query(
            `SELECT a.*,
                    (u.id IS NOT NULL)  AS has_registered,
                    (sp.id IS NOT NULL) AS has_profile
             FROM authorized_students a
             LEFT JOIN users u            ON u.email = a.email
             LEFT JOIN student_profiles sp ON sp.user_id = u.id
             ${where}
             ORDER BY a.uploaded_at DESC`,
            values
        );

        return res.status(200).json({
            success: true,
            count: students.length,
            students: students.map((s) => ({
                ...s,
                has_registered: Boolean(s.has_registered),
                has_profile: Boolean(s.has_profile)
            }))
        });

    } catch (error) {
        console.error("getAuthorizedStudents:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// ADD ONE AUTHORIZED STUDENT
// POST /api/admin/authorized-students
// =====================================================

export const addAuthorizedStudent = async (req, res) => {
    try {
        const { roll_no, name, email, branch, batch } = req.body;

        if (!roll_no || !name || !email || !branch || !batch) {
            return res.status(400).json({
                success: false,
                message: "roll_no, name, email, branch and batch are required"
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();

        const existing = await query(
            `SELECT id FROM authorized_students
             WHERE email = ? OR roll_no = ?`,
            [normalizedEmail, roll_no]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: "This roll number or email is already authorized"
            });
        }

        const result = await query(
            `INSERT INTO authorized_students
             (roll_no, name, email, branch, batch)
             VALUES (?,?,?,?,?)`,
            [roll_no, name, normalizedEmail, branch, batch]
        );

        return res.status(201).json({
            success: true,
            message: "Student authorized",
            id: result.insertId
        });

    } catch (error) {
        console.error("addAuthorizedStudent:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// DELETE AUTHORIZED STUDENT
// DELETE /api/admin/authorized-students/:id
// =====================================================

export const deleteAuthorizedStudent = async (req, res) => {
    try {
        const result = await query(
            "DELETE FROM authorized_students WHERE id = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Authorization removed"
        });

    } catch (error) {
        console.error("deleteAuthorizedStudent:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// REGISTERED STUDENT PROFILES
// GET /api/admin/students
// =====================================================

export const getStudentProfiles = async (req, res) => {
    try {
        const { branch, batch, search, minCgpa } = req.query;

        const conditions = [];
        const values = [];

        if (branch) {
            conditions.push("sp.branch = ?");
            values.push(branch);
        }

        if (batch) {
            conditions.push("sp.batch = ?");
            values.push(batch);
        }

        if (minCgpa) {
            conditions.push("sp.cgpa >= ?");
            values.push(minCgpa);
        }

        if (search) {
            conditions.push(
                "(sp.full_name LIKE ? OR sp.roll_no LIKE ? OR u.email LIKE ?)"
            );
            values.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        const where = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const students = await query(
            `SELECT sp.*, u.email, u.created_at AS registered_at,
                    (SELECT COUNT(*) FROM applications a
                     WHERE a.student_id = sp.id)        AS application_count,
                    (SELECT COUNT(*) FROM drive_eligibility de
                     WHERE de.student_id = sp.id)       AS eligible_count
             FROM student_profiles sp
             JOIN users u ON u.id = sp.user_id
             ${where}
             ORDER BY sp.full_name ASC`,
            values
        );

        return res.status(200).json({
            success: true,
            count: students.length,
            students: students.map(withFileUrls)
        });

    } catch (error) {
        console.error("getStudentProfiles:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// SINGLE STUDENT (admin view)
// GET /api/admin/students/:id
// =====================================================

export const getStudentProfileById = async (req, res) => {
    try {
        const students = await query(
            `SELECT sp.*, u.email
             FROM student_profiles sp
             JOIN users u ON u.id = sp.user_id
             WHERE sp.id = ?`,
            [req.params.id]
        );

        if (students.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Student not found"
            });
        }

        const applications = await query(
            `SELECT a.id, a.status, a.applied_at,
                    pd.company_name, pd.job_role, pd.package_lpa
             FROM applications a
             JOIN placement_drives pd ON pd.id = a.drive_id
             WHERE a.student_id = ?
             ORDER BY a.applied_at DESC`,
            [req.params.id]
        );

        return res.status(200).json({
            success: true,
            student: withFileUrls(students[0]),
            applications
        });

    } catch (error) {
        console.error("getStudentProfileById:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// DASHBOARD STATISTICS
// GET /api/admin/stats
// =====================================================

export const getAdminStats = async (req, res) => {
    try {
        const [stats] = await query(
            `SELECT
                (SELECT COUNT(*) FROM authorized_students)      AS authorized_students,
                (SELECT COUNT(*) FROM users WHERE role='STUDENT') AS registered_students,
                (SELECT COUNT(*) FROM student_profiles
                 WHERE profile_completed = TRUE)                AS completed_profiles,
                (SELECT COUNT(*) FROM placement_drives)         AS total_drives,
                (SELECT COUNT(*) FROM placement_drives
                 WHERE status='ACTIVE')                         AS active_drives,
                (SELECT COUNT(*) FROM applications)             AS total_applications,
                (SELECT COUNT(*) FROM applications
                 WHERE status='SELECTED')                       AS placed_students`
        );

        const byBranch = await query(
            `SELECT branch,
                    COUNT(*) AS students,
                    ROUND(AVG(cgpa), 2) AS avg_cgpa
             FROM student_profiles
             GROUP BY branch
             ORDER BY students DESC`
        );

        const topDrives = await query(
            `SELECT pd.id, pd.company_name, pd.job_role, pd.package_lpa,
                    pd.deadline, pd.status,
                    COUNT(a.id) AS applications
             FROM placement_drives pd
             LEFT JOIN applications a ON a.drive_id = pd.id
             GROUP BY pd.id
             ORDER BY applications DESC, pd.created_at DESC
             LIMIT 5`
        );

        return res.status(200).json({
            success: true,
            stats,
            byBranch,
            topDrives
        });

    } catch (error) {
        console.error("getAdminStats:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// ALL APPLICATIONS (admin)
// GET /api/admin/applications?driveId=&status=
// =====================================================

export const getAllApplications = async (req, res) => {
    try {
        const { driveId, status } = req.query;

        const conditions = [];
        const values = [];

        if (driveId) {
            conditions.push("a.drive_id = ?");
            values.push(driveId);
        }

        if (status) {
            conditions.push("a.status = ?");
            values.push(String(status).toUpperCase());
        }

        const where = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const applications = await query(
            `SELECT a.id, a.status, a.applied_at,
                    sp.id AS student_id, sp.full_name, sp.roll_no,
                    sp.branch, sp.cgpa, sp.resume_path,
                    u.email,
                    pd.id AS drive_id, pd.company_name, pd.job_role,
                    pd.package_lpa, pd.location
             FROM applications a
             JOIN student_profiles sp ON sp.id = a.student_id
             JOIN users u             ON u.id  = sp.user_id
             JOIN placement_drives pd ON pd.id = a.drive_id
             ${where}
             ORDER BY a.applied_at DESC`,
            values
        );

        return res.status(200).json({
            success: true,
            count: applications.length,
            applications: applications.map(withFileUrls)
        });

    } catch (error) {
        console.error("getAllApplications:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// UPDATE APPLICATION STATUS
// PATCH /api/admin/applications/:id/status
// =====================================================

const STATUS_MESSAGES = {
    SHORTLISTED: (c) => `You have been shortlisted by ${c}.`,
    INTERVIEW: (c) => `${c} has moved your application to the interview round.`,
    SELECTED: (c) => `Congratulations! You have been selected by ${c}.`,
    REJECTED: (c) =>
        `Your application to ${c} was not taken forward this time.`,
    APPLIED: (c) => `Your application to ${c} has been reset to applied.`
};

export const updateApplicationStatus = async (req, res) => {
    try {
        const status = String(req.body.status || "").toUpperCase();

        const allowed = Object.keys(STATUS_MESSAGES);

        if (!allowed.includes(status)) {
            return res.status(400).json({
                success: false,
                message: `status must be one of: ${allowed.join(", ")}`
            });
        }

        const rows = await query(
            `SELECT a.student_id, pd.company_name
             FROM applications a
             JOIN placement_drives pd ON pd.id = a.drive_id
             WHERE a.id = ?`,
            [req.params.id]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Application not found"
            });
        }

        await query("UPDATE applications SET status = ? WHERE id = ?", [
            status,
            req.params.id
        ]);

        await query(
            `INSERT INTO notifications (student_id, title, message)
             VALUES (?, ?, ?)`,
            [
                rows[0].student_id,
                "Application Update",
                STATUS_MESSAGES[status](rows[0].company_name)
            ]
        );

        return res.status(200).json({
            success: true,
            message: `Application marked ${status}`
        });

    } catch (error) {
        console.error("updateApplicationStatus:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// BROADCAST A NOTIFICATION
// POST /api/admin/notifications
// body: { title, message, branch?, batch?, driveId? }
// =====================================================

export const broadcastNotification = async (req, res) => {
    try {
        const { title, message, branch, batch, driveId } = req.body;

        if (!title || !message) {
            return res.status(400).json({
                success: false,
                message: "title and message are required"
            });
        }

        let recipients;

        if (driveId) {
            // Only students eligible for one specific drive.
            recipients = await query(
                `SELECT student_id AS id FROM drive_eligibility
                 WHERE drive_id = ?`,
                [driveId]
            );
        } else {
            const conditions = [];
            const values = [];

            if (branch) {
                conditions.push("branch = ?");
                values.push(branch);
            }

            if (batch) {
                conditions.push("batch = ?");
                values.push(batch);
            }

            const where = conditions.length
                ? `WHERE ${conditions.join(" AND ")}`
                : "";

            recipients = await query(
                `SELECT id FROM student_profiles ${where}`,
                values
            );
        }

        for (const recipient of recipients) {
            await query(
                `INSERT INTO notifications (student_id, title, message)
                 VALUES (?,?,?)`,
                [recipient.id, title, message]
            );
        }

        return res.status(201).json({
            success: true,
            message: "Notification sent",
            recipients: recipients.length
        });

    } catch (error) {
        console.error("broadcastNotification:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};
