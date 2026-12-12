import React from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

const steps = [
  { icon: "✓", title: "Authorized list", sub: "Admin uploads eligible students" },
  { icon: "↗", title: "Register & profile", sub: "Sign up and complete placement profile" },
  { icon: "⌕", title: "Drive created", sub: "Admin posts a placement drive" },
  { icon: "✓", title: "Eligibility check", sub: "System filters students automatically" },
  { icon: "★", title: "View JD & apply", sub: "Dashboard and notifications updated" },
];

const features = [
  { icon: "✓", title: "Everything in one place", sub: "Drives, eligibility and placement data." },
  { icon: "↗", title: "Real-time notifications", sub: "Students hear about drives they qualify for." },
  { icon: "◆", title: "Built for every role", sub: "Students and placement administrators." },
];

const css = `
.cpms-landing {
  --navy: #0b1220;
  --blue: #1F4E79;
  --blue-soft: #E8F0F7;
  --muted: #64748b;
  --line: #e8edf5;
  --green: #16a34a;
  --green-soft: #e6f9ee;
  min-height: 100vh;
  display: flex;
  align-items: center;
  padding: 3rem 1.5rem;
  background:
    radial-gradient(900px 500px at 85% 10%, #EEF4F9 0%, transparent 60%),
    #fbfcff;
  color: var(--navy);
  font-family: "Inter", "Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif;
}
.cpms-landing * { box-sizing: border-box; }
.cpms-wrap {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 4rem;
  align-items: center;
}
.cpms-pill {
  display: inline-flex; align-items: center; gap: .5rem;
  padding: .45rem .9rem;
  border-radius: 999px;
  background: #fff;
  border: 1px solid var(--line);
  box-shadow: 0 4px 14px rgba(31, 78, 121, .08);
  color: var(--blue);
  font-size: .75rem; font-weight: 700; letter-spacing: .08em;
}
.cpms-pill i { width: 8px; height: 8px; border-radius: 50%; background: var(--blue); }
.cpms-landing h1 {
  margin: 1.2rem 0 1rem;
  font-size: clamp(2.2rem, 4.6vw, 3.6rem);
  line-height: 1.08;
  font-weight: 800;
  letter-spacing: -0.03em;
}
.cpms-landing h1 span { color: var(--blue); }
.cpms-lead {
  max-width: 540px;
  margin: 0 0 1.6rem;
  color: var(--muted);
  font-size: 1.05rem;
  line-height: 1.75;
}
.cpms-features { display: grid; gap: 1rem; margin: 0 0 2rem; padding: 0; list-style: none; }
.cpms-features li { display: flex; align-items: center; gap: .9rem; }
.cpms-ico {
  flex: none;
  width: 44px; height: 44px;
  display: grid; place-items: center;
  border-radius: 12px;
  background: var(--blue-soft);
  border: 1px solid #D3E2EF;
  color: var(--blue);
  font-size: 1.05rem; font-weight: 700;
}
.cpms-features b { display: block; font-size: .98rem; }
.cpms-features small { color: var(--muted); font-size: .85rem; }

.cpms-actions { display: flex; flex-wrap: wrap; gap: .8rem; }
.cpms-btn {
  display: inline-flex; align-items: center; justify-content: center;
  padding: .8rem 1.6rem;
  border-radius: 12px;
  font-weight: 600; font-size: .95rem;
  text-decoration: none;
  border: 1px solid var(--blue);
  background: var(--blue); color: #fff;
  box-shadow: 0 8px 20px rgba(31, 78, 121, .28);
  transition: transform .15s ease, box-shadow .15s ease, background .15s ease;
}
.cpms-btn:hover { transform: translateY(-1px); background: #173D5F; }
.cpms-btn.ghost {
  background: #fff; color: var(--blue);
  border-color: #BCD2E6; box-shadow: none;
}
.cpms-btn.ghost:hover { background: var(--blue-soft); }
.cpms-btn:focus-visible { outline: 3px solid #7FA6C9; outline-offset: 2px; }
.cpms-note { margin: 1.2rem 0 0; max-width: 520px; font-size: .85rem; color: var(--muted); line-height: 1.6; }

/* Right-hand journey card */
.cpms-visual { position: relative; padding: 1.5rem 0; }
.cpms-card {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 28px;
  padding: 1.6rem;
  box-shadow: 0 30px 60px rgba(31, 78, 121, .10);
}
.cpms-card-head {
  display: flex; justify-content: space-between; align-items: flex-start;
  padding-bottom: 1rem; margin-bottom: 1rem;
  border-bottom: 1px solid var(--line);
}
.cpms-card-head small { color: var(--muted); font-size: .72rem; font-weight: 700; letter-spacing: .12em; }
.cpms-card-head h3 { margin: .3rem 0 0; font-size: 1.3rem; letter-spacing: -0.01em; }
.cpms-live {
  display: inline-flex; align-items: center; gap: .4rem;
  padding: .3rem .7rem; border-radius: 999px;
  background: var(--green-soft); color: var(--green);
  font-size: .78rem; font-weight: 700;
}
.cpms-live i { width: 7px; height: 7px; border-radius: 50%; background: var(--green); }
.cpms-steps { display: grid; gap: .8rem; margin: 0; padding: 0; list-style: none; }
.cpms-step {
  display: flex; align-items: center; gap: .9rem;
  padding: .75rem .9rem;
  border: 1px solid var(--line);
  border-radius: 16px;
}
.cpms-step .cpms-ico { width: 40px; height: 40px; border-radius: 11px; }
.cpms-step b { display: block; font-size: .95rem; }
.cpms-step small { color: var(--muted); font-size: .8rem; }
.cpms-step:last-child .cpms-ico { background: #f1f3f8; border-color: var(--line); color: #7c8798; }

.cpms-float {
  position: absolute;
  display: flex; align-items: center; gap: .7rem;
  padding: .7rem 1rem;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 16px;
  box-shadow: 0 16px 36px rgba(31, 78, 121, .14);
}
.cpms-float b { display: block; font-size: .85rem; }
.cpms-float small { color: var(--muted); font-size: .7rem; }
.cpms-float.top { top: 0; left: -28px; }
.cpms-float.bottom { bottom: 0; right: -20px; }
.cpms-float .cpms-ico { width: 36px; height: 36px; border-radius: 10px; }
.cpms-float.bottom .cpms-ico { background: var(--green-soft); border-color: #c8f0d8; color: var(--green); }

@media (max-width: 900px) {
  .cpms-landing { padding: 2rem 1.1rem; align-items: flex-start; }
  .cpms-wrap { grid-template-columns: 1fr; gap: 2.5rem; }
  .cpms-float.top { left: 8px; }
  .cpms-float.bottom { right: 8px; }
}
@media (max-width: 480px) {
  .cpms-float { display: none; }
  .cpms-btn { flex: 1 1 100%; }
}
`;

