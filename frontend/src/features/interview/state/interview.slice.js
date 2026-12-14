import { createSlice } from "@reduxjs/toolkit";

const interviewSlice = createSlice({
    name:"interview",
    initialState:{
        loading:false,
        report:null,
        error:null,
        reports:[]
    },
    reducers:{
        setLoading:(state,action)=>{
            state.loading = action.payload
        },
        setReport:(state,action)=>{
            state.report = action.payload
        },
        setError:(state,action)=>{
            state.error = action.payload
        },
        setReports:(state,action)=>{
            state.reports = action.payload
        },
        resetInterviewState:(state)=>{
            state.loading = false;
            state.report = null;
            state.reports = [];
        }
    }
})

export const {setLoading,setReport,setReports,setError,resetInterviewState} = interviewSlice.actions;
export default interviewSlice.reducer;