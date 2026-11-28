import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase";

function Picks() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  // Check if user is logged in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // User is logged in
        setUser(user);
      } else {
        // No user is logged in, send them to the login page
        setUser(null);
        navigate("/login");
      }
    });
    // Stop listening when this page disappears from the screen
    return unsubscribe;
  }, []);

  return (
    <div>
      <h1>Weekly Picks</h1>
      {user && <p>Welcome, {user.displayName}!</p>}
    </div>
  );
}
  
export default Picks;