import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { adminApi } from "../../api";
import { Alert, Loading, Stat, formatDay } from "../../components/Helpers";

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .stats()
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

  const { stats, byBranch = [], topDrives = [] } = data;

  return (
    <div className="content stack">
      <div className="page-head spread">
        <div>
          <h1>Placement department</h1>
          <p className="muted">Overview of the current placement season.</p>
        </div>

        <Link className="btn" to="/admin/drives">
          Create a drive
        </Link>
      </div>

      <div className="grid-3">
        <Stat value={stats.authorized_students} label="Authorized students" />
        <Stat value={stats.registered_students} label="Registered accounts" />
        <Stat value={stats.completed_profiles} label="Completed profiles" />
        <Stat value={stats.active_drives} label="Active drives" />
        <Stat value={stats.total_applications} label="Applications received" />
        <Stat value={stats.placed_students} label="Students selected" />
      </div>

      <div className="card">
        <h2>Students by branch</h2>
        {byBranch.length === 0 ? (
          <p className="muted small">No profiles yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Branch</th>
                  <th>Students</th>
                  <th>Average CGPA</th>
                </tr>
              </thead>
              <tbody>
                {byBranch.map((row) => (
                  <tr key={row.branch}>
                    <td>{row.branch}</td>
                    <td>{row.students}</td>
                    <td>{row.avg_cgpa}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h2>Most applied drives</h2>
        {topDrives.length === 0 ? (
          <p className="muted small">No drives created yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Role</th>
                  <th>Package</th>
                  <th>Deadline</th>
                  <th>Applications</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {topDrives.map((drive) => (
                  <tr key={drive.id}>
                    <td>{drive.company_name}</td>
                    <td>{drive.job_role}</td>
                    <td>{drive.package_lpa} LPA</td>
                    <td>{formatDay(drive.deadline)}</td>
                    <td>{drive.applications}</td>
                    <td>
                      <span
                        className={`badge ${
                          drive.status === "ACTIVE" ? "green" : "red"
                        }`}
                      >
                        {drive.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
