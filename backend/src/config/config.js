import dotenv from "dotenv"
dotenv.config();

if(!process.env.PORT){
    throw new Error("PORT is not defined in the environment variable");
}
if(!process.env.MONGO_URI){
    throw new Error("MONGO_URI is not defined in the environment variable");
}
if(!process.env.JWT_SECRET){
    throw new Error("JWT_SECRET is not defined in the environment variable");
}
if(!process.env.GEMINI_API_KEY){
    throw new Error("GEMINI API KEY is not defined in the environment variable");
}

const defaultGeminiModels = [
    "gemini-3.5-flash-lite",
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash"
]

export const config = {
    PORT : process.env.PORT,
    NODE_ENV: process.env.NODE_ENV,
    MONGO_URI : process.env.MONGO_URI,
    JWT_SECRET: process.env.JWT_SECRET,
    GEMINI_API_KEY:process.env.GEMINI_API_KEY,
    GEMINI_MODELS: process.env.GEMINI_MODELS
        ? process.env.GEMINI_MODELS.split(",").map(m => m.trim()).filter(Boolean)
        : defaultGeminiModels,
    GROQ_API_KEY: process.env.GROQ_API_KEY || "",
    GROQ_MODEL: process.env.GROQ_MODEL || "llama-3.3-70b-versatile"
}