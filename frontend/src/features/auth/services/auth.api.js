import axios from "axios"

const api = axios.create({
    baseURL:"http://localhost:3000/",
    withCredentials:true
})

export async function register({userName,email,password}) {
    try {
        const response = await api.post("/api/auth/register",{
            userName,
            email,
            password
        })

        return response.data
    } catch (error) {
        throw error?.response;
    }
}

export async function login({email,password}) {
    try {
        const response = await api.post("/api/auth/login",{
            email,
            password
        })

        return response.data;
    } catch (error) {
        throw error?.response
    }
}

export async function getMe() {
    try {
        const response = await api.get("/api/auth/getMe")
        return response.data
    } catch (error) {
        throw error?.response
    }
}


export async function logOut() {
    try {
        const response = await api.post("/api/auth/logOut")
        return response.data
    } catch (error) {
        throw error?.response
    }
}