import express from "express";

import query from "../utils/dbQuery.js";

const router = express.Router();

router.get("/", async (req, res) => {
    try {
        await query("SELECT 1");

        return res.status(200).json({
            success: true,
            message: "Placement Portal API running",
            database: "connected",
            time: new Date().toISOString()
        });
    } catch (error) {
        return res.status(503).json({
            success: false,
            message: "API running but database is unreachable",
            database: "disconnected"
        });
    }
});

export default router;
