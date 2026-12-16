import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Home.css";

const Home = () => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    identifier: "",
  });
  const navigate = useNavigate();

  // Switch between Sign In and Sign Up cleanly
  const toggleMode = (signUpMode) => {
    setIsSignUp(signUpMode);
    setFormData({ name: "", email: "", password: "", identifier: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // FIXED: /signin ko /login se replace kiya
    const endpoint = isSignUp ? "/api/auth/signup" : "/api/auth/login";

    const payload = isSignUp
      ? {
          name: formData.name,
          email: formData.email,
          password: formData.password,
        }
      : { identifier: formData.identifier, password: formData.password };

    try {
      const res = await fetch(`http://localhost:5000${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.ok) {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        navigate("/dashboard");
      } else {
        alert(data.message || "Something went wrong");
      }
    } catch (err) {
      alert("Server error, make sure Backend is running!");
    }
  };

  return (
    <div className="home-container">
      <header className="home-header">
        <h1>🗣️ BakBak Chatting App</h1>
        <div className="auth-toggle">
          <button
            className={!isSignUp ? "active" : ""}
            onClick={() => toggleMode(false)}
          >
            Sign In
          </button>
          <button
            className={isSignUp ? "active" : ""}
            onClick={() => toggleMode(true)}
          >
            Sign Up
          </button>
        </div>
      </header>

      <main className="auth-box">
        <h2>{isSignUp ? "Create Account" : "Sign In to BakBak"}</h2>
        <form onSubmit={handleSubmit}>
          {isSignUp && (
            <input
              type="text"
              placeholder="Full Name"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              required
            />
          )}
          <input
            type="text"
            placeholder={
              isSignUp ? "Email Address" : "Email or User ID (#BAK...)"
            }
            value={isSignUp ? formData.email : formData.identifier}
            onChange={(e) =>
              setFormData({
                ...formData,
                [isSignUp ? "email" : "identifier"]: e.target.value,
              })
            }
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={formData.password}
            onChange={(e) =>
              setFormData({ ...formData, password: e.target.value })
            }
            required
          />
          <button type="submit" className="submit-btn">
            {isSignUp ? "Register" : "Login"}
          </button>
        </form>
      </main>
    </div>
  );
};

export default Home;
