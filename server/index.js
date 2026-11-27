import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import path from "path";

// Load environment variables
dotenv.config({
    path: path.resolve(process.cwd(), "server/.env")
});

const app = express();
const PORT = process.env.PORT || 5000;

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";

if (!API_KEY) {
    throw new Error("Gemini API key is missing");
}

const ai = new GoogleGenAI({
    apiKey: API_KEY
});

// Security middleware
app.use(helmet());

app.use(cors({
    origin: process.env.CLIENT_ORIGIN
}));

app.use(express.json({ limit: "20kb" }));

// Rate limiter
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false
});

app.use("/api", limiter);

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Backend running"
    });
});

// Gemini API
app.post("/api/chat", async (req, res) => {
    try {
        const { prompt } = req.body;

        if (typeof prompt !== "string" || !prompt.trim()) {
            return res.status(400).json({
                success: false,
                message: "Prompt is required"
            });
        }

        if (prompt.length > 10000) {
            return res.status(400).json({
                success: false,
                message: "Prompt is too long"
            });
        }

        const response = await ai.models.generateContent({
            model: MODEL,
            contents: prompt.trim()
        });

        return res.json({
            success: true,
            text: response.text
        });

    } catch (error) {
        console.error("Gemini API error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to generate response"
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Backend running at http://localhost:${PORT}`);
});