import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { studentApi } from "../../api";
import { Alert, Loading, Stat, formatDay } from "../../components/Helpers";

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    studentApi
      .dashboard()
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="content"><Loading /></div>;

  if (error) {
    return (
      <div className="content">
        <Alert kind="error">{error}</Alert>
      </div>
    );
  }

  const { profile, stats, eligibleDrives = [], recentNotifications = [] } = data;

  return (
    <div className="content stack">
      <div className="page-head">
        <h1>Welcome{profile ? `, ${profile.full_name.split(" ")[0]}` : ""}</h1>
        <p className="muted">
          {profile
            ? `${profile.course} ${profile.branch} · Batch ${profile.batch} · Roll ${profile.roll_no}`
            : "Your placement profile is not complete yet."}
        </p>
      </div>

      {!data.profileCompleted && (
        <div className="alert info">
          Eligibility is calculated from your marks, so drives stay hidden
          until your profile is complete.{" "}
          <Link to="/student/profile">Complete it now →</Link>
        </div>
      )}

      <div className="grid-3">
        <Stat value={stats.eligibleDrives} label="Drives you are eligible for" />
        <Stat value={stats.applications} label="Applications submitted" />
        <Stat value={stats.totalDrives} label="Active drives on campus" />
        <Stat value={stats.unreadNotifications} label="Unread notifications" />
      </div>

      <div className="card">
        <div className="spread" style={{ marginBottom: "0.8rem" }}>
          <h2 style={{ margin: 0 }}>Your eligible drives</h2>
          <Link className="btn ghost small" to="/student/drives">
            View all
          </Link>
        </div>

        {eligibleDrives.length === 0 ? (
          <p className="muted small">
            Nothing yet. New drives appear here automatically the moment you
            match a company's criteria.
          </p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Role</th>
                  <th>Package</th>
                  <th>Deadline</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {eligibleDrives.slice(0, 6).map((drive) => (
                  <tr key={drive.id}>
                    <td>{drive.company_name}</td>
                    <td>{drive.job_role}</td>
                    <td>{drive.package_lpa} LPA</td>
                    <td>{formatDay(drive.deadline)}</td>
                    <td>
                      <span
                        className={`badge ${
                          drive.has_applied ? "green" : "blue"
                        }`}
                      >
                        {drive.has_applied ? "Applied" : "Not applied"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <div className="spread" style={{ marginBottom: "0.8rem" }}>
          <h2 style={{ margin: 0 }}>Recent notifications</h2>
          <Link className="btn ghost small" to="/student/notifications">
            View all
          </Link>
        </div>

        {recentNotifications.length === 0 ? (
          <p className="muted small">No notifications yet.</p>
        ) : (
          <div className="stack">
            {recentNotifications.map((notice) => (
              <div
                key={notice.id}
                className={`notice ${notice.is_read ? "" : "unread"}`}
              >
                <strong>{notice.title}</strong>
                <div className="small muted">{notice.message}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
