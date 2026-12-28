import { generateInterviewReport, generateResumePdf } from "../services/ai.service.js";
import interviewReportModel from "../models/interviewReport.model.js";

function ensurePdfPolyfills() {
    if (typeof globalThis.DOMMatrix === "undefined") {
        globalThis.DOMMatrix = class DOMMatrix {
            constructor() {
                this.a = 1; this.b = 0; this.c = 0;
                this.d = 1; this.e = 0; this.f = 0;
            }
            multiply() { return this; }
            translate() { return this; }
            scale() { return this; }
            inverse() { return this; }
            transformPoint(p = { x: 0, y: 0 }) { return p; }
        };
    }
    if (typeof globalThis.ImageData === "undefined") {
        globalThis.ImageData = class ImageData {};
    }
    if (typeof globalThis.Path2D === "undefined") {
        globalThis.Path2D = class Path2D {};
    }
}

async function getPDFParse() {
    ensurePdfPolyfills();
    const { PDFParse } = await import("pdf-parse");
    return PDFParse;
}

export const generateInterViewReportController = async (req, res) => {
    const PDFParse = await getPDFParse();
    const parser = new PDFParse({ data: req.file.buffer });
    let resumeContent;
    try {
        resumeContent = await parser.getText();
    } finally {
        await parser.destroy();
    }
    const { selfDescription, jobDescription } = req.body

    const interviewReportByAi = await generateInterviewReport({
        resume: resumeContent.text,
        selfDescription,
        jobDescription
    })

    const interviewReport = await interviewReportModel.create({
        user: req.user.id,
        resume: resumeContent.text,
        selfDescription,
        jobDescription,
        ...interviewReportByAi
    })

    res.status(201).json({
        message: "Interview report generated successfully",
        interviewReport
    })
}

export const getInterviewReportByIdController = async (req, res) => {
    const { interviewId } = req.params
    const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found"
        })
    }

    res.status(200).json({
        message: "Interview report fetched successfully",
        interviewReport
    })
}

export const getAllInterviewReportsController = async (req, res) => {
    const interviewReports = await interviewReportModel.find({ user: req.user.id }).sort({ createdAt: -1 }).select("-resume -selfDescription -jobDescription -_V -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan")

    res.status(200).json({
        message: "interviewReport fetched successfully",
        interviewReports
    })
}

export const generateResumePdfController = async (req,res) => {
    const {interviewReportId} = req.params

    const interviewReport = await interviewReportModel.findById(interviewReportId)

     if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    const {resume, jobDescription, selfDescription} = interviewReport

    const rawPdf = await generateResumePdf({resume,jobDescription,selfDescription})
    const pdfBuffer = Buffer.from(rawPdf)

    res.set({
        "Content-Type" : "application/pdf",
        "Content-Disposition" : `attachment; filename="resume_${interviewReportId}.pdf"`,
        "Content-Length" : pdfBuffer.length
    })

    return res.end(pdfBuffer);
}
