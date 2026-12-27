import { useSelector } from "react-redux";
import { Navigate } from "react-router";

const PublicOnly = ({ children }) => {
    const user = useSelector(state => state.auth.user)
    const authChecked = useSelector(state => state.auth.authChecked)

    if (!authChecked) {
        return (<main><h1>Loading...</h1></main>)
    }

    if (user) {
        return <Navigate to="/" replace />
    }

    return children
}

export default PublicOnly
