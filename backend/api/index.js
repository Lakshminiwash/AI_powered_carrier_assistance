import app from "../src/app.js";
import connectToDb from "../src/config/db.js";

export default async function handler(req, res) {
    try {
        if (req.method !== "OPTIONS" && req.url !== "/api/health") {
            await connectToDb();
        }
        return app(req, res);
    } catch (error) {
        console.error("Serverless handler error:", error);
        return res.status(500).json({
            success: false,
            message: "Database connection failed"
        });
    }
}
