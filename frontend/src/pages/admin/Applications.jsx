import React, { useCallback, useEffect, useState } from "react";

import { adminApi, adminDriveApi, fileUrl } from "../../api";
import {
  Alert,
  Empty,
  Loading,
  formatDay,
  STATUS_TONE
} from "../../components/Helpers";

const STATUSES = [
  "APPLIED",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "REJECTED"
];

const Applications = () => {
  const [applications, setApplications] = useState([]);
  const [drives, setDrives] = useState([]);
  const [driveId, setDriveId] = useState("");
  const [status, setStatus] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    adminDriveApi
      .list()
      .then((data) => setDrives(data.drives || []))
      .catch((err) => setError(err.message));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.applications({ driveId, status });
      setApplications(data.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [driveId, status]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = async (application, next) => {
    setError("");
    setMessage("");

    try {
      await adminApi.setApplicationStatus(application.id, next);

      // The backend also sends the student a notification.
      setMessage(`${application.full_name} marked ${next}.`);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="content stack">
      <div className="page-head">
        <h1>Applications</h1>
        <p className="muted">
          Changing a status notifies the student automatically.
        </p>
      </div>

      <Alert kind="error">{error}</Alert>
      <Alert kind="ok">{message}</Alert>

      <div className="card">
        <div className="row" style={{ marginBottom: "0.9rem" }}>
          <div style={{ minWidth: "220px" }}>
            <label htmlFor="f-drive">Drive</label>
            <select
              id="f-drive"
              value={driveId}
              onChange={(e) => setDriveId(e.target.value)}
            >
              <option value="">All drives</option>
              {drives.map((drive) => (
                <option key={drive.id} value={drive.id}>
                  {drive.company_name} — {drive.job_role}
                </option>
              ))}
            </select>
          </div>

          <div style={{ minWidth: "180px" }}>
            <label htmlFor="f-status">Status</label>
            <select
              id="f-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All statuses</option>
              {STATUSES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <Loading />
        ) : applications.length === 0 ? (
          <Empty>No applications match this filter.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Roll no</th>
                  <th>Branch</th>
                  <th>CGPA</th>
                  <th>Company</th>
                  <th>Applied</th>
                  <th>Resume</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr key={application.id}>
                    <td>
                      {application.full_name}
                      <div className="small muted">{application.email}</div>
                    </td>
                    <td>{application.roll_no}</td>
                    <td>{application.branch}</td>
                    <td>{application.cgpa}</td>
                    <td>
                      {application.company_name}
                      <div className="small muted">{application.job_role}</div>
                    </td>
                    <td>{formatDay(application.applied_at)}</td>
                    <td>
                      {application.resume_url ? (
                        <a
                          href={fileUrl(application.resume_url)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          PDF
                        </a>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${STATUS_TONE[application.status] || ""}`}
                      >
                        {application.status}
                      </span>
                      <select
                        style={{ marginTop: "0.35rem" }}
                        value={application.status}
                        onChange={(e) =>
                          changeStatus(application, e.target.value)
                        }
                      >
                        {STATUSES.map((item) => (
                          <option key={item}>{item}</option>
                        ))}
                      </select>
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

export default Applications;
