import { BrowserRouter as Router, Route, Routes, Navigate } from "react-router-dom";
import NavBar from "./components/NavBar";
import Signup from "./pages/Signup";
import Login from "./pages/Login";
import Picks from "./pages/Picks";
import Pool from "./pages/Pool";
import "./index.css";

function App() {
  return (
    <Router>
      <NavBar />
      <Routes>
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/picks" element={<Picks />} />
        <Route path="/pool" element={<Pool />} />
        {/* Catch-all: any other URL goes to picks */}
        <Route path="*" element={<Navigate to="/picks" />} />
      </Routes>
    </Router>
  );
}

export default App;