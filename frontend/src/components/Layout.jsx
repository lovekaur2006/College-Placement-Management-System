import React from "react";
import { NavLink, useNavigate } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

const STUDENT_NAV = [
  { to: "/student", label: "Dashboard", end: true },
  { to: "/student/profile", label: "My Profile" },
  { to: "/student/drives", label: "Placement Drives" },
  { to: "/student/applications", label: "My Applications" },
  { to: "/student/resume", label: "Resume" },
  { to: "/student/notifications", label: "Notifications" },
  { to: "/student/interviews", label: "Interviews", soon: true },
  { to: "/student/skills", label: "Skills", soon: true }
];

const ADMIN_NAV = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/drives", label: "Placement Drives" },
  { to: "/admin/students", label: "Students" },
  { to: "/admin/applications", label: "Applications" },
  { to: "/admin/notifications", label: "Send Notice" },
  { to: "/admin/interviews", label: "Interviews", soon: true },
  { to: "/admin/teachers", label: "Teachers", soon: true },
  { to: "/admin/reports", label: "Reports", soon: true }
];

const Layout = ({ children }) => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const items = isAdmin ? ADMIN_NAV : STUDENT_NAV;

  const signOut = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          CPMS
          <span>{isAdmin ? "Placement Department" : "Student Portal"}</span>
        </div>

        <nav>
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                [isActive ? "active" : "", item.soon ? "soon" : ""]
                  .filter(Boolean)
                  .join(" ")
              }
            >
              {item.label}
              {item.soon && <span className="soon-tag">soon</span>}
            </NavLink>
          ))}
        </nav>

        <div className="who">
          {user?.name || user?.email}
          <br />
          {user?.role}
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <strong>College Placement Management System</strong>
          <button className="btn ghost small" onClick={signOut}>
            Sign out
          </button>
        </header>

        {children}
      </div>
    </div>
  );
};

export default Layout;
