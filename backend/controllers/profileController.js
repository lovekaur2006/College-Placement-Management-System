import query from "../utils/dbQuery.js";
import { withFileUrls, toPublicUrl } from "../utils/fileUrl.js";
import { syncAllDrivesForStudent } from "../utils/eligibility.js";

const REQUIRED_FIELDS = [
    "full_name",
    "roll_no",
    "course",
    "branch",
    "batch",
    "tenth_percentage",
    "twelfth_percentage",
    "cgpa"
];

const validate = (body) => {
    const missing = REQUIRED_FIELDS.filter(
        (field) =>
            body[field] === undefined ||
            body[field] === null ||
            body[field] === ""
    );

    if (missing.length > 0) {
        return `Missing required fields: ${missing.join(", ")}`;
    }

    const percentages = {
        tenth_percentage: body.tenth_percentage,
        twelfth_percentage: body.twelfth_percentage
    };

    for (const [field, value] of Object.entries(percentages)) {
        if (Number(value) < 0 || Number(value) > 100) {
            return `${field} must be between 0 and 100`;
        }
    }

    if (Number(body.cgpa) < 0 || Number(body.cgpa) > 10) {
        return "cgpa must be between 0 and 10";
    }

    return null;
};

// =====================================================
// CREATE PROFILE
// =====================================================

export const createProfile = async (req, res) => {
    try {
        const userId = req.user.id;

        const error = validate(req.body);

        if (error) {
            return res.status(400).json({ success: false, message: error });
        }

        const existingProfile = await query(
            "SELECT id FROM student_profiles WHERE user_id = ?",
            [userId]
        );

        if (existingProfile.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Profile already exists. Use PUT /api/profile to update."
            });
        }

        const rollTaken = await query(
            "SELECT id FROM student_profiles WHERE roll_no = ?",
            [req.body.roll_no]
        );

        if (rollTaken.length > 0) {
            return res.status(409).json({
                success: false,
                message: "This roll number is already registered"
            });
        }

        const result = await query(
            `INSERT INTO student_profiles
             (user_id, full_name, roll_no, course, branch, batch,
              tenth_percentage, twelfth_percentage, cgpa,
              active_backlogs, phone_number, profile_completed)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
            [
                userId,
                req.body.full_name,
                req.body.roll_no,
                req.body.course,
                req.body.branch,
                req.body.batch,
                req.body.tenth_percentage,
                req.body.twelfth_percentage,
                req.body.cgpa,
                req.body.active_backlogs ?? 0,
                req.body.phone_number ?? null,
                true
            ]
        );

        // A brand new profile may qualify for drives that already exist.
        await syncAllDrivesForStudent();

        const profile = await query(
            "SELECT * FROM student_profiles WHERE id = ?",
            [result.insertId]
        );

        return res.status(201).json({
            success: true,
            message: "Profile created successfully",
            profile: withFileUrls(profile[0])
        });

    } catch (error) {
        console.error("createProfile:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// GET PROFILE
// =====================================================

export const getProfile = async (req, res) => {
    try {
        const profile = await query(
            "SELECT * FROM student_profiles WHERE user_id = ?",
            [req.user.id]
        );

        if (profile.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Profile not found",
                profile: null
            });
        }

        return res.status(200).json({
            success: true,
            profile: withFileUrls(profile[0])
        });

    } catch (error) {
        console.error("getProfile:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// UPDATE PROFILE
// =====================================================

export const updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;

        const existing = await query(
            "SELECT * FROM student_profiles WHERE user_id = ?",
            [userId]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Profile not found"
            });
        }

        const current = existing[0];

        // Partial update: anything not sent keeps its current value.
        const merged = {
            full_name: req.body.full_name ?? current.full_name,
            roll_no: req.body.roll_no ?? current.roll_no,
            course: req.body.course ?? current.course,
            branch: req.body.branch ?? current.branch,
            batch: req.body.batch ?? current.batch,
            tenth_percentage:
                req.body.tenth_percentage ?? current.tenth_percentage,
            twelfth_percentage:
                req.body.twelfth_percentage ?? current.twelfth_percentage,
            cgpa: req.body.cgpa ?? current.cgpa,
            active_backlogs:
                req.body.active_backlogs ?? current.active_backlogs,
            phone_number: req.body.phone_number ?? current.phone_number
        };

        const error = validate(merged);

        if (error) {
            return res.status(400).json({ success: false, message: error });
        }

        await query(
            `UPDATE student_profiles
             SET full_name = ?, roll_no = ?, course = ?, branch = ?,
                 batch = ?, tenth_percentage = ?, twelfth_percentage = ?,
                 cgpa = ?, active_backlogs = ?, phone_number = ?,
                 profile_completed = TRUE
             WHERE user_id = ?`,
            [
                merged.full_name,
                merged.roll_no,
                merged.course,
                merged.branch,
                merged.batch,
                merged.tenth_percentage,
                merged.twelfth_percentage,
                merged.cgpa,
                merged.active_backlogs,
                merged.phone_number,
                userId
            ]
        );

        // Marks changed -> eligibility changed.
        await syncAllDrivesForStudent();

        const updated = await query(
            "SELECT * FROM student_profiles WHERE user_id = ?",
            [userId]
        );

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            profile: withFileUrls(updated[0])
        });

    } catch (error) {
        console.error("updateProfile:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};

// =====================================================
// UPLOAD RESUME
// =====================================================

export const uploadResumeFile = async (req, res) => {
    try {
        const userId = req.user.id;

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Resume file is required (field name: resume)"
            });
        }

        const profile = await query(
            "SELECT id FROM student_profiles WHERE user_id = ?",
            [userId]
        );

        if (profile.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Create your profile before uploading a resume"
            });
        }

        await query(
            "UPDATE student_profiles SET resume_path = ? WHERE user_id = ?",
            [req.file.path, userId]
        );

        return res.status(200).json({
            success: true,
            message: "Resume uploaded successfully",
            resumePath: req.file.path,
            resume_url: toPublicUrl(req.file.path)
        });

    } catch (error) {
        console.error("uploadResumeFile:", error);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
};
