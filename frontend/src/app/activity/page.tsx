
"use client";

import { useEffect, useMemo, useState } from "react";
import api from "@/lib/api";
import {
  Activity as ActivityIcon,
  Clock3,
  Search,
  FolderKanban,
} from "lucide-react";

interface Project {
  id: number;
  project_name: string;
  project_description: string;
  project_status: string;
  user_id: number;
}

interface ActivityItem {
  id: number;
  action: string;
  description: string;
  user_id: number;
  project_id: number;
  task_id: number | null;
  created_at: string;
}

interface Member {
  id: number;
  project_id: number;
  user_id: number;
  username: string;
  role: string;
  status: string;
}

interface CurrentUser {
  id: number;
  username: string;
  email: string;
}

interface FeedItem extends ActivityItem {
  project_name: string;
  username: string;
}

export default function ActivityPage() {
  const [activities, setActivities] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchActivity() {
      try {
        setLoading(true);
        setError("");

        const [projectsResponse, userResponse] = await Promise.all([
          api.get<Project[]>("/projects/"),
          api.get<CurrentUser>("/users/me"),
        ]);

        const projects = projectsResponse.data;
        const currentUser = userResponse.data;

        const projectActivities = await Promise.all(
          projects.map(async (project) => {
            const [activityResult, membersResult] =
              await Promise.allSettled([
                api.get<ActivityItem[]>(
                  `/activities/${project.id}`
                ),
                api.get<Member[]>(
                  `/projects/${project.id}/members`
                ),
              ]);

            if (activityResult.status === "rejected") {
              console.error(
                `Unable to load activity for project ${project.id}:`,
                activityResult.reason
              );

              return [];
            }

            const projectMembers =
              membersResult.status === "fulfilled"
                ? membersResult.value.data
                : [];

            return activityResult.value.data.map((activity) => {
              const member = projectMembers.find(
                (item) => item.user_id === activity.user_id
              );

              const username =
                activity.user_id === currentUser.id
                  ? currentUser.username
                  : member?.username ?? `User #${activity.user_id}`;

              return {
                ...activity,
                project_name: project.project_name,
                username,
              };
            });
          })
        );

        if (!cancelled) {
          const combinedActivities = projectActivities
            .flat()
            .sort(
              (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
            );

          setActivities(combinedActivities);
        }
      } catch (err) {
        console.error("Unable to load activity feed:", err);

        if (!cancelled) {
          setError(
            "Unable to load activity. Please refresh and try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchActivity();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredActivities = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return activities;

    return activities.filter(
      (item) =>
        item.description.toLowerCase().includes(query) ||
        item.username.toLowerCase().includes(query) ||
        item.project_name.toLowerCase().includes(query) ||
        item.action.toLowerCase().includes(query)
    );
  }, [activities, search]);

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#252932]">
      <main className="mx-auto max-w-6xl px-6 py-9 lg:px-10">
        {/* HEADER */}
        <div className="border-b border-[#e8e9ec] pb-7">
          <p className="text-xs font-medium text-[#9297a1]">
            ORGANIZATION / ACTIVITY
          </p>

          <h1 className="mt-3 text-[27px] font-semibold tracking-[-0.8px]">
            Activity
          </h1>

          <p className="mt-2 text-sm text-[#858b96]">
            Stay up to date with what&apos;s happening across your projects.
          </p>
        </div>

        {/* SEARCH AND COUNT */}
        <div className="mt-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold">
              Recent activity
            </h2>

            <p className="mt-1 text-xs text-[#9297a1]">
              {activities.length} activity
              {activities.length === 1 ? "" : " entries"}
            </p>
          </div>

          <div className="relative w-full sm:max-w-[280px]">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9297a1]"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search activity..."
              className="h-10 w-full rounded-md border border-[#e5e7eb] bg-white pl-9 pr-3 text-sm outline-none transition focus:border-[#8a9bb9]"
            />
          </div>
        </div>

        {/* ACTIVITY LIST */}
        <div className="mt-6">
          {loading ? (
            <div className="rounded-lg border border-[#e8e9ec] bg-white py-16 text-center">
              <p className="text-sm text-[#858b96]">
                Loading activity...
              </p>
            </div>
          ) : error ? (
            <div className="rounded-lg border border-[#e8e9ec] bg-white py-16 text-center">
              <p className="text-sm text-red-600">{error}</p>

              <button
                onClick={() => window.location.reload()}
                className="mt-3 text-xs font-medium text-[#526b91] hover:underline"
              >
                Refresh page
              </button>
            </div>
          ) : filteredActivities.length === 0 ? (
            <div className="rounded-lg border border-[#e8e9ec] bg-white px-5 py-16 text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#f1f2f3]">
                {search ? (
                  <Search
                    size={19}
                    className="text-[#9297a1]"
                  />
                ) : (
                  <ActivityIcon
                    size={19}
                    className="text-[#9297a1]"
                  />
                )}
              </div>

              <h3 className="text-sm font-semibold">
                {search ? "No matching activity" : "No activity yet"}
              </h3>

              <p className="mt-1 text-xs text-[#9297a1]">
                {search
                  ? "Try searching with a different keyword."
                  : "Project updates will appear here as your team works."}
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-[#e8e9ec] bg-white">
              {filteredActivities.map((item, index) => (
                <div
                  key={`${item.project_id}-${item.id}`}
                  className={`flex gap-4 px-5 py-5 ${
                    index !== filteredActivities.length - 1
                      ? "border-b border-[#f0f0f2]"
                      : ""
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#edf0f4] text-[#526b91]">
                    <ActivityIcon size={16} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-6 text-[#424854]">
                      <span className="font-semibold text-[#252932]">
                        {item.username}
                      </span>{" "}
                      {item.description}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#9297a1]">
                      <span className="inline-flex items-center gap-1.5">
                        <FolderKanban size={13} />
                        {item.project_name}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 size={13} />
                        {new Date(item.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
