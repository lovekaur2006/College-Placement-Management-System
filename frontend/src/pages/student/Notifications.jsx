import React, { useCallback, useEffect, useState } from "react";

import { notificationApi } from "../../api";
import { Alert, Empty, Loading, formatDate } from "../../components/Helpers";

const Notifications = () => {
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await notificationApi.list();
      setItems(data.notifications || []);
      setUnread(data.unreadCount || 0);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    // Update the UI first, then confirm with the server.
    setItems((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, is_read: true } : item
      )
    );
    setUnread((count) => Math.max(0, count - 1));

    try {
      await notificationApi.markRead(id);
    } catch (err) {
      setError(err.message);
      load();
    }
  };

  const markAll = async () => {
    setItems((previous) => previous.map((item) => ({ ...item, is_read: true })));
    setUnread(0);

    try {
      await notificationApi.markAllRead();
    } catch (err) {
      setError(err.message);
      load();
    }
  };

  return (
    <div className="content">
      <div className="page-head spread">
        <div>
          <h1>Notifications</h1>
          <p className="muted">
            {unread > 0 ? `${unread} unread` : "You are all caught up."}
          </p>
        </div>

        {unread > 0 && (
          <button className="btn ghost" onClick={markAll}>
            Mark all as read
          </button>
        )}
      </div>

      <Alert kind="error">{error}</Alert>

      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <Empty>No notifications yet.</Empty>
      ) : (
        <div className="card stack">
          {items.map((item) => (
            <div
              key={item.id}
              className={`notice ${item.is_read ? "" : "unread"}`}
            >
              <div className="spread">
                <strong>{item.title}</strong>
                <span className="small muted">{formatDate(item.created_at)}</span>
              </div>
              <div className="small">{item.message}</div>
              {!item.is_read && (
                <button
                  className="btn ghost small"
                  style={{ marginTop: "0.5rem" }}
                  onClick={() => markRead(item.id)}
                >
                  Mark as read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
