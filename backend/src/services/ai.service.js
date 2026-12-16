import { GoogleGenAI, Type } from "@google/genai"
import { config } from "../config/config.js"
import puppeteer from "puppeteer"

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

async function generatePdfFromHtml(htmlContent) {
    const browser = await puppeteer.launch()
    const page = await browser.newPage()
    await page.setContent(htmlContent, { waitUntil: "networkidle0" })

    const pdfBuffer = await page.pdf({
        format: "A4",
        margin: {
            top: "20mm",
            bottom: "20mm",
            left: "15mm",
            right: "15mm",
        }
    })

    await browser.close()

    return pdfBuffer;
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {
    const resumePdfSchema = {
        type: Type.OBJECT,
        properties: {
            html: {
                type: Type.STRING,
                description: "The HTML content of the resume which can be converted to PDF using puppeteer"
            }
        },
        required: ["html"]
    }

    const prompt = `Generate resume for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}

                        the response should be a JSON object with a single field "html" which contains the HTML content of the resume which can be converted to PDF using any library like puppeteer.
                        The resume should be tailored for the given job description and should highlight the candidate's strengths and relevant experience. The HTML content should be well-formatted and structured, making it easy to read and visually appealing.
                        The content of resume should be not sound like it's generated by AI and should be as close as possible to a real human-written resume.
                        you can highlight the content using some colors or different font styles but the overall design should be simple and professional.
                        The content should be ATS friendly, i.e. it should be easily parsable by ATS systems without losing important information.
                        The resume should not be so lengthy, it should ideally be 1-2 pages long when converted to PDF. Focus on quality rather than quantity and make sure to include all the relevant information that can increase the candidate's chances of getting an interview call for the given job description.
                    `

    const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: resumePdfSchema,
        }
    })

    const jsonContent = JSON.parse(response.text)
    const pdfBuffer = await generatePdfFromHtml(jsonContent.html)

    return pdfBuffer;
}

export { generateInterviewReport, generateResumePdf }
