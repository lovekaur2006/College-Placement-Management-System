import React, { useCallback, useEffect, useState } from "react";

import { adminApi, fileUrl } from "../../api";
import {
  Alert,
  Empty,
  Loading,
  BRANCHES,
  formatDay
} from "../../components/Helpers";

const Students = () => {
  const [tab, setTab] = useState("authorized");

  const [authorized, setAuthorized] = useState([]);
  const [registered, setRegistered] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");

  const [csv, setCsv] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [single, setSingle] = useState({
    roll_no: "",
    name: "",
    email: "",
    branch: "CSE",
    batch: new Date().getFullYear() + 1
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [a, r] = await Promise.all([
        adminApi.authorizedStudents({ search }),
        adminApi.students({ search })
      ]);

      setAuthorized(a.students || []);
      setRegistered(r.students || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const uploadCsv = async (event) => {
    event.preventDefault();

    if (!csv) {
      setError("Choose a CSV file first.");
      return;
    }

    setError("");
    setMessage("");
    setBusy(true);

    try {
      const data = await adminApi.uploadStudentCSV(csv);

      setMessage(
        `${data.insertedRecords} added, ${data.skippedRecords} skipped out of ${data.totalRecords} rows.`
      );

      if (data.errors?.length) {
        setError(data.errors.join(" · "));
      }

      setCsv(null);
      event.target.reset();
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const addSingle = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    try {
      await adminApi.addAuthorizedStudent(single);
      setMessage(`${single.name} authorized.`);
      setSingle({ ...single, roll_no: "", name: "", email: "" });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const removeStudent = async (student) => {
    if (!window.confirm(`Remove authorization for ${student.name}?`)) return;

    try {
      await adminApi.removeAuthorizedStudent(student.id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="content stack">
      <div className="page-head">
        <h1>Students</h1>
        <p className="muted">
          Only students on the authorized list can create an account.
        </p>
      </div>

      <Alert kind="error">{error}</Alert>
      <Alert kind="ok">{message}</Alert>

      <div className="grid-2" style={{ gap: "1rem" }}>
        <form className="card" onSubmit={uploadCsv}>
          <h2>Upload CSV</h2>
          <p className="small muted">
            Header row must be:{" "}
            <code>roll_no,name,email,branch,batch</code>. Duplicate emails and
            roll numbers are skipped.
          </p>

          <div className="field">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setCsv(e.target.files[0])}
            />
          </div>

          <button className="btn" disabled={busy}>
            {busy ? "Uploading…" : "Upload"}
          </button>
        </form>

        <form className="card" onSubmit={addSingle}>
          <h2>Add one student</h2>

          <div className="field">
            <label htmlFor="s-name">Name</label>
            <input
              id="s-name"
              value={single.name}
              onChange={(e) => setSingle({ ...single, name: e.target.value })}
              required
            />
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="s-roll">Roll no</label>
              <input
                id="s-roll"
                value={single.roll_no}
                onChange={(e) =>
                  setSingle({ ...single, roll_no: e.target.value })
                }
                required
              />
            </div>

            <div className="field">
              <label htmlFor="s-batch">Batch</label>
              <input
                id="s-batch"
                type="number"
                value={single.batch}
                onChange={(e) =>
                  setSingle({ ...single, batch: e.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="s-email">College email</label>
            <input
              id="s-email"
              type="email"
              value={single.email}
              onChange={(e) => setSingle({ ...single, email: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="s-branch">Branch</label>
            <select
              id="s-branch"
              value={single.branch}
              onChange={(e) => setSingle({ ...single, branch: e.target.value })}
            >
              {BRANCHES.map((branch) => (
                <option key={branch}>{branch}</option>
              ))}
            </select>
          </div>

          <button className="btn">Authorize</button>
        </form>
      </div>

      <div className="card">
        <div className="spread" style={{ marginBottom: "0.9rem" }}>
          <div className="tabs" style={{ maxWidth: "340px", margin: 0 }}>
            <button
              type="button"
              className={tab === "authorized" ? "on" : ""}
              onClick={() => setTab("authorized")}
            >
              Authorized ({authorized.length})
            </button>
            <button
              type="button"
              className={tab === "registered" ? "on" : ""}
              onClick={() => setTab("registered")}
            >
              Registered ({registered.length})
            </button>
          </div>

          <input
            style={{ maxWidth: "240px" }}
            placeholder="Search name, roll or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <Loading />
        ) : tab === "authorized" ? (
          authorized.length === 0 ? (
            <Empty>No authorized students yet. Upload a CSV above.</Empty>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Roll no</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Branch</th>
                    <th>Batch</th>
                    <th>Account</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {authorized.map((student) => (
                    <tr key={student.id}>
                      <td>{student.roll_no}</td>
                      <td>{student.name}</td>
                      <td>{student.email}</td>
                      <td>{student.branch}</td>
                      <td>{student.batch}</td>
                      <td>
                        {student.has_profile ? (
                          <span className="badge green">Profile done</span>
                        ) : student.has_registered ? (
                          <span className="badge amber">Registered</span>
                        ) : (
                          <span className="badge">Not registered</span>
                        )}
                      </td>
                      <td>
                        <button
                          className="btn ghost small"
                          onClick={() => removeStudent(student)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : registered.length === 0 ? (
          <Empty>No student has completed a profile yet.</Empty>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Roll no</th>
                  <th>Branch</th>
                  <th>10th</th>
                  <th>12th</th>
                  <th>CGPA</th>
                  <th>Backlogs</th>
                  <th>Eligible</th>
                  <th>Applied</th>
                  <th>Resume</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {registered.map((student) => (
                  <tr key={student.id}>
                    <td>{student.full_name}</td>
                    <td>{student.roll_no}</td>
                    <td>{student.branch}</td>
                    <td>{student.tenth_percentage}</td>
                    <td>{student.twelfth_percentage}</td>
                    <td>{student.cgpa}</td>
                    <td>{student.active_backlogs}</td>
                    <td>{student.eligible_count}</td>
                    <td>{student.application_count}</td>
                    <td>
                      {student.resume_url ? (
                        <a
                          href={fileUrl(student.resume_url)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          PDF
                        </a>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>{formatDay(student.registered_at)}</td>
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

export default Students;
