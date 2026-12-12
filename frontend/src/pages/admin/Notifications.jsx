import React, { useEffect, useState } from "react";

import { adminApi, adminDriveApi } from "../../api";
import { Alert, BRANCHES } from "../../components/Helpers";

const Notifications = () => {
  const [drives, setDrives] = useState([]);
  const [form, setForm] = useState({
    title: "",
    message: "",
    branch: "",
    batch: "",
    driveId: ""
  });

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");

  useEffect(() => {
    adminDriveApi
      .list()
      .then((data) => setDrives(data.drives || []))
      .catch((err) => setError(err.message));
  }, []);

  const set = (key) => (event) =>
    setForm((previous) => ({ ...previous, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSent("");
    setBusy(true);

    try {
      const payload = {
        title: form.title,
        message: form.message
      };

      // A drive filter targets exactly the students eligible for it and
      // overrides the branch/batch filters.
      if (form.driveId) {
        payload.driveId = form.driveId;
      } else {
        if (form.branch) payload.branch = form.branch;
        if (form.batch) payload.batch = form.batch;
      }

      const data = await adminApi.broadcast(payload);

      setSent(`Notification sent to ${data.recipients} student(s).`);
      setForm({ title: "", message: "", branch: "", batch: "", driveId: "" });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="content">
      <div className="page-head">
        <h1>Send a notification</h1>
        <p className="muted">
          Goes straight to the students' notification panel in the portal.
        </p>
      </div>

      <Alert kind="error">{error}</Alert>
      <Alert kind="ok">{sent}</Alert>

      <form className="card" onSubmit={submit}>
        <div className="field">
          <label htmlFor="n-title">Title</label>
          <input id="n-title" value={form.title} onChange={set("title")} required />
        </div>

        <div className="field">
          <label htmlFor="n-message">Message</label>
          <textarea
            id="n-message"
            value={form.message}
            onChange={set("message")}
            required
          />
        </div>

        <h3>Who should receive it</h3>

        <div className="field">
          <label htmlFor="n-drive">Students eligible for a drive</label>
          <select id="n-drive" value={form.driveId} onChange={set("driveId")}>
            <option value="">Not drive-specific</option>
            {drives.map((drive) => (
              <option key={drive.id} value={drive.id}>
                {drive.company_name} — {drive.job_role}
              </option>
            ))}
          </select>
        </div>

        <div className="grid-2">
          <div className="field">
            <label htmlFor="n-branch">Branch</label>
            <select
              id="n-branch"
              value={form.branch}
              onChange={set("branch")}
              disabled={Boolean(form.driveId)}
            >
              <option value="">All branches</option>
              {BRANCHES.map((branch) => (
                <option key={branch}>{branch}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="n-batch">Batch</label>
            <input
              id="n-batch"
              type="number"
              placeholder="All batches"
              value={form.batch}
              onChange={set("batch")}
              disabled={Boolean(form.driveId)}
            />
          </div>
        </div>

        <button className="btn" disabled={busy}>
          {busy ? "Sending…" : "Send notification"}
        </button>
      </form>
    </div>
  );
};

export default Notifications;
