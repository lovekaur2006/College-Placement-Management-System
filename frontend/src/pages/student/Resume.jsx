import React, { useEffect, useState } from "react";

import { profileApi, fileUrl } from "../../api";
import { Alert, Loading } from "../../components/Helpers";

const Resume = () => {
  const [resumeUrl, setResumeUrl] = useState(null);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    profileApi
      .get()
      .then((data) => setResumeUrl(data.profile.resume_url))
      .catch((err) => {
        if (err.status === 404) {
          setError("Create your placement profile before uploading a resume.");
        } else {
          setError(err.message);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const upload = async (event) => {
    event.preventDefault();

    if (!file) {
      setError("Choose a PDF file first.");
      return;
    }

    setError("");
    setMessage("");
    setBusy(true);

    try {
      const data = await profileApi.uploadResume(file);
      setResumeUrl(data.resume_url);
      setFile(null);
      event.target.reset();
      setMessage("Resume uploaded.");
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
        <h1>Resume</h1>
        <p className="muted">
          One PDF, up to 5 MB. Uploading a new file replaces the old one.
        </p>
      </div>

      <Alert kind="error">{error}</Alert>
      <Alert kind="ok">{message}</Alert>

      <div className="card stack">
        <div>
          <strong>Current resume:</strong>{" "}
          {resumeUrl ? (
            <a href={fileUrl(resumeUrl)} target="_blank" rel="noreferrer">
              Open PDF
            </a>
          ) : (
            <span className="muted">none uploaded</span>
          )}
        </div>

        <form onSubmit={upload}>
          <div className="field">
            <label htmlFor="resume">Choose a PDF</label>
            <input
              id="resume"
              type="file"
              accept="application/pdf"
              onChange={(e) => setFile(e.target.files[0])}
            />
          </div>

          <button className="btn" disabled={busy}>
            {busy ? "Uploading…" : "Upload resume"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Resume;
