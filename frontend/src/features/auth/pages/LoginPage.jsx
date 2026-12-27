import { Link, useNavigate } from "react-router-dom"
import "../auth.form.scss"
import { useAuth } from "../hooks/useAuth";
import { useState } from "react";
import { useSelector } from "react-redux";

const LoginPage = () => {
  const navigate = useNavigate();
  const { handleLogin } = useAuth()

  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  const loading = useSelector(state => state.auth.loading)
  // const error = useSelector(state => state.auth.error)

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const result = await handleLogin({ email, password })
      if(result){
        navigate("/")
      }
    } catch (error) {
      console.error("Auth Failed:", error);
    }
  }

  return (
    <main>
      <div className="form-container">
        <h1>Login</h1>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="email">Email</label>
            <input
              onChange={(e) => { setEmail(e.target.value) }}
              type="email" id="email" name='email' value={email} required placeholder='Enter email address' />
          </div>
          <div className="input-group">
            <label htmlFor="password">Password</label>
            <input
              onChange={(e) => { setPassword(e.target.value) }}
              type="password" id="password" name='password' value={password} required placeholder='Enter password' />
          </div>
          <button className='button primary-button' type="submit" disabled={loading}>
            {loading ? "Loading..." : "Login"}
          </button>
        </form>
        <p>Don't have an account? <Link to={"/register"} >Register</Link> </p>
      </div>
    </main>
  )
}

export default LoginPage