import React, { useCallback, useEffect, useState } from "react";

import { studentApi } from "../../api";
import {
  Alert,
  Empty,
  Loading,
  formatDay,
  STATUS_TONE
} from "../../components/Helpers";

const Applications = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await studentApi.applications();
      setApplications(data.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const withdraw = async (application) => {
    if (
      !window.confirm(
        `Withdraw your application to ${application.company_name}?`
      )
    ) {
      return;
    }

    setError("");
    setMessage("");

    try {
      await studentApi.withdraw(application.id);
      setMessage("Application withdrawn.");
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="content">
      <div className="page-head">
        <h1>My applications</h1>
        <p className="muted">
          Every drive you have applied to, and where each one stands.
        </p>
      </div>

      <Alert kind="error">{error}</Alert>
      <Alert kind="ok">{message}</Alert>

      {loading ? (
        <Loading />
      ) : applications.length === 0 ? (
        <Empty>You have not applied to any drive yet.</Empty>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Company</th>
                <th>Role</th>
                <th>Package</th>
                <th>Applied on</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <tr key={application.id}>
                  <td>{application.company_name}</td>
                  <td>{application.job_role}</td>
                  <td>{application.package_lpa} LPA</td>
                  <td>{formatDay(application.applied_at)}</td>
                  <td>
                    <span
                      className={`badge ${
                        STATUS_TONE[application.status] || ""
                      }`}
                    >
                      {application.status}
                    </span>
                  </td>
                  <td>
                    {application.status === "APPLIED" && (
                      <button
                        className="btn ghost small"
                        onClick={() => withdraw(application)}
                      >
                        Withdraw
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default Applications;
