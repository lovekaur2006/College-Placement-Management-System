import React from "react";

/**
 * Placeholder for features that are designed but have no backend or
 * database behind them yet. Shown instead of a broken page.
 */
const ComingSoon = ({ title, note }) => (
  <div className="content">
    <div className="card empty">
      <span className="badge amber">Coming soon</span>
      <h2 style={{ marginTop: "0.8rem" }}>{title}</h2>
      <p className="muted" style={{ maxWidth: "46ch", margin: "0 auto" }}>
        {note ||
          "This module is planned for a later phase of the project. It is not part of the current release."}
      </p>
    </div>
  </div>
);

export default ComingSoon;