const Landing = () => {
  const { user } = useAuth();

  return (
    <div className="cpms-landing">
      <style>{css}</style>

      <div className="cpms-wrap">
        {/* Left: message + actions */}
        <div>
          <span className="cpms-pill">
            <i /> MM(DU) MULLANA
          </span>

          <h1>
            College Placement <span>Management System</span>
          </h1>

          <p className="cpms-lead">
            One portal for placement drives, eligibility and notifications —
            replacing scattered spreadsheets, WhatsApp forwards and manual
            eligibility checks.
          </p>

          <ul className="cpms-features">
            {features.map((f) => (
              <li key={f.title}>
                <span className="cpms-ico">{f.icon}</span>
                <span>
                  <b>{f.title}</b>
                  <small>{f.sub}</small>
                </span>
              </li>
            ))}
          </ul>

          <div className="cpms-actions">
            {user ? (
              <Link
                className="cpms-btn"
                to={user.role === "ADMIN" ? "/admin" : "/student"}
              >
                Go to dashboard
              </Link>
            ) : (
              <>
                <Link className="cpms-btn" to="/login">
                  Sign in
                </Link>
                <Link className="cpms-btn ghost" to="/login?mode=register">
                  Register
                </Link>
              </>
            )}
          </div>

          <p className="cpms-note">
            Students can register only if the placement department has already
            authorized their college email address.
          </p>
        </div>

        {/* Right: placement journey card */}
        <div className="cpms-visual" aria-hidden="true">
          <div className="cpms-float top">
            <span className="cpms-ico">✓</span>
            <span>
              <b>Eligibility</b>
              <small>Checked automatically</small>
            </span>
          </div>

          <div className="cpms-card">
            <div className="cpms-card-head">
              <div>
                <small>CPMS PLATFORM</small>
                <h3>Placement Journey</h3>
              </div>
              <span className="cpms-live">
                <i /> Live
              </span>
            </div>

            <ul className="cpms-steps">
              {steps.map((s) => (
                <li className="cpms-step" key={s.title}>
                  <span className="cpms-ico">{s.icon}</span>
                  <span>
                    <b>{s.title}</b>
                    <small>{s.sub}</small>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="cpms-float bottom">
            <span className="cpms-ico">↗</span>
            <span>
              <b>Instant alerts</b>
              <small>New drives, right away</small>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;
