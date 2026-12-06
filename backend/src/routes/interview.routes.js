import {Router} from "express"
import { authenticateUser } from "../middlewares/authMiddleWare.js";
import upload from "../middlewares/file.middleWare.js";

const interviewRouter = Router();


/**
 * @route POST /api/interview/
 * @description generate new interview report on the basis of user self description,resume pdf and job description.
 * @access private
 */
// api/interview/ 
interviewRouter.post("/",authenticateUser,upload.single("resume"))

export default interviewRouter;
