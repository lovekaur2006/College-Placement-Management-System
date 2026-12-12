import mysql from "mysql2";
import dotenv from "dotenv";

dotenv.config();

const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || "placement_portal",

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,

    // MySQL DECIMAL columns come back as strings by default, which is
    // why package_lpa and cgpa show up as "8.50" in the frontend and
    // break numeric comparisons. Cast them to numbers here.
    decimalNumbers: true,

    dateStrings: false
});

pool.getConnection((err, connection) => {
    if (err) {
        console.error("Database connection failed:", err.code);
        console.error(err.sqlMessage || err.message);
        return;
    }

    console.log("MySQL connected:", process.env.DB_NAME);
    connection.release();
});

export default pool;
