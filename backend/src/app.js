import cookieParser from "cookie-parser";
import express from "express"
import authRouter from "./routes/auth.routes.js"
import interviewRouter from "./routes/interview.routes.js"
import errorHandler from "./middlewares/globalErrorHandler.js";
import cors from "cors"
import { config } from "./config/config.js";
import connectToDb from "./config/db.js";

const app = express()

const allowedOrigins = config.FRONTEND_URL
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
            return callback(null, true);
        }
        console.warn("CORS blocked:", { origin, allowedOrigins });
        return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json())
app.use(cookieParser())

app.get("/api/health", (req, res) => {
    res.status(200).json({ status: "ok" });
});

app.use(async (req, res, next) => {
    if (req.method === "OPTIONS") return next();
    try {
        await connectToDb();
        next();
    } catch (error) {
        console.error("DB connection error:", error);
        return res.status(500).json({
            success: false,
            message: "Database connection failed",
            error: error.message
        });
    }
});

app.use("/api/auth/",authRouter)
app.use("/api/interview",interviewRouter);

app.use(errorHandler)

export default app;