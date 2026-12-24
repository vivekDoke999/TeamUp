
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import {
  Bell,
  Check,
  Trash2,
  FolderKanban,
  Inbox as InboxIcon,
  AlertCircle,
} from "lucide-react";

interface Notification {
  id: number;
  user_id: number;
  project_id: number;
  task_id: number | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [processingId, setProcessingId] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchNotifications() {
      try {
        setLoading(true);
        setPageError("");

        const response = await api.get<Notification[]>("/notifications/me");

        if (!cancelled) {
          setNotifications(response.data);
          window.dispatchEvent(new Event("notifications-updated"));
        }
      } catch (error) {
        console.error("Unable to load notifications:", error);

        if (!cancelled) {
          setPageError("Unable to load notifications. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchNotifications();

    return () => {
      cancelled = true;
    };
  }, []);

  async function markAsRead(id: number) {
    try {
      setProcessingId(id);

      const response = await api.patch<Notification>(
        `/notifications/${id}/read`
      );

      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === id ? response.data : notification
        )
      );

      window.dispatchEvent(new Event("notifications-updated"));
    } catch (error) {
      console.error("Unable to mark notification as read:", error);
      setPageError("Unable to update notification. Please try again.");
    } finally {
      setProcessingId(null);
    }
  }

  async function deleteNotification(id: number) {
    try {
      setProcessingId(id);

      await api.delete(`/notifications/${id}`);

      setNotifications((previous) =>
        previous.filter((notification) => notification.id !== id)
      );

      window.dispatchEvent(new Event("notifications-updated"));
    } catch (error) {
      console.error("Unable to delete notification:", error);
      setPageError("Unable to delete notification. Please try again.");
    } finally {
      setProcessingId(null);
    }
  }

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  const filteredNotifications = notifications.filter((notification) => {
    if (filter === "unread") return !notification.is_read;
    return true;
  });

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <main className="min-h-screen bg-[#f8f9fb] px-6 py-8 md:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-[#9297a1]">
            Workspace / Inbox
          </p>

          <h1 className="text-2xl font-semibold tracking-tight text-[#20242c]">
            Inbox
          </h1>

          <p className="mt-2 text-sm text-[#777e89]">
            Stay updated on your projects and team activities.
          </p>
        </div>

        {/* Connected statistics bar */}
        <div className="mb-6 overflow-hidden rounded-lg border border-[#e8e9ec] bg-white">
          <div className="grid grid-cols-1 divide-y divide-[#e8e9ec] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm text-[#777e89]">
                  Total notifications
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#20242c]">
                  {notifications.length}
                </p>
              </div>
              <Bell size={18} className="shrink-0 text-[#9297a1]" />
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm text-[#777e89]">
                  Unread notifications
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#20242c]">
                  {unreadCount}
                </p>
              </div>
              <InboxIcon size={18} className="shrink-0 text-[#9297a1]" />
            </div>
          </div>
        </div>

        {/* Segmented filter tabs */}
        <div className="mb-5">
          <div className="inline-flex items-center gap-1 rounded-lg bg-[#eef0f2] p-1">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`rounded-md px-4 py-2 text-xs font-medium transition ${
                filter === "all"
                  ? "bg-white text-[#252a34] shadow-sm"
                  : "text-[#707784] hover:text-[#303540]"
              }`}
            >
              All
            </button>

            <button
              type="button"
              onClick={() => setFilter("unread")}
              className={`rounded-md px-4 py-2 text-xs font-medium transition ${
                filter === "unread"
                  ? "bg-white text-[#252a34] shadow-sm"
                  : "text-[#707784] hover:text-[#303540]"
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>
        </div>

        {pageError && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-100 bg-white p-4 text-sm text-red-600">
            <AlertCircle size={17} />
            {pageError}
          </div>
        )}

        {loading ? (
          <div className="rounded-lg border border-[#e8e9ec] bg-white p-10 text-center text-sm text-[#777e89]">
            Loading notifications...
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="rounded-lg border border-[#e8e9ec] bg-white px-6 py-14 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#f1f2f3]">
              <InboxIcon size={21} className="text-[#9297a1]" />
            </div>

            <h2 className="text-base font-semibold text-[#303540]">
              {filter === "unread"
                ? "No unread notifications"
                : "You're all caught up"}
            </h2>

            <p className="mt-2 text-sm text-[#9297a1]">
              New project updates and notifications will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-[#e8e9ec] bg-white">
            <div className="divide-y divide-[#eef0f2]">
              {filteredNotifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`flex flex-col gap-4 px-5 py-5 transition hover:bg-[#fafbfc] sm:flex-row sm:items-center sm:justify-between ${
                    !notification.is_read ? "bg-[#fbfcff]" : ""
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eef1f6] text-[#59677d]">
                      <FolderKanban size={17} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm text-[#303540]">
                        {notification.message}
                      </p>

                      <p className="mt-1 text-xs text-[#9297a1]">
                        {formatDate(notification.created_at)}
                      </p>

                      <Link
                        href={`/projects/${notification.project_id}`}
                        className="mt-2 inline-block text-xs font-medium text-[#59677d] hover:text-[#20242c]"
                      >
                        View project
                      </Link>
                    </div>

                    {!notification.is_read && (
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!notification.is_read && (
                      <button
                        type="button"
                        disabled={processingId === notification.id}
                        onClick={() => markAsRead(notification.id)}
                        className="flex items-center gap-1.5 rounded-md border border-[#e4e6ea] px-3 py-2 text-xs font-medium text-[#59616e] hover:bg-[#f0f1f3] disabled:opacity-50"
                      >
                        <Check size={14} />
                        Mark read
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={processingId === notification.id}
                      onClick={() => deleteNotification(notification.id)}
                      className="flex items-center gap-1.5 rounded-md border border-[#e4e6ea] px-3 py-2 text-xs font-medium text-[#777e89] hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
