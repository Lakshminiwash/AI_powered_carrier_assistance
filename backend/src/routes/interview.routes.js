import {Router} from "express"
import { authenticateUser } from "../middlewares/authMiddleWare.js";
import upload from "../middlewares/file.middleWare.js";
import { generateInterViewReportController, generateResumePdfController, getAllInterviewReportsController, getInterviewReportByIdController } from "../controllers/interview.controller.js";

const interviewRouter = Router();


/**
 * @route POST /api/interview/
 * @description generate new interview report on the basis of user self description,resume pdf and job description.
 * @access private
 */
// api/interview/ 
interviewRouter.post("/",authenticateUser,upload.single("resume"),generateInterViewReportController)

//api/interview/report/:interviewid
interviewRouter.get("/report/:interviewId",authenticateUser,getInterviewReportByIdController)

interviewRouter.post("/resume/pdf/:interviewReportId",authenticateUser,generateResumePdfController)

//api/interview/
interviewRouter.get("/",authenticateUser,getAllInterviewReportsController);

export default interviewRouter;
