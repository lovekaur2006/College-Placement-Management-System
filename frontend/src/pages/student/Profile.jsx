import React, { useEffect, useState } from "react";

import { profileApi } from "../../api";
import { useAuth } from "../../context/AuthContext";
import { Alert, Loading, BRANCHES, COURSES } from "../../components/Helpers";

const EMPTY = {
  full_name: "",
  roll_no: "",
  course: "B.Tech",
  branch: "CSE",
  batch: new Date().getFullYear() + 1,
  tenth_percentage: "",
  twelfth_percentage: "",
  cgpa: "",
  active_backlogs: 0,
  phone_number: ""
};

const Profile = () => {
  const { refresh } = useAuth();

  const [form, setForm] = useState(EMPTY);
  const [exists, setExists] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    profileApi
      .get()
      .then((data) => {
        setExists(true);
        setForm({
          full_name: data.profile.full_name ?? "",
          roll_no: data.profile.roll_no ?? "",
          course: data.profile.course ?? "B.Tech",
          branch: data.profile.branch ?? "CSE",
          batch: data.profile.batch ?? EMPTY.batch,
          tenth_percentage: data.profile.tenth_percentage ?? "",
          twelfth_percentage: data.profile.twelfth_percentage ?? "",
          cgpa: data.profile.cgpa ?? "",
          active_backlogs: data.profile.active_backlogs ?? 0,
          phone_number: data.profile.phone_number ?? ""
        });
      })
      .catch((err) => {
        // 404 simply means the profile has not been created yet.
        if (err.status !== 404) setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  const set = (key) => (event) =>
    setForm((previous) => ({ ...previous, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);

    try {
      const payload = {
        ...form,
        tenth_percentage: Number(form.tenth_percentage),
        twelfth_percentage: Number(form.twelfth_percentage),
        cgpa: Number(form.cgpa),
        active_backlogs: Number(form.active_backlogs) || 0,
        batch: Number(form.batch)
      };

      if (exists) {
        await profileApi.update(payload);
      } else {
        await profileApi.create(payload);
        setExists(true);
      }

      await refresh();

      setSuccess(
        "Profile saved. Your eligibility has been recalculated against every open drive."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="content"><Loading /></div>;

  return (
    <div className="content">
      <div className="page-head">
        <h1>My placement profile</h1>
        <p className="muted">
          These numbers decide which drives you qualify for, so keep them
          accurate and current.
        </p>
      </div>

      <Alert kind="error">{error}</Alert>
      <Alert kind="ok">{success}</Alert>

      <form className="card" onSubmit={submit}>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="full_name">Full name</label>
            <input id="full_name" value={form.full_name} onChange={set("full_name")} required />
          </div>

          <div className="field">
            <label htmlFor="roll_no">Roll number</label>
            <input id="roll_no" value={form.roll_no} onChange={set("roll_no")} required />
          </div>

          <div className="field">
            <label htmlFor="course">Course</label>
            <select id="course" value={form.course} onChange={set("course")}>
              {COURSES.map((course) => (
                <option key={course}>{course}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="branch">Branch</label>
            <select id="branch" value={form.branch} onChange={set("branch")}>
              {BRANCHES.map((branch) => (
                <option key={branch}>{branch}</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="batch">Passing year</label>
            <input
              id="batch"
              type="number"
              min="2000"
              max="2100"
              value={form.batch}
              onChange={set("batch")}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="phone_number">Phone number</label>
            <input
              id="phone_number"
              value={form.phone_number}
              onChange={set("phone_number")}
            />
          </div>

          <div className="field">
            <label htmlFor="tenth">10th percentage</label>
            <input
              id="tenth"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={form.tenth_percentage}
              onChange={set("tenth_percentage")}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="twelfth">12th percentage</label>
            <input
              id="twelfth"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={form.twelfth_percentage}
              onChange={set("twelfth_percentage")}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="cgpa">Current CGPA (out of 10)</label>
            <input
              id="cgpa"
              type="number"
              step="0.01"
              min="0"
              max="10"
              value={form.cgpa}
              onChange={set("cgpa")}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="backlogs">Active backlogs</label>
            <input
              id="backlogs"
              type="number"
              min="0"
              value={form.active_backlogs}
              onChange={set("active_backlogs")}
            />
          </div>
        </div>

        <button className="btn" disabled={busy}>
          {busy ? "Saving…" : exists ? "Update profile" : "Create profile"}
        </button>
      </form>
    </div>
  );
};

export default Profile;
