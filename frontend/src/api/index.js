/**
 * Every backend call in one file.
 *
 * If an endpoint is not listed here, the frontend should not be calling
 * it. The old PlacementContext called /api/placement-drives,
 * /api/applications and /api/interviews - none of those ever existed on
 * the server, which is why drives and applications always came back
 * empty.
 */

import { get, post, put, patch, del, request } from "./client";

// =====================================================
// AUTH
// =====================================================

export const authApi = {
    login: (email, password, role) =>
        post("/api/auth/login", { email, password, role }, { auth: false }),

    register: (email, password) =>
        post("/api/auth/register", { email, password }, { auth: false }),

    me: () => get("/api/auth/me")
};

// =====================================================
// STUDENT PROFILE
// =====================================================

export const profileApi = {
    get: () => get("/api/profile"),

    create: (profile) => post("/api/profile", profile),

    update: (profile) => put("/api/profile", profile),

    uploadResume: (file) => {
        const form = new FormData();
        form.append("resume", file);

        return request("/api/profile/upload-resume", {
            method: "POST",
            body: form
        });
    }
};

// =====================================================
// STUDENT
// =====================================================

export const studentApi = {
    dashboard: () => get("/api/student/dashboard"),

    /** all=true returns every drive with an is_eligible flag. */
    drives: (all = false) => get("/api/student/drives", { all }),

    drive: (id) => get(`/api/student/drives/${id}`),

    apply: (driveId) => post(`/api/student/drives/${driveId}/apply`),

    applications: () => get("/api/student/applications"),

    withdraw: (applicationId) =>
        del(`/api/student/applications/${applicationId}`)
};

// =====================================================
// NOTIFICATIONS
// =====================================================

export const notificationApi = {
    list: () => get("/api/notifications"),

    unreadCount: () => get("/api/notifications/unread-count"),

    markRead: (id) => patch(`/api/notifications/${id}/read`),

    markAllRead: () => patch("/api/notifications/read-all"),

    remove: (id) => del(`/api/notifications/${id}`)
};

// =====================================================
// ADMIN - DRIVES
// =====================================================

const driveFormData = (drive, jdFile) => {
    const form = new FormData();

    Object.entries(drive).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") return;

        // branches is an array - append one entry per branch so the
        // backend receives a real array.
        if (key === "branches" && Array.isArray(value)) {
            value.forEach((branch) => form.append("branches", branch));
            return;
        }

        form.append(key, value);
    });

    if (jdFile) form.append("jd", jdFile);

    return form;
};

export const adminDriveApi = {
    list: (filters) => get("/api/admin/drives", filters),

    get: (id) => get(`/api/admin/drives/${id}`),

    create: (drive, jdFile) =>
        request("/api/admin/drives", {
            method: "POST",
            body: driveFormData(drive, jdFile)
        }),

    update: (id, drive, jdFile) =>
        request(`/api/admin/drives/${id}`, {
            method: "PUT",
            body: driveFormData(drive, jdFile)
        }),

    setStatus: (id, status) =>
        patch(`/api/admin/drives/${id}/status`, { status }),

    remove: (id) => del(`/api/admin/drives/${id}`),

    eligibleStudents: (id) => get(`/api/admin/drives/${id}/eligible-students`),

    recalculate: (id) => post(`/api/admin/drives/${id}/recalculate`)
};

// =====================================================
// ADMIN - STUDENTS, STATS, APPLICATIONS
// =====================================================

export const adminApi = {
    uploadStudentCSV: (file) => {
        const form = new FormData();
        form.append("file", file);

        return request("/api/admin/upload-students", {
            method: "POST",
            body: form
        });
    },

    authorizedStudents: (filters) =>
        get("/api/admin/authorized-students", filters),

    addAuthorizedStudent: (student) =>
        post("/api/admin/authorized-students", student),

    removeAuthorizedStudent: (id) =>
        del(`/api/admin/authorized-students/${id}`),

    students: (filters) => get("/api/admin/students", filters),

    student: (id) => get(`/api/admin/students/${id}`),

    stats: () => get("/api/admin/stats"),

    applications: (filters) => get("/api/admin/applications", filters),

    setApplicationStatus: (id, status) =>
        patch(`/api/admin/applications/${id}/status`, { status }),

    broadcast: (payload) => post("/api/admin/notifications", payload)
};

// =====================================================
// HEALTH
// =====================================================

export const healthApi = {
    check: () => get("/api/health", null, { auth: false })
};

export { fileUrl, ApiError } from "./client";
