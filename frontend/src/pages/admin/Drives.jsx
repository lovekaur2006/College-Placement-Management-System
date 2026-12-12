import React, { useCallback, useEffect, useState } from "react";

import { adminDriveApi, fileUrl } from "../../api";
import {
  Alert,
  Empty,
  Loading,
  BRANCHES,
  formatDate
} from "../../components/Helpers";

const EMPTY = {
  company_name: "",
  job_role: "",
  package_lpa: "",
  location: "",
  google_form_link: "",
  description: "",
  min_tenth: 0,
  min_twelfth: 0,
  min_cgpa: 0,
  max_backlogs: 0,
  deadline: ""
};

const Drives = () => {
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState(EMPTY);
  const [branches, setBranches] = useState(["CSE"]);
  const [jdFile, setJdFile] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [eligible, setEligible] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminDriveApi.list();
      setDrives(data.drives || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const set = (key) => (event) =>
    setForm((previous) => ({ ...previous, [key]: event.target.value }));

  const toggleBranch = (branch) =>
    setBranches((previous) =>
      previous.includes(branch)
        ? previous.filter((item) => item !== branch)
        : [...previous, branch]
    );

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setMessage("");

    if (branches.length === 0) {
      setError("Select at least one eligible branch.");
      return;
    }

    setBusy(true);

    try {
      const data = await adminDriveApi.create({ ...form, branches }, jdFile);

      setMessage(
        `Drive created. ${data.eligibleStudents} student(s) matched and have been notified.`
      );

      setForm(EMPTY);
      setBranches(["CSE"]);
      setJdFile(null);
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (drive) => {
    try {
      await adminDriveApi.setStatus(
        drive.id,
        drive.status === "ACTIVE" ? "CLOSED" : "ACTIVE"
      );
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (drive) => {
    if (
      !window.confirm(
        `Delete the ${drive.company_name} drive? Its eligibility records and applications go with it.`
      )
    ) {
      return;
    }

    try {
      await adminDriveApi.remove(drive.id);
      setMessage("Drive deleted.");
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const viewEligible = async (drive) => {
    setError("");
    try {
      const data = await adminDriveApi.eligibleStudents(drive.id);
      setEligible({ drive, students: data.students || [] });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="content stack">
      <div className="page-head spread">
        <div>
          <h1>Placement drives</h1>
          <p className="muted">
            Eligible students are matched and notified automatically when a
            drive is created.
          </p>
        </div>

        <button className="btn" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "New drive"}
        </button>
      </div>

      <Alert kind="error">{error}</Alert>
      <Alert kind="ok">{message}</Alert>

      {showForm && (
        <form className="card" onSubmit={submit}>
          <h2>New placement drive</h2>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="company">Company name</label>
              <input id="company" value={form.company_name} onChange={set("company_name")} required />
            </div>

            <div className="field">
              <label htmlFor="role">Job role</label>
              <input id="role" value={form.job_role} onChange={set("job_role")} required />
            </div>

            <div className="field">
              <label htmlFor="package">Package (LPA)</label>
              <input
                id="package"
                type="number"
                step="0.01"
                min="0"
                value={form.package_lpa}
                onChange={set("package_lpa")}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="location">Location</label>
              <input id="location" value={form.location} onChange={set("location")} />
            </div>

            <div className="field">
              <label htmlFor="deadline">Application deadline</label>
              <input
                id="deadline"
                type="datetime-local"
                value={form.deadline}
                onChange={set("deadline")}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="form-link">Company Google Form link</label>
              <input
                id="form-link"
                type="url"
                placeholder="https://forms.gle/…"
                value={form.google_form_link}
                onChange={set("google_form_link")}
              />
            </div>
          </div>

          <div className="field">
            <label>Eligible branches</label>
            <div className="checks">
              {BRANCHES.map((branch) => (
                <label
                  key={branch}
                  className={`check ${branches.includes(branch) ? "on" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={branches.includes(branch)}
                    onChange={() => toggleBranch(branch)}
                  />
                  {branch}
                </label>
              ))}
            </div>
          </div>

          <div className="grid-2">
            <div className="field">
              <label htmlFor="min10">Minimum 10th %</label>
              <input id="min10" type="number" step="0.01" min="0" max="100" value={form.min_tenth} onChange={set("min_tenth")} />
            </div>

            <div className="field">
              <label htmlFor="min12">Minimum 12th %</label>
              <input id="min12" type="number" step="0.01" min="0" max="100" value={form.min_twelfth} onChange={set("min_twelfth")} />
            </div>

            <div className="field">
              <label htmlFor="mincgpa">Minimum CGPA</label>
              <input id="mincgpa" type="number" step="0.01" min="0" max="10" value={form.min_cgpa} onChange={set("min_cgpa")} />
            </div>

            <div className="field">
              <label htmlFor="maxback">Maximum active backlogs</label>
              <input id="maxback" type="number" min="0" value={form.max_backlogs} onChange={set("max_backlogs")} />
            </div>
          </div>

          <div className="field">
            <label htmlFor="desc">Short description (optional)</label>
            <textarea id="desc" value={form.description} onChange={set("description")} />
          </div>

          <div className="field">
            <label htmlFor="jd">Job description PDF</label>
            <input
              id="jd"
              type="file"
              accept="application/pdf"
              onChange={(e) => setJdFile(e.target.files[0])}
            />
          </div>

          <button className="btn" disabled={busy}>
            {busy ? "Creating…" : "Create drive"}
          </button>
        </form>
      )}

      {eligible && (
        <div className="card">
          <div className="spread">
            <h2 style={{ margin: 0 }}>
              Eligible students — {eligible.drive.company_name}
            </h2>
            <button className="btn ghost small" onClick={() => setEligible(null)}>
              Close
            </button>
          </div>

          {eligible.students.length === 0 ? (
            <p className="muted small" style={{ marginTop: "0.8rem" }}>
              No student matches this drive's criteria yet.
            </p>
          ) : (
            <div className="table-wrap" style={{ marginTop: "0.8rem" }}>
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Roll no</th>
                    <th>Branch</th>
                    <th>CGPA</th>
                    <th>Email</th>
                    <th>Applied</th>
                    <th>Resume</th>
                  </tr>
                </thead>
                <tbody>
                  {eligible.students.map((student) => (
                    <tr key={student.id}>
                      <td>{student.full_name}</td>
                      <td>{student.roll_no}</td>
                      <td>{student.branch}</td>
                      <td>{student.cgpa}</td>
                      <td>{student.email}</td>
                      <td>
                        {student.application_status ? (
                          <span className="badge green">Yes</span>
                        ) : (
                          <span className="badge">No</span>
                        )}
                      </td>
                      <td>
                        {student.resume_url ? (
                          <a href={fileUrl(student.resume_url)} target="_blank" rel="noreferrer">
                            PDF
                          </a>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <Loading />
      ) : drives.length === 0 ? (
        <Empty>No drives created yet.</Empty>
      ) : (
        <div className="drive-list">
          {drives.map((drive) => (
            <article className="drive" key={drive.id}>
              <div className="spread">
                <div>
                  <h3>{drive.company_name}</h3>
                  <div className="muted">{drive.job_role}</div>
                </div>
                <span
                  className={`badge ${drive.status === "ACTIVE" ? "green" : "red"}`}
                >
                  {drive.status}
                </span>
              </div>

              <div className="meta">
                <span>
                  <strong>{drive.package_lpa}</strong> LPA
                </span>
                <span>{drive.location || "Campus"}</span>
                <span>Deadline: {formatDate(drive.deadline)}</span>
                <span>{drive.eligible_count} eligible</span>
                <span>{drive.applied_count} applied</span>
                {drive.branches?.length > 0 && (
                  <span>{drive.branches.join(", ")}</span>
                )}
              </div>

              <div className="row">
                <button className="btn ghost small" onClick={() => viewEligible(drive)}>
                  Eligible students
                </button>

                {drive.jd_url && (
                  <a className="btn ghost small" href={fileUrl(drive.jd_url)} target="_blank" rel="noreferrer">
                    View JD
                  </a>
                )}

                <button className="btn ghost small" onClick={() => toggleStatus(drive)}>
                  {drive.status === "ACTIVE" ? "Close drive" : "Reopen drive"}
                </button>

                <button className="btn danger small" onClick={() => remove(drive)}>
                  Delete
                </button>
              </div>

              <div className="criteria">
                10th ≥ {drive.min_tenth}% · 12th ≥ {drive.min_twelfth}% · CGPA ≥{" "}
                {drive.min_cgpa} · backlogs ≤ {drive.max_backlogs}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default Drives;
