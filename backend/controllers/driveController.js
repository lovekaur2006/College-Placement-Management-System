import query from "../utils/dbQuery.js";
import { withFileUrls } from "../utils/fileUrl.js";
import { syncDriveEligibility } from "../utils/eligibility.js";

/**
 * Branches arrive differently depending on how the form is submitted:
 *  - JSON body        -> ["CSE","IT"]
 *  - multipart/form-data with repeated fields -> ["CSE","IT"]
 *  - multipart with one field -> "CSE"
 *  - multipart with a JSON string -> '["CSE","IT"]'
 * Normalise all four.
 */
const parseBranches = (raw) => {
    if (!raw) return [];

    if (Array.isArray(raw)) return raw.map((b) => String(b).trim());

    const value = String(raw).trim();

    if (value.startsWith("[")) {
        try {
            const parsed = JSON.parse(value);
            if (Array.isArray(parsed)) {
                return parsed.map((b) => String(b).trim());
            }
        } catch {
            // fall through to comma splitting
        }
    }

    return value
        .split(",")
        .map((b) => b.trim())
        .filter(Boolean);
};

const attachBranches = async (drives) => {
    if (drives.length === 0) return [];

    const ids = drives.map((d) => d.id);
    const placeholders = ids.map(() => "?").join(",");

    const branchRows = await query(
        `SELECT drive_id, branch FROM drive_branches
         WHERE drive_id IN (${placeholders})`,
        ids
    );

    return drives.map((drive) => ({
        ...withFileUrls(drive),
        branches: branchRows
            .filter((row) => row.drive_id === drive.id)
            .map((row) => row.branch)
    }));
};

// =====================================================
// CREATE DRIVE
// POST /api/admin/drives
// =====================================================

