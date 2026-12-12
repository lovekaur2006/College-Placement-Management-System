import React, { useCallback, useEffect, useState } from "react";

import { studentApi, fileUrl } from "../../api";
import { Alert, Empty, Loading, formatDate } from "../../components/Helpers";

const Drives = () => {
  const [drives, setDrives] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [applying, setApplying] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await studentApi.drives(showAll);
      setDrives(data.drives || []);
    } catch (err) {
      setError(err.message);
      setDrives([]);
    } finally {
      setLoading(false);
    }
  }, [showAll]);

  useEffect(() => {
    load();
  }, [load]);

  const apply = async (drive) => {
    setApplying(drive.id);
    setMessage("");
    setError("");

    try {
      const data = await studentApi.apply(drive.id);

      // The portal records the click, the company's own form collects
      // the actual application.
      if (data.google_form_link) {
        window.open(data.google_form_link, "_blank", "noopener,noreferrer");
        setMessage(
          `Applied to ${drive.company_name}. Finish the company form in the new tab.`
        );
      } else {
        setMessage(
          `Applied to ${drive.company_name}. No company form was attached to this drive.`
        );
      }

      await load();
    } catch (err) {
      if (err.status === 409 && err.data?.google_form_link) {
        window.open(err.data.google_form_link, "_blank", "noopener,noreferrer");
      }
      setError(err.message);
    } finally {
      setApplying(null);
    }
  };

  return (
    <div className="content">
      <div className="page-head spread">
        <div>
          <h1>Placement drives</h1>
          <p className="muted">
            {showAll
              ? "Every drive on campus. Ones you don't qualify for are marked."
              : "Drives you are eligible for, based on your branch and marks."}
          </p>
        </div>

        <button className="btn ghost" onClick={() => setShowAll((v) => !v)}>
          {showAll ? "Show eligible only" : "Show all drives"}
        </button>
      </div>

      <Alert kind="error">{error}</Alert>
      <Alert kind="ok">{message}</Alert>

      {loading ? (
        <Loading />
      ) : drives.length === 0 ? (
        <Empty>
          No drives to show. If your profile is incomplete, eligibility cannot
          be calculated.
        </Empty>
      ) : (
        <div className="drive-list">
          {drives.map((drive) => (
            <article className="drive" key={drive.id}>
              <div className="spread">
                <div>
                  <h3>{drive.company_name}</h3>
                  <div className="muted">{drive.job_role}</div>
                </div>

                <div className="row">
                  <span
                    className={`badge ${
                      drive.status === "ACTIVE" ? "green" : "red"
                    }`}
                  >
                    {drive.status}
                  </span>
                  {!drive.is_eligible && (
                    <span className="badge red">Not eligible</span>
                  )}
                  {drive.has_applied && (
                    <span className="badge blue">Applied</span>
                  )}
                </div>
              </div>

              <div className="meta">
                <span>
                  <strong>{drive.package_lpa}</strong> LPA
                </span>
                <span>{drive.location || "Campus"}</span>
                <span>Deadline: {formatDate(drive.deadline)}</span>
                {drive.branches?.length > 0 && (
                  <span>Branches: {drive.branches.join(", ")}</span>
                )}
              </div>

              {drive.description && <p className="small">{drive.description}</p>}

              <div className="row">
                {drive.jd_url && (
                  <a
                    className="btn ghost small"
                    href={fileUrl(drive.jd_url)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View JD (PDF)
                  </a>
                )}

                <button
                  className="btn small"
                  disabled={
                    !drive.is_eligible ||
                    drive.has_applied ||
                    drive.is_open === false ||
                    applying === drive.id
                  }
                  onClick={() => apply(drive)}
                >
                  {drive.has_applied
                    ? "Already applied"
                    : applying === drive.id
                    ? "Applying…"
                    : drive.is_open === false
                    ? "Closed"
                    : "Apply"}
                </button>
              </div>

              <div className="criteria">
                Eligibility: 10th ≥ {drive.min_tenth}% · 12th ≥{" "}
                {drive.min_twelfth}% · CGPA ≥ {drive.min_cgpa} · backlogs ≤{" "}
                {drive.max_backlogs}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default Drives;
