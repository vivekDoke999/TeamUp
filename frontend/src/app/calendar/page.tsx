
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Circle,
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
  due_date: string | null;
}

interface CalendarTask extends Task {
  project_name: string;
}

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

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

function getPriorityStyle(priority: string) {
  switch (priority.toLowerCase()) {
    case "high":
      return "text-red-600";
    case "low":
      return "text-slate-500";
    default:
      return "text-amber-600";
  }
}

export default function CalendarPage() {
  const today = new Date();
  const todayKey = dateKey(today);

  const [tasks, setTasks] = useState<CalendarTask[]>([]);
  const [currentMonth, setCurrentMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchCalendarTasks() {
      try {
        setLoading(true);
        setPageError("");

        const projectResponse = await api.get<Project[]>("/projects/");
        const projects = projectResponse.data;

        const responses = await Promise.all(
          projects.map(async (project) => {
            const response = await api.get<Task[]>(
              `/tasks/${project.id}`
            );

            return response.data.map((task) => ({
              ...task,
              project_name: project.project_name,
            }));
          })
        );

        if (!cancelled) {
          setTasks(responses.flat());
        }
      } catch (error) {
        console.error("Unable to load calendar tasks:", error);

        if (!cancelled) {
          setPageError(
            "Unable to load calendar tasks. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchCalendarTasks();

    return () => {
      cancelled = true;
    };
  }, []);

  const tasksWithDueDates = useMemo(
    () => tasks.filter((task) => task.due_date),
    [tasks]
  );

  const tasksWithoutDueDates = useMemo(
    () => tasks.filter((task) => !task.due_date),
    [tasks]
  );

  const tasksByDate = useMemo(() => {
    const grouped: Record<string, CalendarTask[]> = {};

    tasksWithDueDates.forEach((task) => {
      const key = task.due_date!.slice(0, 10);

      if (!grouped[key]) {
        grouped[key] = [];
      }

      grouped[key].push(task);
    });

    return grouped;
  }, [tasksWithDueDates]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    // Monday-based calendar
    const startOffset = (firstDay.getDay() + 6) % 7;

    const days: Date[] = [];

    for (let i = 0; i < startOffset; i++) {
      days.push(
        new Date(year, month, 1 - startOffset + i)
      );
    }

    for (let day = 1; day <= lastDay.getDate(); day++) {
      days.push(new Date(year, month, day));
    }

    while (days.length % 7 !== 0) {
      const nextDay =
        days.length - startOffset - lastDay.getDate() + 1;

      days.push(new Date(year, month + 1, nextDay));
    }

    return days;
  }, [currentMonth]);

  const selectedTasks = tasksByDate[selectedDate] || [];

  const monthLabel = currentMonth.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const overdueCount = tasksWithDueDates.filter((task) => {
    const status = task.status.toLowerCase().replace(/[_-]/g, " ");

    return (
      task.due_date!.slice(0, 10) < todayKey &&
      status !== "completed"
    );
  }).length;

  function changeMonth(direction: number) {
    setCurrentMonth(
      (previous) =>
        new Date(
          previous.getFullYear(),
          previous.getMonth() + direction,
          1
        )
    );
  }

  function goToToday() {
    const now = new Date();

    setCurrentMonth(
      new Date(now.getFullYear(), now.getMonth(), 1)
    );

    setSelectedDate(dateKey(now));
  }

  function formatSelectedDate(date: string) {
    const [year, month, day] = date.split("-").map(Number);

    return new Date(year, month - 1, day).toLocaleDateString(
      "en-IN",
      {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f9fb] px-5 py-8 md:px-10">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-[#9297a1]">
            Organization / Calendar
          </p>

          <h1 className="text-2xl font-semibold tracking-tight text-[#20242c]">
            Calendar
          </h1>

          <p className="mt-2 text-sm text-[#777e89]">
            Track project deadlines and upcoming tasks.
          </p>
        </div>

        {/* Connected summary statistics */}
        <div className="mb-6 overflow-hidden rounded-lg border border-[#e8e9ec] bg-white">
          <div className="grid grid-cols-1 divide-y divide-[#e8e9ec] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm text-[#777e89]">
                  Scheduled tasks
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#20242c]">
                  {tasksWithDueDates.length}
                </p>
              </div>
              <CalendarDays size={18} className="shrink-0 text-[#9297a1]" />
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm text-[#777e89]">
                  Overdue tasks
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#20242c]">
                  {overdueCount}
                </p>
              </div>
              <AlertCircle size={18} className="shrink-0 text-[#9297a1]" />
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm text-[#777e89]">
                  No due date
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#20242c]">
                  {tasksWithoutDueDates.length}
                </p>
              </div>
              <Clock size={18} className="shrink-0 text-[#9297a1]" />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="rounded-lg border border-[#e8e9ec] bg-white p-12 text-center text-sm text-[#777e89]">
            Loading calendar...
          </div>
        ) : pageError ? (
          <div className="rounded-lg border border-red-100 bg-white p-8 text-center">
            <AlertCircle
              className="mx-auto mb-3 text-red-500"
              size={24}
            />
            <p className="text-sm text-red-600">{pageError}</p>
          </div>
        ) : (
          <>
            {/* Calendar */}
            <section className="overflow-hidden rounded-lg border border-[#e8e9ec] bg-white">
              {/* Month navigation */}
              <div className="flex flex-col gap-4 border-b border-[#eef0f2] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-[#252a34]">
                    {monthLabel}
                  </h2>

                  <p className="mt-1 text-xs text-[#9297a1]">
                    Select a date to view its tasks.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goToToday}
                    className="rounded-md border border-[#e4e6ea] px-3 py-2 text-xs font-medium text-[#555e6d] transition hover:bg-[#f5f6f7]"
                  >
                    Today
                  </button>

                  <button
                    type="button"
                    onClick={() => changeMonth(-1)}
                    aria-label="Previous month"
                    className="rounded-md border border-[#e4e6ea] p-2 text-[#555e6d] hover:bg-[#f5f6f7]"
                  >
                    <ChevronLeft size={17} />
                  </button>

                  <button
                    type="button"
                    onClick={() => changeMonth(1)}
                    aria-label="Next month"
                    className="rounded-md border border-[#e4e6ea] p-2 text-[#555e6d] hover:bg-[#f5f6f7]"
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              </div>

              {/* Weekday headings */}
              <div className="grid grid-cols-7 border-b border-[#eef0f2] bg-[#fafbfc]">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(
                  (day) => (
                    <div
                      key={day}
                      className="py-3 text-center text-xs font-medium text-[#9297a1]"
                    >
                      {day}
                    </div>
                  )
                )}
              </div>

              {/* Calendar grid */}
              <div className="grid grid-cols-7">
                {calendarDays.map((date) => {
                  const key = dateKey(date);
                  const isCurrentMonth =
                    date.getMonth() === currentMonth.getMonth();

                  const isToday = key === todayKey;
                  const isSelected = key === selectedDate;

                  const dayTasks = tasksByDate[key] || [];

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedDate(key)}
                      aria-label={`${formatSelectedDate(key)}, ${dayTasks.length} tasks`}
                      aria-pressed={isSelected}
                      className={`min-h-[100px] border-b border-r border-[#eef0f2] p-2 text-left transition sm:min-h-[125px] sm:p-3 ${
                        isSelected
                          ? "bg-[#f0f2f5]"
                          : "hover:bg-[#fafbfc]"
                      }`}
                    >
                      <div className="mb-2 flex justify-center sm:justify-start">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-medium ${
                            isToday
                              ? "bg-[#252a34] text-white"
                              : isCurrentMonth
                                ? "text-[#424956]"
                                : "text-[#c3c6cc]"
                          }`}
                        >
                          {date.getDate()}
                        </span>
                      </div>

                      <div className="space-y-1">
                        {dayTasks.slice(0, 2).map((task) => (
                          <div
                            key={task.id}
                            className={`truncate rounded px-1.5 py-1 text-[10px] font-medium sm:text-xs ${
                              task.status.toLowerCase() === "completed"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-[#eef1f5] text-[#505967]"
                            }`}
                          >
                            {task.title}
                          </div>
                        ))}

                        {dayTasks.length > 2 && (
                          <p className="px-1 text-[10px] text-[#777e89]">
                            +{dayTasks.length - 2} more
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div className="flex flex-wrap items-center gap-5 border-t border-[#eef0f2] px-5 py-3">
                <div className="flex items-center gap-2 text-xs text-[#777e89]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#252a34]" />
                  Today
                </div>

                <div className="flex items-center gap-2 text-xs text-[#777e89]">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-200" />
                  Completed
                </div>

                <div className="flex items-center gap-2 text-xs text-[#777e89]">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  Other tasks
                </div>
              </div>
            </section>

            {/* Selected date tasks */}
            <section className="mt-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-[#252a34]">
                    Tasks for {formatSelectedDate(selectedDate)}
                  </h2>

                  <p className="mt-1 text-xs text-[#9297a1]">
                    {selectedTasks.length} scheduled{" "}
                    {selectedTasks.length === 1 ? "task" : "tasks"}
                  </p>
                </div>
              </div>

              {selectedTasks.length === 0 ? (
                <div className="rounded-lg border border-[#e8e9ec] bg-white px-6 py-10 text-center">
                  <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#f1f2f3]">
                    <CalendarDays
                      size={21}
                      className="text-[#9297a1]"
                    />
                  </div>

                  <p className="text-sm font-medium text-[#454c58]">
                    No tasks scheduled
                  </p>

                  <p className="mt-1 text-xs text-[#9297a1]">
                    There are no tasks with a due date on this day.
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-lg border border-[#e8e9ec] bg-white">
                  <div className="divide-y divide-[#eef0f2]">
                    {selectedTasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex flex-col gap-3 px-5 py-4 transition hover:bg-[#fafbfc] sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[#303540]">
                            {task.title}
                          </h3>

                          <p className="mt-1 text-xs text-[#9297a1]">
                            {task.project_name}
                          </p>

                          <p
                            className={`mt-2 text-xs font-medium ${getPriorityStyle(task.priority)}`}
                          >
                            {task.priority.charAt(0).toUpperCase() +
                              task.priority.slice(1)}{" "}
                            priority
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-3">
                          <span
                            className={`rounded-md px-2.5 py-1 text-xs font-medium ${getStatusStyle(task.status)}`}
                          >
                            {getStatusLabel(task.status)}
                          </span>

                          <Link
                            href={`/projects/${task.project_id}?task=${task.id}`}
                            className="text-xs font-medium text-[#555e6d] hover:text-[#20242c]"
                          >
                            View project →
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Tasks without due dates */}
            {tasksWithoutDueDates.length > 0 && (
              <section className="mt-8">
                <div className="mb-4 flex items-center gap-2">
                  <Circle size={16} className="text-[#9297a1]" />

                  <h2 className="text-base font-semibold text-[#252a34]">
                    Tasks without due dates
                  </h2>

                  <span className="text-xs text-[#9297a1]">
                    ({tasksWithoutDueDates.length})
                  </span>
                </div>

                <div className="overflow-hidden rounded-lg border border-[#e8e9ec] bg-white">
                  <div className="divide-y divide-[#eef0f2]">
                    {tasksWithoutDueDates.map((task) => (
                      <div
                        key={task.id}
                        className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <h3 className="text-sm font-semibold text-[#303540]">
                            {task.title}
                          </h3>

                          <p className="mt-1 text-xs text-[#9297a1]">
                            {task.project_name}
                          </p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span
                            className={`rounded-md px-2.5 py-1 text-xs font-medium ${getStatusStyle(task.status)}`}
                          >
                            {getStatusLabel(task.status)}
                          </span>

                          <Link
                            href={`/projects/${task.project_id}?task=${task.id}`}
                            className="text-xs font-medium text-[#555e6d] hover:text-[#20242c]"
                          >
                            View project →
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