export const createDrive = async (req, res) => {
    try {
        const {
            company_name,
            package_lpa,
            job_role,
            google_form_link,
            min_tenth,
            min_twelfth,
            min_cgpa,
            max_backlogs,
            deadline,
            location,
            description,
            status
        } = req.body;

        const branches = parseBranches(req.body.branches);

        if (!company_name || !job_role || !package_lpa || !deadline) {
            return res.status(400).json({
                success: false,
                message:
                    "company_name, job_role, package_lpa and deadline are required"
            });
        }

        if (branches.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Select at least one eligible branch"
            });
        }

        const jd_pdf_path = req.file ? req.file.path : null;

        const driveResult = await query(
            `INSERT INTO placement_drives
             (company_name, package_lpa, job_role, jd_pdf_path,
              google_form_link, min_tenth, min_twelfth, min_cgpa,
              max_backlogs, deadline, created_by, location,
              description, status)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
            [
                company_name,
                package_lpa,
                job_role,
                jd_pdf_path,
                google_form_link || null,
                min_tenth ?? 0,
                min_twelfth ?? 0,
                min_cgpa ?? 0,
                max_backlogs ?? 0,
                deadline,
                req.user.id,
                location || null,
                description || null,
                status || "ACTIVE"
            ]
        );

        const driveId = driveResult.insertId;

        for (const branch of branches) {
            await query(
                "INSERT INTO drive_branches (drive_id, branch) VALUES (?,?)",
                [driveId, branch]
            );
        }

        // Eligibility + notifications now live in one shared helper,
        // so create and update behave identically.
        const result = await syncDriveEligibility(driveId);

        return res.status(201).json({
            success: true,
            message: "Placement drive created successfully",
            driveId,
            eligibleStudents: result.total
        });

    } catch (error) {
        console.error("createDrive:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// LIST DRIVES (admin)
// GET /api/admin/drives
// =====================================================

export const getAllDrives = async (req, res) => {
    try {
        const { status, search } = req.query;

        const conditions = [];
        const values = [];

        if (status) {
            conditions.push("pd.status = ?");
            values.push(String(status).toUpperCase());
        }

        if (search) {
            conditions.push("(pd.company_name LIKE ? OR pd.job_role LIKE ?)");
            values.push(`%${search}%`, `%${search}%`);
        }

        const where = conditions.length
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        const drives = await query(
            `SELECT pd.*,
                    (SELECT COUNT(*) FROM drive_eligibility de
                     WHERE de.drive_id = pd.id) AS eligible_count,
                    (SELECT COUNT(*) FROM applications a
                     WHERE a.drive_id = pd.id)  AS applied_count
             FROM placement_drives pd
             ${where}
             ORDER BY pd.created_at DESC`,
            values
        );

        return res.status(200).json({
            success: true,
            drives: await attachBranches(drives)
        });

    } catch (error) {
        console.error("getAllDrives:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// SINGLE DRIVE
// GET /api/admin/drives/:id
// =====================================================

export const getDriveById = async (req, res) => {
    try {
        const drives = await query(
            "SELECT * FROM placement_drives WHERE id = ?",
            [req.params.id]
        );

        if (drives.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Drive not found"
            });
        }

        const [drive] = await attachBranches(drives);

        return res.status(200).json({ success: true, drive });

    } catch (error) {
        console.error("getDriveById:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// UPDATE DRIVE
// PUT /api/admin/drives/:id
// =====================================================

export const updateDrive = async (req, res) => {
    try {
        const driveId = req.params.id;

        const existing = await query(
            "SELECT * FROM placement_drives WHERE id = ?",
            [driveId]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Drive not found"
            });
        }

        const current = existing[0];

        const merged = {
            company_name: req.body.company_name ?? current.company_name,
            package_lpa: req.body.package_lpa ?? current.package_lpa,
            job_role: req.body.job_role ?? current.job_role,
            google_form_link:
                req.body.google_form_link ?? current.google_form_link,
            min_tenth: req.body.min_tenth ?? current.min_tenth,
            min_twelfth: req.body.min_twelfth ?? current.min_twelfth,
            min_cgpa: req.body.min_cgpa ?? current.min_cgpa,
            max_backlogs: req.body.max_backlogs ?? current.max_backlogs,
            deadline: req.body.deadline ?? current.deadline,
            location: req.body.location ?? current.location,
            description: req.body.description ?? current.description,
            status: req.body.status ?? current.status,
            jd_pdf_path: req.file ? req.file.path : current.jd_pdf_path
        };

        await query(
            `UPDATE placement_drives
             SET company_name = ?, package_lpa = ?, job_role = ?,
                 jd_pdf_path = ?, google_form_link = ?, min_tenth = ?,
                 min_twelfth = ?, min_cgpa = ?, max_backlogs = ?,
                 deadline = ?, location = ?, description = ?, status = ?
             WHERE id = ?`,
            [
                merged.company_name,
                merged.package_lpa,
                merged.job_role,
                merged.jd_pdf_path,
                merged.google_form_link,
                merged.min_tenth,
                merged.min_twelfth,
                merged.min_cgpa,
                merged.max_backlogs,
                merged.deadline,
                merged.location,
                merged.description,
                merged.status,
                driveId
            ]
        );

        if (req.body.branches !== undefined) {
            const branches = parseBranches(req.body.branches);

            await query("DELETE FROM drive_branches WHERE drive_id = ?", [
                driveId
            ]);

            for (const branch of branches) {
                await query(
                    "INSERT INTO drive_branches (drive_id, branch) VALUES (?,?)",
                    [driveId, branch]
                );
            }
        }

        const result = await syncDriveEligibility(driveId);

        return res.status(200).json({
            success: true,
            message: "Drive updated successfully",
            eligibility: result
        });

    } catch (error) {
        console.error("updateDrive:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// CHANGE STATUS
// PATCH /api/admin/drives/:id/status
// =====================================================

export const updateDriveStatus = async (req, res) => {
    try {
        const status = String(req.body.status || "").toUpperCase();

        if (!["ACTIVE", "CLOSED"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "status must be ACTIVE or CLOSED"
            });
        }

        const result = await query(
            "UPDATE placement_drives SET status = ? WHERE id = ?",
            [status, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Drive not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: `Drive marked ${status}`
        });

    } catch (error) {
        console.error("updateDriveStatus:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// DELETE DRIVE
// DELETE /api/admin/drives/:id
// =====================================================

export const deleteDrive = async (req, res) => {
    try {
        // drive_branches, drive_eligibility and applications all
        // cascade on delete, so one statement is enough.
        const result = await query(
            "DELETE FROM placement_drives WHERE id = ?",
            [req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Drive not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Drive deleted successfully"
        });

    } catch (error) {
        console.error("deleteDrive:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// ELIGIBLE STUDENTS FOR A DRIVE
// GET /api/admin/drives/:id/eligible-students
// =====================================================

export const getEligibleStudents = async (req, res) => {
    try {
        const students = await query(
            `SELECT sp.id, sp.full_name, sp.roll_no, sp.branch, sp.batch,
                    sp.course, sp.cgpa, sp.tenth_percentage,
                    sp.twelfth_percentage, sp.active_backlogs,
                    sp.phone_number, sp.resume_path,
                    u.email,
                    de.eligible_at,
                    a.status AS application_status,
                    a.applied_at
             FROM drive_eligibility de
             JOIN student_profiles sp ON sp.id = de.student_id
             JOIN users u             ON u.id  = sp.user_id
             LEFT JOIN applications a ON a.drive_id = de.drive_id
                                     AND a.student_id = de.student_id
             WHERE de.drive_id = ?
             ORDER BY sp.cgpa DESC`,
            [req.params.id]
        );

        return res.status(200).json({
            success: true,
            count: students.length,
            students: students.map(withFileUrls)
        });

    } catch (error) {
        console.error("getEligibleStudents:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// RECALCULATE ELIGIBILITY MANUALLY
// POST /api/admin/drives/:id/recalculate
// =====================================================

export const recalculateEligibility = async (req, res) => {
    try {
        const result = await syncDriveEligibility(req.params.id);

        return res.status(200).json({
            success: true,
            message: "Eligibility recalculated",
            ...result
        });

    } catch (error) {
        console.error("recalculateEligibility:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};
