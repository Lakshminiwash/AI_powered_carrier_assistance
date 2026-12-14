import { useDispatch } from "react-redux";
import { useParams } from "react-router-dom";
import { setError, setLoading, setReport, setReports } from "../state/interview.slice";
import { generateInterviewReport, getAllInterviewReports, getInterviewReportById } from "../service/interview.api";
import { useEffect } from "react";

function getErrorMessage(error, fallback) {
    const data = error?.data || error?.response?.data || error;
    const firstError = Array.isArray(data?.errors) ? data.errors[0] : null;
    const message = data?.message
        || (typeof firstError === "string" ? firstError : firstError?.message)
        || error?.message;

    return typeof message === "string" ? message : fallback;
}

export function useInterview() {
    const dispatch = useDispatch()

    const { interviewId } = useParams();

    if (!dispatch) {
        throw new Error("useInterview must be used within an InterviewProvider")
    }

    async function generateReport({ jobDescription, selfDescription, resumeFile }) {
        try {
            dispatch(setLoading(true))
            dispatch(setError(null))
            const data = await generateInterviewReport({ jobDescription, selfDescription, resumeFile })
            dispatch(setReport(data.interviewReport))
            alert(data.message)
            return data.interviewReport
        } catch (error) {
            const message = getErrorMessage(error, "Report generation failed")
            dispatch(setError(message))
            alert(message)
        } finally {
            dispatch(setLoading(false))
        }
    }

    async function getReportById({interviewId}) {
        try {
            dispatch(setLoading(true))
            dispatch(setError(null))
            const data = await getInterviewReportById(interviewId)
            dispatch(setReport(data.interviewReport))
            alert(data.message)
            return data.interviewReport
        } catch (error) {
            const message = getErrorMessage(error, "Report not found")
            dispatch(setError(message))
            alert(message)
        } finally{
            dispatch(setLoading(false))
        }
    }

    async function getReports() {
        try {
            dispatch(setLoading(false))
            dispatch(setError(null))
            const data = await getAllInterviewReports()
            dispatch(setReports(data.interviewReports))
            alert(data.message)
            return data.interviewReports
        } catch (error) {
            const message = getErrorMessage(error,"Reports not found")
            dispatch(setError(message))
            alert(message)
        } finally{
            dispatch(setLoading(false))
        }
    }

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId)
        } else {
            getReports()
        }
    }, [ interviewId ])

    return {generateReport,getReportById,getReports};
}