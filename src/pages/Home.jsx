import React from "react";
import Sidebar from "../components/Sidebar";
import Dashboard from "../components/analytics/Dashboard";
export default function Home({ token, username, onLogout }) {
  return (
    <div style={{ display: "flex", height: "100vh" }}>
      <Sidebar token={token} onLogout={onLogout} />
      <div style={{ flex: 1 }}>
        <Dashboard token={token} onLogout={onLogout} />
      </div>
    </div>
  );
}
