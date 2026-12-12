import React from "react";

export const BRANCHES = ["CSE", "IT", "ECE", "EE", "ME", "CE"];

export const COURSES = ["B.Tech", "M.Tech", "BCA", "MCA", "BBA", "MBA"];

export const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

export const formatDay = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
};

export const STATUS_TONE = {
  APPLIED: "blue",
  SHORTLISTED: "amber",
  INTERVIEW: "amber",
  SELECTED: "green",
  REJECTED: "red",
  ACTIVE: "green",
  CLOSED: "red"
};

export const Alert = ({ kind = "info", children }) =>
  children ? <div className={`alert ${kind}`}>{children}</div> : null;

export const Empty = ({ children }) => <div className="empty">{children}</div>;

export const Loading = ({ label = "Loading…" }) => (
  <div className="empty">{label}</div>
);

export const Stat = ({ value, label }) => (
  <div className="card stat">
    <div className="value">{value ?? 0}</div>
    <div className="label">{label}</div>
  </div>
);
