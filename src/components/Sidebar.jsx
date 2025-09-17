// Sidebar.jsx
import React, { useEffect, useState } from 'react';
import { getSidebarSections } from '../api/api';
import { Link, useLocation } from 'react-router-dom';
import logo from '../assets/stack-loop-logo.png'; // Change to your logo path
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

function SidebarIcon({ icon }) {
  if (!icon) return null;
  const normalized = String(icon).trim();
  if (/^https?:\/\//.test(normalized) || normalized.startsWith('/')) {
    return (
      <img
        src={normalized}
        alt=""
        style={{ width: 30, height: 30, objectFit: 'contain' }}
        onError={e => { e.currentTarget.style.display = 'none'; }}
      />
    );
  }
  const faName = normalized.startsWith('fa-') ? normalized.slice(3) : normalized;
  const faWhitelist = [
    'car-side', 'eye', 'calendar-check', 'file-signature',
    'file-invoice-dollar', 'handshake', 'car', 'user',
    'users', 'cog', 'home', 'sign-out-alt'
  ];
  if (faWhitelist.includes(faName.toLowerCase())) {
    return <i className={`fas fa-${faName.toLowerCase()}`} aria-hidden="true"></i>;
  }
  return <span className="material-icons" aria-hidden="true">{faName.toLowerCase()}</span>;
}

export default function Sidebar({ token, onLogout }) {
  const [sections, setSections] = useState([]);
  const location = useLocation();
  const currentPath = location.pathname;

  useEffect(() => {
    getSidebarSections({ headers: { Authorization: `Bearer ${token}` } })
      .then(data => setSections(data))
      .catch(err => {
        if (err.response && err.response.status === 401) {
          onLogout();
        }
        // handle other errors if needed
      });
  }, [token, onLogout]);

  useEffect(() => {
    if (!document.getElementById('material-icons-font')) {
      const link = document.createElement('link');
      link.id = 'material-icons-font';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/icon?family=Material+Icons';
      document.head.appendChild(link);
    }
    if (!document.getElementById('fa-icons-cdn')) {
      const link = document.createElement('link');
      link.id = 'fa-icons-cdn';
      link.rel = 'stylesheet';
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css';
      document.head.appendChild(link);
    }
  }, []);

  const logoSrc = logo;

  return (
    <>
      <ToastContainer position="top-right" autoClose={2500} />
      <style>{`
        /* Sidebar container */
        .sidebar {
          position: fixed;
          top: 0;
          left: 0;
          height: 100vh;
          width: 240px;
          background: rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border-right: 1px solid rgba(0, 0, 0, 0.08);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
          border-radius: 20px 0 0 20px;
          padding: 20px 0;
          overflow-y: auto;
          font-family: 'Segoe UI', Roboto, sans-serif;
          z-index: 999;

          /* Firefox scrollbar */
          scrollbar-width: thin;
          scrollbar-color: #ffffff transparent;
        }

        /* Logo Section */
        .logo {
          display: flex;
          align-items: center;
          padding: 0 24px 20px;
          gap: 10px;
        }

        .logo img {
          width: 34px;
          height: 34px;
          border-radius: 8px;
          object-fit: contain;
        }

        .logo .brand {
          font-size: 17px;
          font-weight: 600;
          color: #111;
          user-select: none;
        }

        /* Section Label */
        .section-label {
          margin: 20px 24px 10px;
          font-size: 10px;
          font-weight: 500;
          color: rgba(0, 0, 0, 0.4);
          text-transform: uppercase;
          letter-spacing: 0.07em;
          user-select: none;
        }

        /* Navigation List */
        .nav-list {
          list-style: none;
          margin: 0 18px;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        /* Sidebar Links */
        .sidebar-link {
          display: flex;
          align-items: center;
          padding: 10px 18px;
          gap: 12px;
          border-radius: 12px;
          font-size: 14px;
          font-weight: 500;
          color: #111;
          text-decoration: none;
          background: transparent;
          transition: all 0.3s ease;
          user-select: none;
        }

        .sidebar-link:hover {
          background: linear-gradient(135deg, #ff6a3d, #ff4bb2, #8a2eff);
          color: white;
          box-shadow: 0 8px 20px rgba(255, 75, 178, 0.3);
          transform: translateX(4px);
        }

        .sidebar-link.active {
          background: linear-gradient(135deg, #ff6a3d, #ff4bb2, #8a2eff);
          color: white;
          font-weight: 600;
          box-shadow: inset 0 0 12px rgba(255, 75, 178, 0.6);
          transform: translateX(4px);
        }

        /* Logout Button */
        .logout-button {
          margin: 36px 24px 28px;
          padding: 10px 18px;
          background: rgba(0, 0, 0, 0.05);
          color: #111;
          font-weight: 600;
          font-size: 14px;
          border: none;
          border-radius: 12px;
          cursor: pointer;
          display: flex;
          align-items: center;
          gap: 10px;
          transition: all 0.3s ease;
          user-select: none;
        }

        .logout-button:hover {
          background: rgba(0, 0, 0, 0.08);
        }

        /* ✅ Scrollbar Customization */
        .sidebar::-webkit-scrollbar {
          width: 6px;
        }

        .sidebar::-webkit-scrollbar-thumb {
          background: #ffffff; /* White handle */
          border-radius: 3px;
        }

        .sidebar::-webkit-scrollbar-track {
          background: transparent;
        }

        /* Loading Text */
        .loading-text {
          margin: 10px 24px;
          font-size: 14px;
          font-style: italic;
          color: rgba(0, 0, 0, 0.4);
          user-select: none;
        }

        /* Bottom Logo */
        .sidebar-bottom-logo {
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 18px 0 0 0;
        }
        .sidebar-bottom-logo img {
          width: 34px;
          height: 34px;
          border-radius: 8px;
          object-fit: contain;
        }
      `}</style>

      <aside className="sidebar" role="navigation" aria-label="Sidebar Navigation">
        {/* Top Logo */}
        <div className="logo" aria-label="App Logo">
          <img
            src={logoSrc}
            alt="logo"
            style={{ width: 100, height: 100, borderRadius: 10, objectFit: 'contain' }}
            loading="lazy"
            draggable={false}
          />
        </div>

        <nav aria-label="Primary Sidebar Navigation">
          {sections.length === 0 && <p className="loading-text">Loading menu...</p>}
          {sections.map((section) => (
            <div key={section.id}>
              <div className="section-label">{section.title}</div>
              <ul className="nav-list">
                {(section.items || []).map((item) => {
                  const to = item.url.startsWith('/') ? item.url : `/${item.url}`;
                  const isActive = currentPath === to;
                  return (
                    <li key={item.id} className="nav-item">
                      <Link
                        to={to}
                        className={`sidebar-link${isActive ? ' active' : ''}`}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        <SidebarIcon icon={item.icon} />
                        <span className="link-text">{item.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <button
          onClick={onLogout}
          className="logout-button"
          aria-label="Sign Out"
          type="button"
        >
          <i className="fas fa-sign-out-alt" aria-hidden="true"></i>
          Sign Out
        </button>

        {/* Bottom Logo */}
        
      </aside>
    </>
  );
}
