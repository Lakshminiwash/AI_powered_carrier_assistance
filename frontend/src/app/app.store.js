import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/state/auth.slice"
import interviewReducer from "../features/interview/state/interview.slice"

export const store = configureStore({
    reducer:{
        auth: authReducer,
        interview:interviewReducer,
    }
})