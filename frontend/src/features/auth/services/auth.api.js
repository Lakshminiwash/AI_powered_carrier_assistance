import axios from "axios"

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/",
    withCredentials: true
})

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token")
    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }
    return config
})

export async function register({userName,email,password}) {
    try {
        const response = await api.post("/api/auth/register",{
            userName,
            email,
            password
        })

        if (response.data?.token) {
            localStorage.setItem("token", response.data.token)
        }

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

        if (response.data?.token) {
            localStorage.setItem("token", response.data.token)
        }

        return response.data;
    } catch (error) {
        throw error?.response
    }
}

export async function getMe() {
    const response = await api.get("/api/auth/getMe")
    return response.data
}


export async function logOut() {
    try {
        const response = await api.post("/api/auth/logOut")
        localStorage.removeItem("token")
        return response.data
    } catch (error) {
        throw error?.response || error
    }
}