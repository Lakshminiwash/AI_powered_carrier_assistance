import { GoogleGenAI, Type } from "@google/genai"
import { config } from "../config/config.js"

const ai = new GoogleGenAI({
    apiKey: config.GEMINI_API_KEY
})

const MAX_RETRIES_PER_MODEL = 3
const BASE_RETRY_DELAY_MS = 1000

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

function getErrorStatus(error) {
    if (error?.status) return Number(error.status)
    if (error?.code) return Number(error.code)
    if (typeof error?.message === "string") {
        try {
            const parsed = JSON.parse(error.message)
            return Number(parsed?.error?.code || parsed?.code) || null
        } catch {
            if (error.message.includes("503") || error.message.includes("UNAVAILABLE")) return 503
            if (error.message.includes("429") || error.message.includes("RESOURCE_EXHAUSTED")) return 429
            if (error.message.includes("404") || error.message.includes("NOT_FOUND")) return 404
        }
    }
    return null
}

function isRetryableError(error) {
    const status = getErrorStatus(error)
    return status === 503 || status === 429
}

function isModelNotFoundError(error) {
    return getErrorStatus(error) === 404
}

async function generateContentWithRetry({ contents, generationConfig }) {
    const models = config.GEMINI_MODELS
    let lastError = null

    for (let m = 0; m < models.length; m++) {
        const model = models[m]

        for (let attempt = 1; attempt <= MAX_RETRIES_PER_MODEL; attempt++) {
            try {
                return await ai.models.generateContent({
                    model,
                    contents,
                    config: generationConfig
                })
            } catch (error) {
                lastError = error
                const status = getErrorStatus(error)

                if (isModelNotFoundError(error)) {
                    console.warn(`[Gemini] Model "${model}" not found (${status}). Switching to next fallback model...`)
                    break
                }

                if (!isRetryableError(error)) {
                    throw error
                }

                const isLastAttemptForModel = attempt === MAX_RETRIES_PER_MODEL
                if (!isLastAttemptForModel) {
                    const delay = BASE_RETRY_DELAY_MS * Math.pow(2, attempt - 1)
                    console.warn(`[Gemini] Model "${model}" failed (${status}). Retry ${attempt}/${MAX_RETRIES_PER_MODEL - 1} in ${delay}ms...`)
                    await sleep(delay)
                } else if (m < models.length - 1) {
                    console.warn(`[Gemini] Model "${model}" exhausted retries (${status}). Switching to next fallback model...`)
                }
            }
        }
    }

    throw lastError
}

async function generateWithGroq({ prompt, systemPrompt }) {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${config.GROQ_API_KEY}`
        },
        body: JSON.stringify({
            model: config.GROQ_MODEL,
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: prompt }
            ],
            response_format: { type: "json_object" },
            temperature: 0.4
        })
    })

    if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Groq API failed (${response.status}): ${errorText}`)
    }

    const data = await response.json()
    const content = data?.choices?.[0]?.message?.content
    if (!content) {
        throw new Error("Groq API returned an empty response")
    }

    return JSON.parse(content)
}

async function generateJsonWithFallback({ prompt, geminiSchema, groqSystemPrompt }) {
    try {
        const response = await generateContentWithRetry({
            contents: prompt,
            generationConfig: {
                responseMimeType: "application/json",
                responseSchema: geminiSchema,
            }
        })
        return JSON.parse(response.text)
    } catch (geminiError) {
        const status = getErrorStatus(geminiError)
        const shouldFallbackToGroq = (isRetryableError(geminiError) || isModelNotFoundError(geminiError))

        if (shouldFallbackToGroq && config.GROQ_API_KEY) {
            console.warn(`[AI] Gemini unavailable (${status}). Falling back to Groq model "${config.GROQ_MODEL}"...`)
            return await generateWithGroq({ prompt, systemPrompt: groqSystemPrompt })
        }

        if (status === 503 || status === 429) {
            const friendlyError = new Error("AI servers are currently busy. Please try again in a few moments.")
            friendlyError.statusCode = 503
            throw friendlyError
        }

        throw geminiError
    }
}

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
        title: {
            type: Type.STRING,
            description: "Concise job role or position title inferred from the job description (e.g. 'Senior Frontend Engineer')"
        }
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
                    Set title to the concise job role/position title from the job description (e.g. "Senior Frontend Engineer", "Backend Developer").
                    Tailor all content to the candidate's resume, self-description, and job.
                    Resume: ${resume}
                    Self Description: ${selfDescription}
                    Job Description: ${jobDescription}`

    const groqSystemPrompt = `You are a JSON API. Return ONLY a valid JSON object matching this exact structure (no markdown, no extra text):
{
  "title": "string (concise job role/position title)",
  "matchScore": number (0 to 100),
  "technicalQuestions": [{ "question": "string", "intention": "string", "answer": "string" }] (exactly 5 items),
  "behavioralQuestions": [{ "question": "string", "intention": "string", "answer": "string" }] (exactly 5 items),
  "skillGaps": [{ "skill": "string", "severity": "low" | "medium" | "high" }],
  "preparationPlan": [{ "day": number (1 to 7), "focus": "string", "tasks": ["string"] (3 to 5 items) }] (exactly 7 consecutive days)
}`

    return await generateJsonWithFallback({
        prompt,
        geminiSchema: interviewReportSchema,
        groqSystemPrompt
    })
}

async function launchBrowser() {
    const isServerless = Boolean(process.env.VERCEL || config.NODE_ENV === "production")

    if (isServerless) {
        const [{ default: chromium }, { default: puppeteerCore }] = await Promise.all([
            import("@sparticuz/chromium"),
            import("puppeteer-core")
        ])

        return puppeteerCore.launch({
            args: chromium.args,
            defaultViewport: chromium.defaultViewport,
            executablePath: await chromium.executablePath(),
            headless: chromium.headless
        })
    }

    const { default: puppeteer } = await import("puppeteer")
    return puppeteer.launch()
}

async function generatePdfFromHtml(htmlContent) {
    let browser
    try {
        browser = await launchBrowser()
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

        return pdfBuffer
    } finally {
        if (browser) {
            await browser.close()
        }
    }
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

    const groqSystemPrompt = `You are a JSON API. Return ONLY a valid JSON object with a single key "html" whose value is a complete, well-formatted, ATS-friendly HTML resume string (no markdown, no extra text):
{
  "html": "<!DOCTYPE html>..."
}`

    const jsonContent = await generateJsonWithFallback({
        prompt,
        geminiSchema: resumePdfSchema,
        groqSystemPrompt
    })
    const pdfBuffer = await generatePdfFromHtml(jsonContent.html)

    return pdfBuffer;
}

export { generateInterviewReport, generateResumePdf }
