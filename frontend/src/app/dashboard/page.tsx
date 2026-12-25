
"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import {
  ArrowRight,
  Bell,
  Circle,
  Plus,
  Search,
  SlidersHorizontal,
  MoreHorizontal,
  Users,
  Check,
  X,
  Clock,
  Command,
} from "lucide-react";

interface Project {
  id: number;
  project_name: string;
  project_description: string;
  project_status: string;
  user_id: number;
}

interface Task {
  id: number;
  title: string;
  description: string;
  priority: string;
  status: string;
  assigned_to: number | null;
  project_id: number;
  due_date: string | null;
}

interface DashboardTask extends Task {
  project_name: string;
}

interface Invitation {
  id: number;
  project_id: number;
  user_id: number;
  role: string;
  status: string;
}

interface Activity {
  id: number;
  action: string;
  description: string;
  user_id: number;
  project_id: number;
  task_id: number | null;
  created_at: string;
}

interface DashboardActivity extends Activity {
  project_name: string;
}

interface CurrentUser {
  username?: string;
  full_name?: string;
  name?: string;
}

interface Notification {
  is_read: boolean;
}

type PriorityFilter = "all" | "high" | "medium" | "low";

export default function DashboardPage() {
  const router = useRouter();

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<DashboardTask[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [activities, setActivities] = useState<DashboardActivity[]>([]);
  const [activityReferenceTime, setActivityReferenceTime] = useState<number>(0);

  // Unread notification status
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);

  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [loadingInvitations, setLoadingInvitations] = useState(true);
  const [loadingActivities, setLoadingActivities] = useState(true);

  const [projectError, setProjectError] = useState("");
  const [taskError, setTaskError] = useState("");
  const [invitationError, setInvitationError] = useState("");
  const [activityError, setActivityError] = useState("");
  const [invitationMessage, setInvitationMessage] = useState("");

  const [processingInvitationId, setProcessingInvitationId] =
    useState<number | null>(null);

  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);

  // Personalized greeting
  const [displayName, setDisplayName] = useState("there");
  const [timeGreeting, setTimeGreeting] = useState("Hello");
  const [todayDate, setTodayDate] = useState("");

  // Task creation form
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskPriority, setTaskPriority] = useState("medium");
  const [taskDueDate, setTaskDueDate] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [creatingTask, setCreatingTask] = useState(false);
  const [createTaskError, setCreateTaskError] = useState("");

  // Search
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Task priority filter
  const [showFilters, setShowFilters] = useState(false);
  const [priorityFilter, setPriorityFilter] =
    useState<PriorityFilter>("all");

  // Load personalized greeting
  useEffect(() => {
    let cancelled = false;

    async function loadGreeting() {
      const now = new Date();
      const hour = now.getHours();

      if (hour >= 5 && hour < 12) {
        setTimeGreeting("Good morning");
      } else if (hour >= 12 && hour < 17) {
        setTimeGreeting("Good afternoon");
      } else if (hour >= 17 && hour < 21) {
        setTimeGreeting("Good evening");
      } else {
        setTimeGreeting("Hey");
      }

      setTodayDate(
        now.toLocaleDateString("en-IN", {
          weekday: "long",
          month: "short",
          day: "numeric",
        })
      );

      try {
        const response = await api.get<CurrentUser>("/users/me");

        if (cancelled) return;

        const user = response.data;

        const name =
          user.full_name?.trim() ||
          user.name?.trim() ||
          user.username?.trim();

        if (name) {
          setDisplayName(
            name.charAt(0).toUpperCase() + name.slice(1)
          );
        }
      } catch (error) {
        console.error("Unable to load greeting profile:", error);
      }
    }

    loadGreeting();

    return () => {
      cancelled = true;
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyboard(event: KeyboardEvent) {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setShowSearch(true);
      }

      if (event.key === "Escape") {
        setShowSearch(false);
        setShowFilters(false);
      }
    }

    window.addEventListener("keydown", handleKeyboard);

    return () => {
      window.removeEventListener("keydown", handleKeyboard);
    };
  }, []);

  // Fetch projects
  useEffect(() => {
    let cancelled = false;

    async function fetchProjects() {
      try {
        setLoadingProjects(true);
        setProjectError("");

        const response = await api.get<Project[]>("/projects/");

        if (!cancelled) {
          setProjects(response.data);
        }
      } catch (error) {
        console.error("Project loading failed:", error);

        if (!cancelled) {
          setProjectError("Unable to load projects. Please try again.");
          setProjects([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingProjects(false);
        }
      }
    }

    fetchProjects();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch tasks after projects have loaded
  useEffect(() => {
    if (loadingProjects || projectError) return;

    let cancelled = false;

    async function fetchTasks() {
      try {
        setLoadingTasks(true);
        setTaskError("");

        const taskResponses = await Promise.all(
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
          setTasks(taskResponses.flat());
        }
      } catch (error) {
        console.error("Task loading failed:", error);

        if (!cancelled) {
          setTaskError("Unable to load dashboard tasks.");
        }
      } finally {
        if (!cancelled) {
          setLoadingTasks(false);
        }
      }
    }

    fetchTasks();

    return () => {
      cancelled = true;
    };
  }, [projects, loadingProjects, projectError]);

  // Fetch pending invitations
  useEffect(() => {
    let cancelled = false;

    async function fetchInvitations() {
      try {
        setLoadingInvitations(true);
        setInvitationError("");

        const response = await api.get<Invitation[]>(
          "/projects/invitations/me"
        );

        if (!cancelled) {
          setInvitations(response.data);
        }
      } catch (error) {
        console.error("Unable to load invitations:", error);

        if (!cancelled) {
          setInvitationError("Unable to load invitations.");
        }
      } finally {
        if (!cancelled) {
          setLoadingInvitations(false);
        }
      }
    }

    fetchInvitations();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch unread notifications and keep the status updated
  useEffect(() => {
    let cancelled = false;

    async function fetchUnreadNotifications() {
      try {
        const response = await api.get<Notification[]>("/notifications/me");

        if (!cancelled) {
          setHasUnreadNotifications(
            response.data.some((notification) => !notification.is_read)
          );
        }
      } catch (error) {
        console.error("Unable to load unread notifications:", error);
      }
    }

    function handleNotificationUpdate() {
      fetchUnreadNotifications();
    }

    fetchUnreadNotifications();

    const interval = window.setInterval(
      fetchUnreadNotifications,
      30_000
    );

    window.addEventListener(
      "notifications-updated",
      handleNotificationUpdate
    );

    return () => {
      cancelled = true;
      window.clearInterval(interval);

      window.removeEventListener(
        "notifications-updated",
        handleNotificationUpdate
      );
    };
  }, []);

  // Fetch activity logs after projects have loaded
  useEffect(() => {
    if (loadingProjects || projectError) return;

    let cancelled = false;

    async function fetchActivities() {
      try {
        setLoadingActivities(true);
        setActivityError("");

        const activityResponses = await Promise.all(
          projects.map(async (project) => {
            const response = await api.get<Activity[]>(
              `/activities/${project.id}`
            );

            return response.data.map((activity) => ({
              ...activity,
              project_name: project.project_name,
            }));
          })
        );

        if (!cancelled) {
          const sortedActivities = activityResponses
            .flat()
            .sort(
              (a, b) =>
                new Date(b.created_at).getTime() -
                new Date(a.created_at).getTime()
            );

          setActivities(sortedActivities.slice(0, 5));
          setActivityReferenceTime(Date.now());
        }
      } catch (error) {
        console.error("Activity loading failed:", error);

        if (!cancelled) {
          setActivityError("Unable to load recent activity.");
          setActivities([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingActivities(false);
        }
      }
    }

    fetchActivities();

    return () => {
      cancelled = true;
    };
  }, [projects, loadingProjects, projectError]);

  // Accept or reject invitation
  async function handleInvitationResponse(
    invitation: Invitation,
    action: "accept" | "reject"
  ) {
    try {
      setProcessingInvitationId(invitation.id);
      setInvitationError("");
      setInvitationMessage("");

      await api.post(
        `/projects/${invitation.project_id}/${action}`
      );

      setInvitations((previous) =>
        previous.filter((item) => item.id !== invitation.id)
      );

      if (action === "accept") {
        setInvitationMessage("Invitation accepted successfully.");
        setLoadingTasks(true);
        setTaskError("");

        try {
          const response = await api.get<Project[]>("/projects/");

          setProjects(response.data);
          setProjectError("");
        } catch (error) {
          console.error("Unable to refresh projects:", error);
          setProjectError("Unable to refresh projects.");
          setLoadingTasks(false);
        }
      } else {
        setInvitationMessage("Invitation rejected.");
      }
    } catch (error) {
      console.error(`Unable to ${action} invitation:`, error);

      const status = (
        error as { response?: { status?: number } }
      ).response?.status;

      if (status === 404) {
        setInvitationError("Invitation not found.");
      } else if (status === 403) {
        setInvitationError("You are not authorized to do this.");
      } else {
        setInvitationError(
          `Unable to ${action} invitation. Please try again.`
        );
      }
    } finally {
      setProcessingInvitationId(null);
    }
  }

  // Create a new task
  async function handleCreateTask(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!selectedProjectId) {
      setCreateTaskError("Please select a project.");
      return;
    }

    if (!taskTitle.trim() || !taskDescription.trim()) {
      setCreateTaskError("Please fill in all fields.");
      return;
    }

    try {
      setCreatingTask(true);
      setCreateTaskError("");

      const response = await api.post<Task>(
        `/tasks/${selectedProjectId}`,
        {
          title: taskTitle.trim(),
          description: taskDescription.trim(),
          priority: taskPriority,
          due_date: taskDueDate || null,
        }
      );

      const project = projects.find(
        (item) => item.id === Number(selectedProjectId)
      );

      if (project) {
        setTasks((previous) => [
          ...previous,
          {
            ...response.data,
            project_name: project.project_name,
          },
        ]);
      }

      setTaskTitle("");
      setTaskDescription("");
      setTaskPriority("medium");
      setTaskDueDate("");
      setSelectedProjectId("");
      setShowTaskForm(false);
    } catch (error) {
      console.error("Task creation failed:", error);
      setCreateTaskError("Unable to create task. Please try again.");
    } finally {
      setCreatingTask(false);
    }
  }

  // Mark task as completed
  async function handleCompleteTask(task: DashboardTask) {
    if (updatingTaskId !== null) return;

    try {
      setUpdatingTaskId(task.id);

      await api.patch(
        `/tasks/${task.project_id}/${task.id}`,
        {
          title: task.title,
          description: task.description,
          status: "completed",
          priority: task.priority,
          assigned_to: task.assigned_to,
        }
      );

      setTasks((previous) =>
        previous.map((item) =>
          item.id === task.id
            ? { ...item, status: "completed" }
            : item
        )
      );
    } catch (error) {
      console.error("Unable to complete task:", error);
      alert("Unable to update task. Please try again.");
    } finally {
      setUpdatingTaskId(null);
    }
  }

  // Tasks that are still to do
  const todoTasks = useMemo(
    () =>
      tasks.filter(
        (task) => task.status.toLowerCase() === "todo"
      ),
    [tasks]
  );

  // Filter tasks by priority
  const filteredTasks = useMemo(
    () =>
      todoTasks.filter(
        (task) =>
          priorityFilter === "all" ||
          task.priority.toLowerCase() === priorityFilter
      ),
    [todoTasks, priorityFilter]
  );

  // Upcoming tasks ordered by due date
  const upcomingTasks = useMemo(() => {
    return tasks
      .filter(
        (task) =>
          task.due_date !== null &&
          task.status.toLowerCase() !== "completed"
      )
      .sort(
        (a, b) =>
          new Date(`${a.due_date}T00:00:00`).getTime() -
          new Date(`${b.due_date}T00:00:00`).getTime()
      )
      .slice(0, 5);
  }, [tasks]);

  // Count incomplete tasks due today
  const tasksDueToday = useMemo(() => {
    const today = new Date();
    const todayKey = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0"),
    ].join("-");

    return tasks.filter(
      (task) =>
        task.due_date === todayKey &&
        task.status.toLowerCase() !== "completed"
    ).length;
  }, [tasks]);

  // Workspace search
  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) {
      return { projects: [], tasks: [] };
    }

    return {
      projects: projects
        .filter((project) =>
          `${project.project_name} ${project.project_description}`
            .toLowerCase()
            .includes(query)
        )
        .slice(0, 5),

      tasks: tasks
        .filter((task) =>
          `${task.title} ${task.description} ${task.project_name}`
            .toLowerCase()
            .includes(query)
        )
        .slice(0, 5),
    };
  }, [searchQuery, projects, tasks]);

  function getPriorityStyle(priority: string) {
    switch (priority.toLowerCase()) {
      case "high":
        return "bg-red-50 text-red-600";
      case "medium":
        return "bg-amber-50 text-amber-700";
      case "low":
        return "bg-slate-100 text-slate-600";
      default:
        return "bg-[#f0f1f3] text-[#606875]";
    }
  }

  function getProjectName(projectId: number) {
    const project = projects.find((item) => item.id === projectId);
    return project?.project_name || `Project #${projectId}`;
  }

  // Format activity timestamps
  function formatActivityTime(dateString: string, now: number) {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime()) || now === 0) {
      return "Recently";
    }

    const seconds = Math.max(
      0,
      Math.floor((now - date.getTime()) / 1000)
    );

    if (seconds < 60) return "Just now";

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;

    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year:
        date.getFullYear() !== new Date(now).getFullYear()
          ? "numeric"
          : undefined,
    });
  }

  function openProject(projectId: number) {
    setShowSearch(false);
    setSearchQuery("");
    router.push(`/projects/${projectId}`);
  }

  // Show the Bell dot for pending invitations or unread notifications
  const hasDashboardAlerts =
    invitations.length > 0 || hasUnreadNotifications;

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#252932]">
      {/* Top toolbar */}
      <header className="sticky top-0 z-10 flex h-[58px] items-center justify-between gap-2 border-b border-[#e9eaed] bg-white px-3 sm:px-5 lg:px-8">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-medium text-[#343944]">
            My Workspace
          </span>
          <span className="text-[#c0c3ca]">/</span>
          <span className="text-[#858b96]">Overview</span>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => setShowSearch(true)}
            className="hidden items-center gap-2 rounded-md border border-[#e8e9ec] px-3 py-1.5 text-xs text-[#777e89] transition hover:bg-[#f7f7f8] sm:flex"
          >
            <Search size={14} />
            Search
            <span className="flex items-center gap-1 rounded border border-[#e3e4e7] px-1.5 py-0.5 text-[10px]">
              <Command size={10} />
              K
            </span>
          </button>

          <button
            type="button"
            aria-label="Notifications"
            onClick={() => router.push("/notifications")}
            className="relative rounded-md p-2 text-[#777e89] hover:bg-[#f3f4f5]"
          >
            <Bell size={17} />

            {hasDashboardAlerts && (
              <span
                aria-label="Unread notifications or pending invitations"
                className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowTaskForm(true)}
            className="flex items-center gap-2 rounded-md bg-[#252932] px-3 py-2 text-xs font-medium text-white hover:bg-[#3b414d]"
          >
            <Plus size={15} />
            Create
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1450px] px-4 py-6 sm:px-5 sm:py-8 lg:px-9 lg:py-10">
        {/* Personalized greeting */}
        <section className="mb-8 animate-[greetingEnter_650ms_ease-out_both]">
          <h1 className="text-2xl font-semibold tracking-[-1px] text-[#252932] sm:text-[34px]">
            {timeGreeting}, {displayName}
          </h1>

          <p className="mt-2 text-sm text-[#858b96]">
            {todayDate || "Your workspace"}
            <span className="mx-2 text-[#d1d5db]">·</span>
            {loadingTasks
              ? "Checking today's schedule..."
              : `${tasksDueToday} ${
                  tasksDueToday === 1 ? "task" : "tasks"
                } due today`}
          </p>
        </section>

        <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,0.75fr)]">
          {/* Main column */}
          <div className="min-w-0 space-y-10">
            {/* Project invitations */}
            {(loadingInvitations ||
              invitations.length > 0 ||
              invitationError ||
              invitationMessage) && (
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-[16px] font-semibold">
                      Project invitations
                    </h2>
                    <p className="mt-1 text-xs text-[#9297a1]">
                      Projects you&apos;ve been invited to join.
                    </p>
                  </div>

                  {invitations.length > 0 && (
                    <span className="rounded-full bg-[#eef2f8] px-2.5 py-1 text-xs font-medium text-[#526b91]">
                      {invitations.length} pending
                    </span>
                  )}
                </div>

                {invitationMessage && (
                  <div className="mb-3 rounded-md border border-[#dce9df] bg-[#f2f7f3] px-4 py-3 text-xs text-[#53775e]">
                    {invitationMessage}
                  </div>
                )}

                {invitationError && (
                  <div className="mb-3 rounded-md border border-red-100 bg-red-50 px-4 py-3 text-xs text-red-600">
                    {invitationError}
                  </div>
                )}

                {loadingInvitations && (
                  <div className="rounded-lg border border-[#e8e9ec] bg-white px-4 py-8 text-center text-xs text-[#858b96]">
                    Loading invitations...
                  </div>
                )}

                {!loadingInvitations && invitations.length > 0 && (
                  <div className="overflow-hidden rounded-lg border border-[#e8e9ec] bg-white">
                    {invitations.map((invitation) => {
                      const processing =
                        processingInvitationId === invitation.id;

                      return (
                        <div
                          key={invitation.id}
                          className="flex flex-col gap-4 border-b border-[#f0f1f3] px-4 py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#eef1f5] text-[#526b91]">
                              <Users size={17} />
                            </div>

                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-[#343944]">
                                {getProjectName(invitation.project_id)}
                              </p>
                              <p className="mt-1 text-xs text-[#9297a1]">
                                Invited as {invitation.role}
                              </p>
                              <div className="mt-2 flex items-center gap-1.5 text-[10px] text-[#9297a1]">
                                <Clock size={11} />
                                Pending response
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              disabled={processing}
                              onClick={() =>
                                handleInvitationResponse(invitation, "reject")
                              }
                              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#e8e9ec] px-3 text-xs font-medium text-[#606875] transition hover:bg-[#f7f7f8] disabled:opacity-50"
                            >
                              <X size={13} />
                              Reject
                            </button>

                            <button
                              type="button"
                              disabled={processing}
                              onClick={() =>
                                handleInvitationResponse(invitation, "accept")
                              }
                              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[#252932] px-3 text-xs font-medium text-white transition hover:bg-[#3b414d] disabled:opacity-50"
                            >
                              <Check size={13} />
                              {processing ? "Processing..." : "Accept"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* My work */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-[16px] font-semibold">My work</h2>
                  <p className="mt-1 text-xs text-[#9297a1]">
                    Tasks that need your attention.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => router.push("/tasks")}
                  className="text-xs font-medium text-[#666e7a] hover:text-[#252932]"
                >
                  View all <ArrowRight size={13} className="ml-1 inline" />
                </button>
              </div>

              <div className="overflow-visible rounded-lg border border-[#e8e9ec] bg-white">
                <div className="flex items-center justify-between border-b border-[#eceef0] px-4 py-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#606875]">
                    <Circle size={13} />
                    To do
                    <span className="rounded bg-[#f0f1f3] px-1.5 py-0.5 text-[10px] text-[#737b86]">
                      {todoTasks.length}
                    </span>
                  </div>

                  <div className="relative">
                    <button
                      type="button"
                      aria-label="Task filters"
                      aria-expanded={showFilters}
                      onClick={() => setShowFilters((previous) => !previous)}
                      className="rounded p-1 text-[#9297a1] hover:bg-[#f3f4f5] hover:text-[#343944]"
                    >
                      <SlidersHorizontal size={15} />
                    </button>

                    {showFilters && (
                      <div className="absolute right-0 top-8 z-20 w-40 rounded-lg border border-[#e8e9ec] bg-white p-2 shadow-lg">
                        <p className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#9297a1]">
                          Filter priority
                        </p>

                        {(["all", "high", "medium", "low"] as const).map(
                          (priority) => (
                            <button
                              type="button"
                              key={priority}
                              onClick={() => {
                                setPriorityFilter(priority);
                                setShowFilters(false);
                              }}
                              className={`w-full rounded px-2 py-2 text-left text-xs capitalize transition ${
                                priorityFilter === priority
                                  ? "bg-[#f0f1f3] font-medium text-[#252932]"
                                  : "text-[#606875] hover:bg-[#f8f8f9]"
                              }`}
                            >
                              {priority === "all"
                                ? "All priorities"
                                : `${priority} priority`}
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {loadingTasks && !projectError && (
                  <div className="px-4 py-8 text-center text-xs text-[#858b96]">
                    Loading tasks...
                  </div>
                )}

                {!loadingProjects && projectError && (
                  <div className="px-4 py-8 text-center text-xs text-[#858b96]">
                    Tasks are unavailable because projects could not be loaded.
                  </div>
                )}

                {!loadingTasks && taskError && (
                  <div className="px-4 py-8 text-center text-xs text-red-600">
                    {taskError}
                  </div>
                )}

                {!loadingTasks &&
                  !taskError &&
                  !projectError &&
                  todoTasks.length === 0 && (
                    <div className="px-4 py-6 text-center">
                      <p className="text-sm font-medium text-[#343944]">
                        All caught up
                      </p>

                      <p className="mt-1 text-xs text-[#9297a1]">
                        {projects.length > 0
                          ? "Create a task to keep your projects moving."
                          : "Create your first project before adding tasks."}
                      </p>

                      <button
                        type="button"
                        onClick={() => {
                          if (projects.length > 0) {
                            setShowTaskForm(true);
                          } else {
                            router.push("/projects");
                          }
                        }}
                        className="mt-3 inline-flex items-center gap-2 rounded-md border border-[#dfe1e5] bg-white px-4 py-2 text-xs font-medium text-[#343944] transition hover:bg-[#f7f7f8]"
                      >
                        <Plus size={14} />
                        {projects.length > 0
                          ? "Create a task"
                          : "Create project"}
                      </button>
                    </div>
                  )}

                {!loadingTasks &&
                  !taskError &&
                  todoTasks.length > 0 &&
                  filteredTasks.length === 0 && (
                    <div className="px-4 py-8 text-center text-xs text-[#858b96]">
                      No {priorityFilter} priority tasks.
                      <button
                        type="button"
                        onClick={() => setPriorityFilter("all")}
                        className="ml-1 font-medium text-[#526b91] hover:underline"
                      >
                        Clear filter
                      </button>
                    </div>
                  )}

                {!loadingTasks &&
                  !taskError &&
                  filteredTasks.map((task) => (
                    <div
                      key={`${task.project_id}-${task.id}`}
                      className="group flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[#f0f1f3] px-3 py-3 sm:gap-3 sm:px-4 sm:py-4 last:border-0 hover:bg-[#fcfcfd]"
                    >
                      <button
                        type="button"
                        title="Mark as completed"
                        aria-label={`Mark ${task.title} as completed`}
                        disabled={updatingTaskId === task.id}
                        onClick={() => handleCompleteTask(task)}
                        className="text-[#b5bac3] transition hover:text-green-600 disabled:opacity-40"
                      >
                        <Circle size={17} />
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-[#333943]">
                          {task.title}
                        </p>
                        <p className="mt-1 text-[11px] text-[#969ca6]">
                          {task.project_name}
                        </p>
                      </div>

                      <span
                        className={`rounded px-2 py-1 text-[10px] font-medium capitalize ${getPriorityStyle(
                          task.priority
                        )}`}
                      >
                        {task.priority}
                      </span>

                      <span className="text-[11px] text-[#858b96] capitalize">
                        {task.status.replace(/[_-]/g, " ")}
                      </span>

                      <button
                        type="button"
                        aria-label={`Open ${task.project_name}`}
                        title="Open project"
                        onClick={() => openProject(task.project_id)}
                        className="text-[#b1b6bf] opacity-100 transition hover:text-[#343944] sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <MoreHorizontal size={17} />
                      </button>
                    </div>
                  ))}

                {/* Show Add a task only when projects exist */}
                {!loadingProjects &&
                  !projectError &&
                  projects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowTaskForm((previous) => !previous)}
                      className="flex w-full items-center gap-2 border-t border-[#eceef0] px-4 py-3 text-xs text-[#858b96] hover:bg-[#fafafa]"
                    >
                      <Plus size={14} />
                      {showTaskForm ? "Close form" : "Add a task"}
                    </button>
                  )}

                {/* Task creation form */}
                {showTaskForm && projects.length > 0 && (
                  <form
                    onSubmit={handleCreateTask}
                    className="space-y-3 border-t border-[#eceef0] bg-[#fcfcfc] p-4"
                  >
                    <input
                      type="text"
                      placeholder="Task title"
                      value={taskTitle}
                      onChange={(event) => setTaskTitle(event.target.value)}
                      required
                      className="w-full rounded-md border border-[#e8e9ec] bg-white px-3 py-2 text-sm outline-none focus:border-[#526b91]"
                    />

                    <textarea
                      placeholder="Task description"
                      value={taskDescription}
                      onChange={(event) =>
                        setTaskDescription(event.target.value)
                      }
                      required
                      rows={3}
                      className="w-full resize-none rounded-md border border-[#e8e9ec] bg-white px-3 py-2 text-sm outline-none focus:border-[#526b91]"
                    />

                    <select
                      value={selectedProjectId}
                      onChange={(event) =>
                        setSelectedProjectId(event.target.value)
                      }
                      required
                      className="w-full rounded-md border border-[#e8e9ec] bg-white px-3 py-2 text-sm"
                    >
                      <option value="">Select project</option>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.project_name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={taskPriority}
                      onChange={(event) => setTaskPriority(event.target.value)}
                      className="w-full rounded-md border border-[#e8e9ec] bg-white px-3 py-2 text-sm"
                    >
                      <option value="low">Low priority</option>
                      <option value="medium">Medium priority</option>
                      <option value="high">High priority</option>
                    </select>

                    {/* Due date calendar */}
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#606875]">
                        Due date
                      </label>

                      <input
                        type="date"
                        value={taskDueDate}
                        onChange={(event) =>
                          setTaskDueDate(event.target.value)
                        }
                        className="h-10 w-full rounded-md border border-[#e8e9ec] bg-white px-3 text-sm outline-none transition focus:border-[#526b91]"
                      />
                    </div>

                    {createTaskError && (
                      <p className="text-xs text-red-600">
                        {createTaskError}
                      </p>
                    )}

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowTaskForm(false);
                          setCreateTaskError("");
                        }}
                        className="rounded-md border border-[#e8e9ec] px-3 py-2 text-xs"
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        disabled={creatingTask}
                        className="rounded-md bg-[#252932] px-4 py-2 text-xs font-medium text-white hover:bg-[#3b414d] disabled:opacity-50"
                      >
                        {creatingTask ? "Creating..." : "Create task"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </section>

            {/* Active projects */}
            <section>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-[16px] font-semibold">
                    Active projects
                  </h2>
                  <p className="mt-1 text-xs text-[#9297a1]">
                    Projects in your workspace.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => router.push("/projects")}
                  className="flex items-center gap-1 text-xs font-medium text-[#666e7a] hover:text-[#252932]"
                >
                  All projects <ArrowRight size={13} />
                </button>
              </div>

              <div className="overflow-hidden rounded-lg border border-[#e8e9ec] bg-white">
                <div className="grid grid-cols-[minmax(0,1fr)_100px] gap-3 border-b border-[#eceef0] bg-[#fcfcfc] px-4 py-3 text-[10px] font-semibold tracking-wider text-[#969ca6] sm:grid-cols-[minmax(0,1fr)_120px]">
                  <span>PROJECT</span>
                  <span className="text-right">STATUS</span>
                </div>

                {loadingProjects && (
                  <div className="px-4 py-8 text-center text-xs text-[#858b96]">
                    Loading projects...
                  </div>
                )}

                {!loadingProjects && projectError && (
                  <div className="px-4 py-8 text-center text-xs text-red-600">
                    {projectError}
                  </div>
                )}

                {!loadingProjects &&
                  !projectError &&
                  projects.length === 0 && (
                    <div className="px-4 py-7 text-center">
                      <p className="text-sm font-medium text-[#343944]">
                        No projects yet
                      </p>

                      <p className="mt-1 text-xs text-[#9297a1]">
                        Create your first project to get started.
                      </p>

                      <button
                        type="button"
                        onClick={() => router.push("/projects")}
                        className="mt-3 inline-flex items-center gap-2 rounded-md bg-[#252932] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#3b414d]"
                      >
                        <Plus size={14} />
                        Create project
                      </button>
                    </div>
                  )}

                {!loadingProjects &&
                  !projectError &&
                  projects.map((project) => (
                    <button
                      type="button"
                      key={project.id}
                      onClick={() => openProject(project.id)}
                      className="grid w-full grid-cols-[minmax(0,1fr)_100px] items-center gap-3 border-b border-[#f0f1f3] px-4 py-4 text-left last:border-0 hover:bg-[#fcfcfd] sm:grid-cols-[minmax(0,1fr)_120px]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-[#343944]">
                          {project.project_name}
                        </p>
                        <p className="mt-1 truncate text-[11px] text-[#969ca6]">
                          {project.project_description}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="inline-block rounded bg-[#f0f1f3] px-2 py-1 text-[10px] font-medium capitalize text-[#606875]">
                          {project.project_status.replace(/[_-]/g, " ")}
                        </span>
                      </div>
                    </button>
                  ))}

                <button
                  type="button"
                  onClick={() => router.push("/projects")}
                  className="flex w-full items-center gap-2 border-t border-[#eceef0] px-4 py-3 text-xs text-[#858b96] hover:bg-[#fafafa]"
                >
                  <Plus size={14} />
                  Create project
                </button>
              </div>
            </section>
          </div>

          {/* Right column */}
          <aside className="space-y-9">
            {/* Coming up */}
            <section>
              <div className="mb-4">
                <h2 className="text-[16px] font-semibold">Coming up</h2>
                <p className="mt-1 text-xs text-[#9297a1]">
                  Important dates for your team.
                </p>
              </div>

              {loadingTasks ? (
                <p className="text-xs text-[#858b96]">
                  Loading upcoming tasks...
                </p>
              ) : taskError || projectError ? (
                <p className="text-xs text-red-500">
                  Unable to load upcoming tasks.
                </p>
              ) : upcomingTasks.length === 0 ? (
                <div>
                  <p className="text-xs text-[#858b96]">
                    No upcoming dates scheduled.
                  </p>
                </div>
              ) : (
                <div className="space-y-4 border-l-2 border-[#dce4f3] pl-4">
                  {upcomingTasks.map((task) => (
                    <button
                      key={`${task.project_id}-${task.id}`}
                      type="button"
                      onClick={() => openProject(task.project_id)}
                      className="block w-full text-left"
                    >
                      <p className="text-[10px] font-medium uppercase tracking-wide text-[#9297a1]">
                        {new Date(
                          `${task.due_date}T00:00:00`
                        ).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </p>

                      <p className="mt-1 text-xs font-semibold text-[#343944] hover:text-[#526b91]">
                        {task.title}
                      </p>

                      <p className="mt-1 text-[11px] text-[#9297a1]">
                        {task.project_name}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Team activity */}
            <section>
              <div className="mb-5">
                <h2 className="text-[16px] font-semibold">
                  Team activity
                </h2>
                <p className="mt-1 text-xs text-[#9297a1]">
                  Recent updates from your team.
                </p>
              </div>

              {loadingActivities ? (
                <p className="text-xs text-[#858b96]">
                  Loading recent activity...
                </p>
              ) : activityError ? (
                <p className="text-xs text-red-500">
                  {activityError}
                </p>
              ) : activities.length === 0 ? (
                <p className="text-xs text-[#858b96]">
                  No recent activity to display.
                </p>
              ) : (
                <div className="space-y-4">
                  {activities.map((activity, index) => (
                    <button
                      key={`${activity.project_id}-${activity.id}`}
                      type="button"
                      onClick={() => openProject(activity.project_id)}
                      className="group flex w-full gap-3 text-left"
                    >
                      <div className="flex shrink-0 flex-col items-center">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f0f1f3] text-[#737b86]">
                          <Clock size={13} />
                        </div>

                        {index !== activities.length - 1 && (
                          <div className="mt-1 min-h-5 w-px flex-1 bg-[#e8e9ec]" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 pb-1">
                        <p className="text-xs leading-5 text-[#343944] group-hover:text-[#526b91]">
                          {activity.description || activity.action}
                        </p>

                        <p className="mt-1 truncate text-[11px] text-[#9297a1]">
                          {activity.project_name}
                        </p>

                        <p className="mt-1 text-[10px] text-[#a0a5ae]">
                          {formatActivityTime(
                            activity.created_at,
                            activityReferenceTime
                          )}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </aside>
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-[#e8e9ec] pt-4 text-[10px] text-[#a0a5ae]">
          <span>TeamUp Workspace</span>
          <span>Projects · Tasks · Collaboration</span>
        </footer>
      </main>

      {/* Search dialog */}
      {showSearch && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 px-4 pt-[15vh] backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowSearch(false);
              setSearchQuery("");
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Search workspace"
            className="w-full max-w-xl overflow-hidden rounded-xl border border-[#e8e9ec] bg-white shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[#eceef0] px-4">
              <Search size={18} className="shrink-0 text-[#9297a1]" />

              <input
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search projects and tasks..."
                className="h-14 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#a0a5ae]"
              />

              <button
                type="button"
                onClick={() => {
                  setShowSearch(false);
                  setSearchQuery("");
                }}
                className="rounded border border-[#e8e9ec] px-2 py-1 text-[10px] text-[#858b96] hover:bg-[#f7f7f8]"
              >
                ESC
              </button>
            </div>

            <div className="max-h-[55vh] overflow-y-auto p-3">
              {!searchQuery.trim() ? (
                <p className="px-3 py-8 text-center text-xs text-[#9297a1]">
                  Start typing to search your workspace.
                </p>
              ) : searchResults.projects.length === 0 &&
                searchResults.tasks.length === 0 ? (
                <p className="px-3 py-8 text-center text-xs text-[#9297a1]">
                  No matching projects or tasks found.
                </p>
              ) : (
                <>
                  {searchResults.projects.length > 0 && (
                    <div className="mb-3">
                      <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#9297a1]">
                        Projects
                      </p>

                      {searchResults.projects.map((project) => (
                        <button
                          type="button"
                          key={project.id}
                          onClick={() => openProject(project.id)}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-left hover:bg-[#f7f7f8]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#343944]">
                              {project.project_name}
                            </p>
                            <p className="mt-1 truncate text-[11px] text-[#9297a1]">
                              {project.project_description}
                            </p>
                          </div>
                          <ArrowRight
                            size={15}
                            className="ml-3 shrink-0 text-[#9297a1]"
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.tasks.length > 0 && (
                    <div>
                      <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-[#9297a1]">
                        Tasks
                      </p>

                      {searchResults.tasks.map((task) => (
                        <button
                          type="button"
                          key={`${task.project_id}-${task.id}`}
                          onClick={() => openProject(task.project_id)}
                          className="flex w-full items-center justify-between rounded-lg px-3 py-3 text-left hover:bg-[#f7f7f8]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[#343944]">
                              {task.title}
                            </p>
                            <p className="mt-1 truncate text-[11px] text-[#9297a1]">
                              {task.project_name}
                            </p>
                          </div>
                          <ArrowRight
                            size={15}
                            className="ml-3 shrink-0 text-[#9297a1]"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[#eceef0] px-4 py-3 text-[10px] text-[#a0a5ae]">
              <span>Search across your workspace</span>
              <span>Press ESC to close</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
