import React, { useState, useEffect, useRef } from "react";
import { loginUser } from "../api/api";
import { setToken } from "../auth";
import logo from "../assets/stack-loop-logo.png"; // 🔄 Replace with your actual logo path

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const canvasRef = useRef(null);

  // ✨ Floating light stars animation
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let stars = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const createStars = () => {
      stars = [];
      for (let i = 0; i < 60; i++) {
        stars.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          size: Math.random() * 2,
          speed: 0.3 + Math.random() * 0.8,
        });
      }
    };
    createStars();

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
      stars.forEach((star) => {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const update = () => {
      stars.forEach((star) => {
        star.y += star.speed;
        if (star.y > canvas.height) {
          star.y = 0;
          star.x = Math.random() * canvas.width;
        }
      });
    };

    const loop = () => {
      draw();
      update();
      requestAnimationFrame(loop);
    };
    loop();

    return () => window.removeEventListener("resize", resize);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const response = await loginUser(username, password);
      setToken(response.data.access);
      onLogin(response.data.access);
    } catch (err) {
      setError("Invalid username or password");
      console.error("Login error:", err);
    }
  };

  return (
    <div style={overlayStyle}>
      <canvas ref={canvasRef} style={canvasStyle} />

      <div style={cardStyle}>
        <img src={logo} alt="App Logo" style={logoStyle} />
        <h2 style={headingStyle}>Welcome Back</h2>
        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
        >
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            style={inputStyle}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={inputStyle}
          />
          {error && <p style={errorStyle}>{error}</p>}
          <button type="submit" style={submitButtonStyle}>
            Login
          </button>
        </form>
      </div>
    </div>
  );
}

// 🎨 Styles
const overlayStyle = {
  minHeight: "100vh",
  minWidth: "100vw",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  overflow: "hidden",
  position: "relative",
  fontFamily: "Inter, sans-serif",
  background: "linear-gradient(135deg, #f0f9ff, #e0f2fe, #fef9c3)", // light pastel gradient
};

const canvasStyle = {
  position: "absolute",
  top: 0,
  left: 0,
  zIndex: 0,
  pointerEvents: "none",
};

const cardStyle = {
  background: "rgba(255, 255, 255, 0.9)",
  backdropFilter: "blur(12px)",
  borderRadius: 16,
  padding: "36px 28px",
  width: "100%",
  maxWidth: 360,
  boxShadow: "0 8px 24px rgba(0,0,0,0.1)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 16,
  zIndex: 1,
};

const logoStyle = {
  width: 72,
  height: 72,
  objectFit: "contain",
  marginBottom: 8,
};

const headingStyle = {
  fontSize: "1.5rem",
  fontWeight: 600,
  textAlign: "center",
  color: "#1f2937",
  marginBottom: 8,
};

const inputStyle = {
  padding: "10px 12px",
  borderRadius: "8px",
  border: "1px solid #E5E7EB",
  fontSize: "14px",
  outline: "none",
  width: "100%",
};

const errorStyle = {
  color: "#DC2626",
  fontSize: 13,
  margin: "4px 0",
  textAlign: "center",
};

const submitButtonStyle = {
  padding: "12px 20px",
  borderRadius: "8px",
  border: "none",
  background: "linear-gradient(90deg, #2563EB, #4F46E5)",
  color: "#fff",
  fontWeight: "600",
  cursor: "pointer",
  marginTop: 8,
  boxShadow: "0 4px 12px rgba(79,70,229,0.2)",
  transition: "all 0.2s ease",
};
