import cookieParser from "cookie-parser";
import express from "express"
import authRouter from "./routes/auth.routes.js"
import interviewRouter from "./routes/interview.routes.js"
import errorHandler from "./middlewares/globalErrorHandler.js";
import cors from "cors"

const app = express()

app.use(cors({
    origin: "http://localhost:5173", // Aapke React frontend ka URL (Vite ka default port 5173 hota hai, apne hisab se change kar lena)
    credentials: true,              // Cookies/Authorization headers allow karne ke liye
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json())
app.use(cookieParser())

app.use("/api/auth/",authRouter)
app.use("/api/interview",interviewRouter);

app.use(errorHandler)

export default app;