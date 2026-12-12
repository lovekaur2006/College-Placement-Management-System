import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import ComingSoon from "./components/ComingSoon";

import Landing from "./pages/Landing";
import Auth from "./pages/Auth";

import StudentDashboard from "./pages/student/Dashboard";
import StudentProfile from "./pages/student/Profile";
import StudentDrives from "./pages/student/Drives";
import StudentApplications from "./pages/student/Applications";
import StudentNotifications from "./pages/student/Notifications";
import StudentResume from "./pages/student/Resume";

import AdminDashboard from "./pages/admin/Dashboard";
import AdminDrives from "./pages/admin/Drives";
import AdminStudents from "./pages/admin/Students";
import AdminApplications from "./pages/admin/Applications";
import AdminNotifications from "./pages/admin/Notifications";

/** Wraps a page in the sidebar shell behind a role check. */
const Page = ({ role, children }) => (
  <ProtectedRoute role={role}>
    <Layout>{children}</Layout>
  </ProtectedRoute>
);

const App = () => (
  <Routes>
    {/* ---------------- public ---------------- */}
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<Auth />} />

    {/* ---------------- student ---------------- */}
    <Route
      path="/student"
      element={<Page role="STUDENT"><StudentDashboard /></Page>}
    />
    <Route
      path="/student/profile"
      element={<Page role="STUDENT"><StudentProfile /></Page>}
    />
    <Route
      path="/student/drives"
      element={<Page role="STUDENT"><StudentDrives /></Page>}
    />
    <Route
      path="/student/applications"
      element={<Page role="STUDENT"><StudentApplications /></Page>}
    />
    <Route
      path="/student/resume"
      element={<Page role="STUDENT"><StudentResume /></Page>}
    />
    <Route
      path="/student/notifications"
      element={<Page role="STUDENT"><StudentNotifications /></Page>}
    />

    {/* Planned, no backend yet */}
    <Route
      path="/student/interviews"
      element={
        <Page role="STUDENT">
          <ComingSoon
            title="Interview scheduling"
            note="Interview rounds, slots and results are planned for phase two. For now, companies contact shortlisted students directly."
          />
        </Page>
      }
    />
    <Route
      path="/student/skills"
      element={
        <Page role="STUDENT">
          <ComingSoon
            title="Skills and certifications"
            note="A skills profile that companies can filter on is planned for a later release."
          />
        </Page>
      }
    />

    {/* ---------------- admin ---------------- */}
    <Route
      path="/admin"
      element={<Page role="ADMIN"><AdminDashboard /></Page>}
    />
    <Route
      path="/admin/drives"
      element={<Page role="ADMIN"><AdminDrives /></Page>}
    />
    <Route
      path="/admin/students"
      element={<Page role="ADMIN"><AdminStudents /></Page>}
    />
    <Route
      path="/admin/applications"
      element={<Page role="ADMIN"><AdminApplications /></Page>}
    />
    <Route
      path="/admin/notifications"
      element={<Page role="ADMIN"><AdminNotifications /></Page>}
    />

    {/* Planned, no backend yet */}
    <Route
      path="/admin/interviews"
      element={
        <Page role="ADMIN">
          <ComingSoon
            title="Interview management"
            note="Scheduling rounds and recording results needs an interviews table, which is not part of the current scope."
          />
        </Page>
      }
    />
    <Route
      path="/admin/teachers"
      element={
        <Page role="ADMIN">
          <ComingSoon
            title="Faculty accounts"
            note="The users table currently supports ADMIN and STUDENT roles only. A faculty role would require a schema change."
          />
        </Page>
      }
    />
    <Route
      path="/admin/reports"
      element={
        <Page role="ADMIN">
          <ComingSoon
            title="Reports and analytics"
            note="Exportable placement reports are planned. Headline numbers are already on the dashboard."
          />
        </Page>
      }
    />

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
