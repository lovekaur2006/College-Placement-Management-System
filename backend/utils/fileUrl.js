/**
 * Multer stores paths like "uploads\\jd\\123.pdf" on Windows.
 * The browser needs "/uploads/jd/123.pdf".
 * Every controller that returns a file path must run it through here.
 */

export const toPublicUrl = (storedPath) => {
    if (!storedPath) return null;

    const normalized = String(storedPath)
        .replace(/\\/g, "/")
        .replace(/^\.?\//, "");

    return normalized.startsWith("uploads/")
        ? `/${normalized}`
        : `/uploads/${normalized}`;
};

/**
 * Adds jd_url / resume_url alongside the raw DB column,
 * so old code that reads jd_pdf_path keeps working.
 */
export const withFileUrls = (row) => {
    if (!row) return row;

    return {
        ...row,
        jd_url: row.jd_pdf_path ? toPublicUrl(row.jd_pdf_path) : null,
        resume_url: row.resume_path ? toPublicUrl(row.resume_path) : null
    };
};

export default toPublicUrl;
