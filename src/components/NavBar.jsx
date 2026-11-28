import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "../firebase";

function NavBar() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  // Check who's logged in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) {
          // User is logged in
          setUser(user);
        } else {
          // No user is logged in
          setUser(null);
        }
    });
    return unsubscribe;
  }, []);

  // Log user out and send them to the login page
  function logOut() {
    signOut(auth)
      .then(() => {
        navigate("/login");
      })
      .catch((error) => {
        console.error(error.code, error.message);
      });
  }

  // If nobody is logged in, hide the navbar
  if (!user) {
    return null;
  }

  return (
    <nav>
      <Link to="/picks">Weekly Picks</Link>
      <Link to="/pool">Family Pool</Link>
      <span>{user.displayName}</span>
      <button onClick={logOut}>Log Out</button>
    </nav>
  );
}

export default NavBar;