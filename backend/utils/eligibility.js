import query from "./dbQuery.js";

/**
 * Returns every student_profiles row that satisfies a drive's criteria.
 * Used both when a drive is created and when a drive is edited.
 */
export const findEligibleStudents = async (drive, branches) => {

    if (!branches || branches.length === 0) return [];

    const placeholders = branches.map(() => "?").join(",");

    return await query(
        `
        SELECT id, user_id, full_name, roll_no, branch
        FROM student_profiles
        WHERE profile_completed = TRUE
          AND tenth_percentage   >= ?
          AND twelfth_percentage >= ?
          AND cgpa               >= ?
          AND active_backlogs    <= ?
          AND branch IN (${placeholders})
        `,
        [
            drive.min_tenth,
            drive.min_twelfth,
            drive.min_cgpa,
            drive.max_backlogs ?? 0,
            ...branches
        ]
    );
};

/**
 * Recomputes drive_eligibility for one drive, and notifies any student
 * who has become eligible since the last run.
 *
 * This fixes a real gap in the original code: eligibility was only ever
 * calculated at the moment the drive was created, so a student who
 * completed their profile afterwards would never see the drive.
 */
export const syncDriveEligibility = async (driveId) => {

    const driveRows = await query(
        `SELECT * FROM placement_drives WHERE id = ?`,
        [driveId]
    );

    if (driveRows.length === 0) return { added: 0, removed: 0 };

    const drive = driveRows[0];

    const branchRows = await query(
        `SELECT branch FROM drive_branches WHERE drive_id = ?`,
        [driveId]
    );

    const branches = branchRows.map((row) => row.branch);

    const eligible = await findEligibleStudents(drive, branches);
    const eligibleIds = eligible.map((student) => student.id);

    const existingRows = await query(
        `SELECT student_id FROM drive_eligibility WHERE drive_id = ?`,
        [driveId]
    );

    const existingIds = existingRows.map((row) => row.student_id);

    // --- newly eligible -> insert + notify -------------------------
    const newlyEligible = eligible.filter(
        (student) => !existingIds.includes(student.id)
    );

    for (const student of newlyEligible) {

        await query(
            `INSERT IGNORE INTO drive_eligibility (drive_id, student_id)
             VALUES (?, ?)`,
            [driveId, student.id]
        );

        await query(
            `INSERT INTO notifications (student_id, title, message)
             VALUES (?, ?, ?)`,
            [
                student.id,
                `${drive.company_name} Placement Drive`,
                `You are eligible for the ${drive.company_name} drive for the role of ${drive.job_role}. Package: ${drive.package_lpa} LPA. Apply before ${new Date(drive.deadline).toLocaleString("en-IN")}.`
            ]
        );
    }

    // --- no longer eligible (criteria edited) -> remove ------------
    const staleIds = existingIds.filter(
        (id) => !eligibleIds.includes(id)
    );

    if (staleIds.length > 0) {
        const placeholders = staleIds.map(() => "?").join(",");

        await query(
            `DELETE FROM drive_eligibility
             WHERE drive_id = ?
               AND student_id IN (${placeholders})`,
            [driveId, ...staleIds]
        );
    }

    return {
        added: newlyEligible.length,
        removed: staleIds.length,
        total: eligibleIds.length
    };
};

/**
 * Runs syncDriveEligibility for every ACTIVE drive.
 * Called when a student creates or updates their profile.
 */
export const syncAllDrivesForStudent = async () => {

    const drives = await query(
        `SELECT id FROM placement_drives WHERE status = 'ACTIVE'`
    );

    for (const drive of drives) {
        await syncDriveEligibility(drive.id);
    }
};
