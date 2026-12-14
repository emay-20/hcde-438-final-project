import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../firebase";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState(null);

  function loginUser(e) {
    e.preventDefault();
    signInWithEmailAndPassword(auth, email, password)
      .then(() => {
        // After logged in, go to the picks page
        navigate("/picks");
      })
      .catch((error) => {
        console.error(error.code, error.message);
        setErrorMessage(error.message);
      });
  }

  return (
    <div>
      <h1>Family Pick'ems</h1>
      <p className="subtitle">Log in to make your picks</p>
      <form>
        <label htmlFor="email">Email: </label>
        <input value={email} type="email" id="email" name="email"
          onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="password">Password: </label>
        <input value={password} type="password" id="password" name="password"
          onChange={(e) => setPassword(e.target.value)} />
        <button type="submit" onClick={loginUser}>Log in</button>
      </form>
      {errorMessage && <p className="error">{errorMessage}</p>}
      <p>Don't have an account? <Link to="/signup">Sign up</Link></p>
    </div>
  );
}

export default Login;