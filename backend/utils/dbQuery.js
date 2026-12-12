import pool from "../config/db.js";

/**
 * Promise wrapper around the mysql2 callback pool.
 * Unchanged in behaviour from your original file, but it now logs the
 * failing SQL, which turns "Internal Server Error" into something you
 * can actually debug.
 */
const query = (sql, values = []) => {
    return new Promise((resolve, reject) => {
        pool.query(sql, values, (err, results) => {
            if (err) {
                console.error("SQL error:", err.code, err.sqlMessage);
                console.error("Query:", sql.replace(/\s+/g, " ").trim());
                reject(err);
            } else {
                resolve(results);
            }
        });
    });
};

export default query;
