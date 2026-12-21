
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import {
  Search,
  CheckSquare,
  Clock,
  Circle,
  ArrowRight,
  AlertCircle,
} from "lucide-react";

interface Project {
  id: number;
  project_name: string;
}

interface Task {
  id: number;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  project_id: number;
  assigned_to: number | null;
}

interface MyTask extends Task {
  project_name: string;
}

const filters = ["All", "todo", "in_progress", "completed"];

function getStatusLabel(status: string) {
  const normalized = status.toLowerCase().replace(/[_-]/g, " ");

  if (normalized === "todo") return "To do";
  if (normalized === "in progress") return "In progress";
  if (normalized === "completed") return "Completed";

  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function getStatusStyle(status: string) {
  const normalized = status.toLowerCase().replace(/[_-]/g, " ");

  if (normalized === "completed") {
    return "bg-emerald-50 text-emerald-700";
  }

  if (normalized === "in progress") {
    return "bg-blue-50 text-blue-700";
  }

  return "bg-amber-50 text-amber-700";
}

export default function MyTasksPage() {
  const [tasks, setTasks] = useState<MyTask[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchMyTasks() {
      try {
        setLoading(true);
        setPageError("");

        const [user, projectResponse] = await Promise.all([
          getCurrentUser(),
          api.get<Project[]>("/projects/"),
        ]);

        const projects = projectResponse.data;

        const taskResponses = await Promise.all(
          projects.map(async (project) => {
            const response = await api.get<Task[]>(
              `/tasks/${project.id}`
            );

            return response.data
              .filter((task) => task.assigned_to === user.id)
              .map((task) => ({
                ...task,
                project_name: project.project_name,
              }));
          })
        );

        if (!cancelled) {
          setTasks(taskResponses.flat());
        }
      } catch (error) {
        console.error("Unable to load my tasks:", error);

        if (!cancelled) {
          setPageError("Unable to load your tasks. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchMyTasks();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      const matchesSearch =
        task.title.toLowerCase().includes(search.toLowerCase()) ||
        task.project_name.toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "All" ||
        task.status.toLowerCase().replace(/[\s-]/g, "_") === filter;

      return matchesSearch && matchesFilter;
    });
  }, [tasks, search, filter]);

  const completedCount = tasks.filter(
    (task) => task.status.toLowerCase() === "completed"
  ).length;

  return (
    <main className="min-h-screen bg-[#f8f9fb] px-6 py-8 md:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-[#9297a1]">
            Workspace / Tasks
          </p>

          <h1 className="text-2xl font-semibold tracking-tight text-[#20242c]">
            My Tasks
          </h1>

          <p className="mt-2 text-sm text-[#777e89]">
            Manage the tasks assigned to you across your projects.
          </p>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-[#e8e9ec] bg-white p-5">
            <div className="flex items-center gap-2 text-sm text-[#777e89]">
              <CheckSquare size={16} />
              Total assigned tasks
            </div>
            <p className="mt-3 text-2xl font-semibold text-[#20242c]">
              {tasks.length}
            </p>
          </div>

          <div className="rounded-lg border border-[#e8e9ec] bg-white p-5">
            <div className="flex items-center gap-2 text-sm text-[#777e89]">
              <Clock size={16} />
              In progress
            </div>
            <p className="mt-3 text-2xl font-semibold text-[#20242c]">
              {tasks.filter((task) =>
                ["in progress", "in_progress"].includes(task.status.toLowerCase())
              ).length}
            </p>
          </div>

          <div className="rounded-lg border border-[#e8e9ec] bg-white p-5">
            <div className="flex items-center gap-2 text-sm text-[#777e89]">
              <Circle size={16} />
              Completed
            </div>
            <p className="mt-3 text-2xl font-semibold text-[#20242c]">
              {completedCount}
            </p>
          </div>
        </div>

        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9297a1]"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tasks or projects..."
              className="h-10 w-full rounded-md border border-[#e4e6ea] bg-white pl-9 pr-3 text-sm outline-none focus:border-[#aab2c0]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {filters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`rounded-md px-3 py-2 text-xs font-medium transition ${
                  filter === item
                    ? "bg-[#252a34] text-white"
                    : "border border-[#e4e6ea] bg-white text-[#707784] hover:bg-[#f0f1f3]"
                }`}
              >
                {item === "All" ? "All" : getStatusLabel(item)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="rounded-lg border border-[#e8e9ec] bg-white p-10 text-center text-sm text-[#777e89]">
            Loading your tasks...
          </div>
        ) : pageError ? (
          <div className="rounded-lg border border-red-100 bg-white p-8 text-center">
            <AlertCircle className="mx-auto mb-3 text-red-500" size={24} />
            <p className="text-sm text-red-600">{pageError}</p>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="rounded-lg border border-[#e8e9ec] bg-white px-6 py-14 text-center">
            <CheckSquare
              size={30}
              className="mx-auto mb-3 text-[#a0a4ad]"
            />
            <h2 className="text-base font-semibold text-[#303540]">
              {tasks.length === 0
                ? "No tasks assigned to you"
                : "No matching tasks"}
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-[#9297a1]">
              {tasks.length === 0
                ? "Tasks will appear here when a project member assigns them to your account."
                : "Try changing your search or status filter."}
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-[#e8e9ec] bg-white">
            <div className="divide-y divide-[#eef0f2]">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col gap-3 px-5 py-4 transition hover:bg-[#fafbfc] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-[#303540]">
                      {task.title}
                    </h3>

                    <p className="mt-1 text-xs text-[#9297a1]">
                      {task.project_name}
                    </p>

                    {task.description && (
                      <p className="mt-2 line-clamp-2 text-xs text-[#777e89]">
                        {task.description}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      className={`rounded-md px-2.5 py-1 text-xs font-medium ${getStatusStyle(task.status)}`}
                    >
                      {getStatusLabel(task.status)}
                    </span>

                    <Link
                      href={`/projects/${task.project_id}`}
                      className="flex items-center gap-1 text-xs font-medium text-[#555e6d] hover:text-[#20242c]"
                    >
                      View project
                      <ArrowRight size={14} />
                    </Link>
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
