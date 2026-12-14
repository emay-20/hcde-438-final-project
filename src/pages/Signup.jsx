import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { auth } from "../firebase";

function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState(null);

  function signUpUser(e) {
    e.preventDefault();

    // Create the account
    createUserWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        // Save the person's name as their displayName
        return updateProfile(userCredential.user, { displayName: name});
      })
      .then(() => {
        // After users are signed up, go to the picks page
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
      <p className="subtitle">Create an account to join the pool</p>
      <form>
        <label htmlFor="name">Name: </label>
        <input value={name} type="text" id="name" name="name"
          onChange={(e) => setName(e.target.value)} />
        <label htmlFor="email">Email: </label>
        <input value={email} type="email" id="email" name="email"
          onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="password">Password (6+ characters): </label>
        <input value={password} type="password" id="password" name="password"
          onChange={(e) => setPassword(e.target.value)} />
        <button type="submit" onClick={signUpUser}>Sign up</button>
      </form>
      {errorMessage && <p className="error">{errorMessage}</p>}
      <p>Already have an account? <Link to="/login">Log in</Link></p>
    </div>
  );
}

export default Signup;