import { createBrowserRouter } from "react-router-dom"
import LoginPage from "../features/auth/pages/LoginPage"
import RegisterPage from "../features/auth/pages/RegisterPage"
import Protected from "../features/auth/components/Protected"
import Home from "../features/interview/pages/Home"
import Interview from "../features/interview/pages/Interview"

export const routes = createBrowserRouter([
   
    {
        path: "/login",
        element: <LoginPage />
    },
    {
        path: "/register",
        element: <RegisterPage />
    },
     {
        path:"/",
        element:<Protected><Home/></Protected>
    },
    {
        path:"/interview/:interviewId",
        element:<Protected><Interview/></Protected>
    }
])