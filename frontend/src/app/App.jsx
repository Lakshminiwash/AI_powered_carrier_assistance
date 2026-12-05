import { RouterProvider } from "react-router-dom"
import { routes } from "./AppRoutes"
import { useAuth } from "../features/auth/hooks/useAuth"
import { useEffect } from "react"


const App = () => {
  const auth = useAuth()
  // const user = useSelector(state => state.auth.user)

    useEffect(()=>{
        auth.handleGetMe()
    },[])
  return ( 
    <>
      <RouterProvider router={routes} />
    </>
  )
}

export default App