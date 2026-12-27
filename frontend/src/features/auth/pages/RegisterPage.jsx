import { useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../hooks/useAuth";

const RegisterPage = () => {

  const navigate = useNavigate();
  const {handleRegister} = useAuth()

  const [userName , setUsername ] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")

  const loading = useSelector(state => state.auth.loading)
  // const error = useSelector(state => state.auth.error)

  const handleSubmit = async(e)=>{
      e.preventDefault();

      try {
        const result = await handleRegister({userName,email,password})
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
                <h1>Register</h1>

                <form onSubmit={handleSubmit}>

                    <div className="input-group">
                        <label htmlFor="username">Username</label>
                        <input
                            onChange={(e) => { setUsername(e.target.value) }}
                            type="text" id="userName" name='userName' value={userName} required placeholder='Enter username' />
                    </div>
                    <div className="input-group">
                        <label htmlFor="email">Email</label>
                        <input
                            onChange={(e) => { setEmail(e.target.value) }}
                            type="email" id="email" name='email' value={email} placeholder='Enter required email address' />
                    </div>
                    <div className="input-group">
                        <label htmlFor="password">Password</label>
                        <input
                            onChange={(e) => { setPassword(e.target.value) }}
                            type="password" id="password" name='password' value={password} placeholder='Enter required password' />
                    </div>

                    <button className='button primary-button' type="submit" disabled={loading}>
                        {loading ? "Loading..." : "Register"}
                    </button>

                </form>

                <p>Already have an account? <Link to={"/login"} >Login</Link> </p>
            </div>
        </main>
    )
}

export default RegisterPage