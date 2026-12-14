import { GoogleGenAI, Type } from "@google/genai"
import { config } from "../config/config.js"

const ai = new GoogleGenAI({
    apiKey: config.GEMINI_API_KEY
})

const questionSchema = {
    type: Type.OBJECT,
    properties: {
        question: { type: Type.STRING },
        intention: { type: Type.STRING },
        answer: { type: Type.STRING }
    },
    required: ["question", "intention", "answer"]
}

const interviewReportSchema = {
    type: Type.OBJECT,
    properties: {
        matchScore: {
            type: Type.NUMBER,
            description: "Match score from 0 to 100"
        },
        technicalQuestions: {
            type: Type.ARRAY,
            items: questionSchema,
            minItems: "5",
            maxItems: "5"
        },
        behavioralQuestions: {
            type: Type.ARRAY,
            items: questionSchema,
            minItems: "5",
            maxItems: "5"
        },
        skillGaps: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    skill: { type: Type.STRING },
                    severity: {
                        type: Type.STRING,
                        enum: ["low", "medium", "high"]
                    }
                },
                required: ["skill", "severity"]
            }
        },
        preparationPlan: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    day: { type: Type.INTEGER },
                    focus: { type: Type.STRING },
                    tasks: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                        minItems: "3",
                        maxItems: "5"
                    }
                },
                required: ["day", "focus", "tasks"]
            },
            minItems: "7",
            maxItems: "7"
        },
        title: { type: Type.STRING }
    },
    required: [
        "matchScore",
        "technicalQuestions",
        "behavioralQuestions",
        "skillGaps",
        "preparationPlan",
        "title"
    ]
}


async function generateInterviewReport({ resume, selfDescription, jobDescription }) {
    const prompt = `Generate a complete interview report for a candidate with the following details.
                    Generate exactly 5 technical questions and 5 behavioral questions.
                    Create a preparation plan with exactly 7 consecutive days numbered 1 to 7.
                    Give each preparation day 3 to 5 specific, actionable tasks. Do not use
                    empty arrays or repeat questions/tasks. technicalQuestions and
                    behavioralQuestions must contain objects with question, intention, and
                    answer fields. skillGaps must contain objects with skill and severity fields.
                    preparationPlan must contain objects with day, focus, and tasks fields.
                    Tailor all content to the candidate's resume, self-description, and job.
                    Resume: ${resume}
                    Self Description: ${selfDescription}
                    Job Description: ${jobDescription}`

    const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: interviewReportSchema,
        }
    })

    return JSON.parse(response.text)
}

export default generateInterviewReport;
