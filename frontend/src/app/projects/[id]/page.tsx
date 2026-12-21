
"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  useParams,
  useRouter,
  useSearchParams,
  usePathname,
} from "next/navigation";
import Link from "next/link";
import api from "@/lib/api";
import { useToast } from "@/components/toast-provider";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock3,
  FileText,
  Plus,
  X,
  Users,
  UserRound,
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
  description?: string;
  status: string;
  priority: string;
  assigned_to?: number | null;
  project_id: number;
  due_date: string | null;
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

const tabs = ["Overview", "Tasks", "Members", "Activity"] as const;
type Tab = (typeof tabs)[number];

// EXTRACT USEFUL ERROR MESSAGES FROM FASTAPI
function getApiErrorDetail(error: unknown): string | null {
  const responseData = (
    error as {
      response?: {
        data?: {
          detail?: unknown;
        };
      };
    }
  ).response?.data;

  const detail = responseData?.detail;

  if (typeof detail === "string") {
    return detail;
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (
          typeof item === "object" &&
          item !== null &&
          "msg" in item
        ) {
          return String(item.msg);
        }

        return "";
      })
      .filter(Boolean)
      .join(", ");
  }

  return null;
}

function getStatusLabel(status: string) {
  const normalized = status.toLowerCase().replace(/[_-]/g, " ");

  if (normalized === "todo") return "To do";
  if (normalized === "in progress") return "In progress";
  if (normalized === "completed" || normalized === "done") return "Completed";
  if (normalized === "on hold") return "On hold";

  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function getStatusStyle(status: string) {
  const normalized = getStatusLabel(status);

  if (normalized === "Completed") {
    return "bg-[#edf3ee] text-[#53775e]";
  }

  if (normalized === "In progress" || normalized === "Active") {
    return "bg-[#eef2f8] text-[#526b91]";
  }

  return "bg-[#f1f1f2] text-[#737781]";
}

function getMemberStatusStyle(status: string) {
  if (status === "accepted") {
    return "bg-[#edf3ee] text-[#53775e]";
  }

  if (status === "pending") {
    return "bg-[#eef2f8] text-[#526b91]";
  }

  return "bg-[#f1f1f2] text-[#737781]";
}

function formatDueDate(date: string | null) {
  if (!date) return "No due date";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function ProjectDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const { showToast } = useToast();

  const projectId = Number(params.id);
  const tabParam = searchParams.get("tab");
  const taskParam = searchParams.get("task");

  const activeTab: Tab =
    tabParam === "tasks"
      ? "Tasks"
      : tabParam === "members"
        ? "Members"
        : tabParam === "activity"
          ? "Activity"
          : "Overview";

  function changeTab(tab: Tab) {
    const queryParams = new URLSearchParams(searchParams.toString());

    if (tab === "Overview") {
      queryParams.delete("tab");
    } else {
      queryParams.set("tab", tab.toLowerCase());
    }

    const query = queryParams.toString();

    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  }

  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [membersLoading, setMembersLoading] = useState(false);
  const [membersError, setMembersError] = useState("");

  const [updatingRole, setUpdatingRole] = useState<number | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPriority, setNewPriority] = useState("medium");
  const [newDueDate, setNewDueDate] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const [updatingTask, setUpdatingTask] = useState<number | null>(null);

  // TASK DETAILS AND EDITING
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [editingTask, setEditingTask] = useState(false);
  const [savingTask, setSavingTask] = useState(false);
  const [deletingTask, setDeletingTask] = useState(false);
  const [taskActionError, setTaskActionError] = useState("");

  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editStatus, setEditStatus] = useState("todo");
  const [editPriority, setEditPriority] = useState("medium");
  const [editDueDate, setEditDueDate] = useState("");

  // INVITATION STATE
  const [showInvite, setShowInvite] = useState(false);
  const [inviteUsername, setInviteUsername] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState("");

  // FETCH PROJECT, TASKS AND ACTIVITY
  useEffect(() => {
    if (!Number.isInteger(projectId) || projectId <= 0) {
      return;
    }

    async function fetchProjectData() {
      try {
        setLoading(true);
        setPageError("");

        const [projectResponse, taskResponse, activityResponse] =
          await Promise.all([
            api.get<Project>(`/projects/${projectId}`),
            api.get<Task[]>(`/tasks/${projectId}`),
            api.get<Activity[]>(`/activities/${projectId}`),
          ]);

        setProject(projectResponse.data);
        setTasks(taskResponse.data);
        setActivities(activityResponse.data);
      } catch (error) {
        console.error("Unable to load project:", error);

        const status = (
          error as { response?: { status?: number } }
        ).response?.status;

        const detail = getApiErrorDetail(error);

        if (status === 404) {
          setPageError(
            detail || "Project not found or you don't have access."
          );
        } else if (status === 403) {
          setPageError(
            detail || "You don't have permission to access this project."
          );
        } else {
          setPageError(
            detail || "Unable to load project. Please try again."
          );
        }

        setProject(null);
        setTasks([]);
        setActivities([]);
      } finally {
        setLoading(false);
      }
    }

    fetchProjectData();
  }, [projectId]);

  // OPEN TASK FROM URL
  useEffect(() => {
    if (loading || !taskParam || tasks.length === 0) {
      return;
    }

    const taskId = Number(taskParam);

    if (!Number.isInteger(taskId) || taskId <= 0) {
      return;
    }

    const task = tasks.find((item) => item.id === taskId);

    if (!task) {
      return;
    }

    openTask(task);

    const params = new URLSearchParams(searchParams.toString());
    params.delete("task");

    const query = params.toString();

    router.replace(`${pathname}${query ? `?${query}` : ""}`, {
      scroll: false,
    });
  }, [loading, tasks, taskParam, searchParams, router, pathname]);

  // FETCH MEMBERS AND CURRENT USER FOR MEMBERS / ACTIVITY TABS
  useEffect(() => {
    if (
      (activeTab !== "Members" && activeTab !== "Activity") ||
      !project
    ) {
      return;
    }

    let cancelled = false;

    async function fetchMembers() {
      try {
        setMembersLoading(true);
        setMembersError("");

        const [membersResponse, userResponse] = await Promise.all([
          api.get<Member[]>(`/projects/${projectId}/members`),
          api.get<CurrentUser>("/users/me"),
        ]);

        if (!cancelled) {
          setMembers(membersResponse.data);
          setCurrentUser(userResponse.data);
        }
      } catch (error) {
        console.error("Unable to load members or current user:", error);

        if (!cancelled) {
          const status = (
            error as { response?: { status?: number } }
          ).response?.status;

          const detail = getApiErrorDetail(error);

          if (status === 403) {
            setMembersError(
              detail ||
                "You must be an accepted project member to view this list."
            );
          } else {
            setMembersError(
              detail || "Unable to load project members. Please try again."
            );
          }
        }
      } finally {
        if (!cancelled) {
          setMembersLoading(false);
        }
      }
    }

    fetchMembers();

    return () => {
      cancelled = true;
    };
  }, [activeTab, projectId, project]);

  // OPEN TASK DETAILS
  function openTask(task: Task) {
    setSelectedTask(task);
    setEditingTask(false);
    setTaskActionError("");

    setEditTitle(task.title);
    setEditDescription(task.description || "");
    setEditStatus(task.status);
    setEditPriority(task.priority);
    setEditDueDate(task.due_date || "");
  }

  // CHANGE PROJECT MEMBER ROLE
  async function updateMemberRole(member: Member, role: string) {
    if (role !== "admin" && role !== "member") return;
    if (member.role === role) return;

    try {
      setUpdatingRole(member.user_id);

      const response = await api.patch<Member>(
        `/projects/${projectId}/members/${member.user_id}/role`,
        { role }
      );

      setMembers((current) =>
        current.map((item) =>
          item.user_id === member.user_id
            ? { ...item, role: response.data.role }
            : item
        )
      );

      showToast(
        `${member.username}'s role changed to ${response.data.role}.`,
        "success"
      );
    } catch (error) {
      console.error("Unable to update member role:", error);

      const status = (
        error as { response?: { status?: number } }
      ).response?.status;

      const detail = getApiErrorDetail(error);

      if (status === 403) {
        showToast("Only the project owner can change member roles.", "error");
      } else if (status === 400) {
        showToast(detail || "This member's role cannot be changed.", "error");
      } else if (status === 404) {
        showToast(detail || "Project or member not found.", "error");
      } else {
        showToast(detail || "Unable to update role. Please try again.", "error");
      }
    } finally {
      setUpdatingRole(null);
    }
  }

  // UPDATE TASK
  async function saveTaskChanges(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedTask) return;

    if (!editTitle.trim()) {
      setTaskActionError("Task title is required.");
      return;
    }

    try {
      setSavingTask(true);
      setTaskActionError("");

      const response = await api.patch<Task>(
        `/tasks/${projectId}/${selectedTask.id}`,
        {
          title: editTitle.trim(),
          description: editDescription.trim(),
          status: editStatus,
          priority: editPriority,
          assigned_to: selectedTask.assigned_to ?? null,
          due_date: editDueDate || null,
        }
      );

      setTasks((current) =>
        current.map((task) =>
          task.id === selectedTask.id ? response.data : task
        )
      );

      setSelectedTask(response.data);
      setEditingTask(false);

      showToast("Task updated successfully.", "success");
    } catch (error) {
      console.error("Unable to update task:", error);

      showToast(
        getApiErrorDetail(error) ||
          "Unable to update task. Check your permissions and try again.",
        "error"
      );
    } finally {
      setSavingTask(false);
    }
  }

  // DELETE TASK
  async function deleteTask() {
    if (!selectedTask) return;

    const confirmed = window.confirm(
      `Are you sure you want to delete "${selectedTask.title}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingTask(true);
      setTaskActionError("");

      await api.delete(`/tasks/${projectId}/${selectedTask.id}`);

      setTasks((current) =>
        current.filter((task) => task.id !== selectedTask.id)
      );

      setSelectedTask(null);

      showToast("Task deleted successfully.", "success");
    } catch (error) {
      console.error("Unable to delete task:", error);

      const status = (
        error as { response?: { status?: number } }
      ).response?.status;

      if (status === 403) {
        showToast("You don't have permission to delete this task.", "error");
      } else {
        showToast(
          getApiErrorDetail(error) || "Unable to delete task. Please try again.",
          "error"
        );
      }
    } finally {
      setDeletingTask(false);
    }
  }

  // INVITE PROJECT MEMBER
  async function inviteMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const username = inviteUsername.trim();

    if (!username) {
      setInviteError("Please enter a username.");
      return;
    }

    try {
      setInviting(true);
      setInviteError("");

      await api.post(`/projects/${projectId}/invite`, {
        username,
      });

      showToast(`Invitation sent to ${username}.`, "success");

      setInviteUsername("");
      setShowInvite(false);

      // Refresh members separately.
      try {
        const response = await api.get<Member[]>(
          `/projects/${projectId}/members`
        );

        setMembers(response.data);
      } catch (refreshError) {
        console.error(
          "Invitation succeeded, but member list refresh failed:",
          refreshError
        );

        showToast(
          `Invitation sent to ${username}, but the member list could not be refreshed.`,
          "info"
        );
      }
    } catch (error) {
      console.error("Unable to invite member:", error);

      const status = (
        error as { response?: { status?: number } }
      ).response?.status;

      const detail = getApiErrorDetail(error);
      const normalizedDetail = detail?.toLowerCase() || "";

      if (status === 400) {
        showToast(
          normalizedDetail.includes("project owner")
            ? "The project owner is already a project member."
            : detail || "Invalid invitation request.",
          "error"
        );
      } else if (status === 404) {
        showToast(detail || "User not found. Check the username.", "error");
      } else if (status === 409) {
        showToast(
          detail || "This user has already been invited or is a member.",
          "error"
        );
      } else if (status === 403) {
        showToast("You don't have permission to invite members.", "error");
      } else {
        showToast(
          detail || "Unable to send invitation. Please try again.",
          "error"
        );
      }
    } finally {
      setInviting(false);
    }
  }

  const completedTasks = tasks.filter(
    (task) =>
      task.status.toLowerCase() === "completed" ||
      task.status.toLowerCase() === "done"
  ).length;

  const progress =
    tasks.length === 0
      ? 0
      : Math.round((completedTasks / tasks.length) * 100);

  const recentTasks = useMemo(() => tasks.slice(0, 5), [tasks]);

  // CREATE TASK
  async function createTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const title = newTitle.trim();

    if (!title) {
      setCreateError("Task title is required.");
      return;
    }

    try {
      setCreating(true);
      setCreateError("");

      const response = await api.post<Task>(`/tasks/${projectId}`, {
        title,
        description: newDescription.trim(),
        priority: newPriority,
        due_date: newDueDate || null,
      });

      setTasks((current) => [response.data, ...current]);

      setNewTitle("");
      setNewDescription("");
      setNewPriority("medium");
      setNewDueDate("");
      setShowCreate(false);

      showToast("Task created successfully.", "success");
    } catch (error) {
      console.error("Task creation failed:", error);

      showToast(
        getApiErrorDetail(error) || "Unable to create task. Please try again.",
        "error"
      );
    } finally {
      setCreating(false);
    }
  }

  // TOGGLE TASK STATUS
  async function toggleTaskStatus(task: Task) {
    const currentStatus = task.status.toLowerCase();

    const nextStatus =
      currentStatus === "completed" || currentStatus === "done"
        ? "todo"
        : "completed";

    try {
      setUpdatingTask(task.id);

      const response = await api.patch<Task>(
        `/tasks/${projectId}/${task.id}`,
        {
          title: task.title,
          description: task.description || "",
          status: nextStatus,
          priority: task.priority,
          assigned_to: task.assigned_to ?? null,
          due_date: task.due_date ?? null,
        }
      );

      setTasks((current) =>
        current.map((item) =>
          item.id === task.id ? { ...item, ...response.data } : item
        )
      );

      setSelectedTask((current) =>
        current?.id === task.id
          ? { ...current, ...response.data }
          : current
      );

      showToast(
        nextStatus === "completed"
          ? "Task marked as completed."
          : "Task reopened.",
        "success"
      );
    } catch (error) {
      console.error("Unable to update task:", error);

      showToast(
        getApiErrorDetail(error) ||
          "Unable to update task. Please try again.",
        "error"
      );
    } finally {
      setUpdatingTask(null);
    }
  }

  // INVALID PROJECT ID
  if (!Number.isInteger(projectId) || projectId <= 0) {
    return (
      <main className="min-h-screen bg-[#fafafa] px-6 py-12 text-center text-sm text-red-600">
        Invalid project ID.
      </main>
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#fafafa] px-6 py-12 text-center text-sm text-[#858b96]">
        Loading project...
      </main>
    );
  }

  if (pageError || !project) {
    return (
      <main className="min-h-screen bg-[#fafafa] px-6 py-12 text-center">
        <p className="text-sm text-red-600">
          {pageError || "Project not found."}
        </p>

        <Link
          href="/projects"
          className="mt-4 inline-block text-sm font-medium text-[#526b91] hover:underline"
        >
          Back to projects
        </Link>
      </main>
    );
  }

  const isProjectOwner = currentUser?.id === project.user_id;

  return (
    <div className="min-h-screen bg-[#fafafa] text-[#252932]">
      <main className="mx-auto max-w-[1440px] px-6 py-8 lg:px-10">
        <Link
          href="/projects"
          className="mb-7 inline-flex items-center gap-2 text-sm text-[#858b96] transition hover:text-[#252932]"
        >
          <ArrowLeft size={16} />
          Projects
        </Link>

        {/* PROJECT HEADING */}
        <div className="flex flex-col justify-between gap-5 border-b border-[#e8e9ec] pb-7 sm:flex-row sm:items-start">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <span className="text-xs font-medium text-[#858b96]">
                PROJECT #{project.id}
              </span>

              <span className="text-[#d4d5d9]">/</span>

              <span
                className={`rounded px-2 py-1 text-[11px] font-medium ${getStatusStyle(
                  project.project_status
                )}`}
              >
                {getStatusLabel(project.project_status)}
              </span>
            </div>

            <h1 className="text-[27px] font-semibold tracking-[-0.8px]">
              {project.project_name}
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-[#858b96]">
              {project.project_description}
            </p>
          </div>

          <button
            onClick={() => {
              setCreateError("");
              setShowCreate(true);
              changeTab("Tasks");
            }}
            className="inline-flex h-9 items-center justify-center gap-2 self-start rounded-md bg-[#252932] px-3 text-sm font-medium text-white transition hover:bg-[#3b414d]"
          >
            <Plus size={15} />
            Add task
          </button>
        </div>

        {/* TABS */}
        <div className="mt-6 flex gap-7 overflow-x-auto border-b border-[#e8e9ec]">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => changeTab(tab)}
              className={`relative whitespace-nowrap pb-3 text-sm transition ${
                activeTab === tab
                  ? "font-medium text-[#252932]"
                  : "text-[#858b96] hover:text-[#252932]"
              }`}
            >
              {tab}

              {activeTab === tab && (
                <span className="absolute bottom-0 left-0 h-[2px] w-full bg-[#526b91]" />
              )}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {activeTab === "Overview" && (
          <div className="grid grid-cols-1 gap-8 py-7 lg:grid-cols-[1fr_310px]">
            <section>
              <div className="mb-7">
                <h2 className="text-base font-semibold">
                  Project progress
                </h2>

                <div className="mt-5 flex items-center justify-between text-sm">
                  <span className="text-[#858b96]">
                    {completedTasks} of {tasks.length} tasks completed
                  </span>

                  <span className="font-semibold tabular-nums">
                    {progress}%
                  </span>
                </div>

                <div className="mt-3 h-[6px] overflow-hidden rounded-full bg-[#e9eaed]">
                  <div
                    className="h-full rounded-full bg-[#526b91] transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <div className="border-t border-[#e8e9ec] pt-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-semibold">Recent tasks</h2>

                  <button
                    onClick={() => changeTab("Tasks")}
                    className="text-xs font-medium text-[#526b91] hover:underline"
                  >
                    View all
                  </button>
                </div>

                {recentTasks.length > 0 ? (
                  <div className="divide-y divide-[#e8e9ec]">
                    {recentTasks.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        updating={updatingTask === task.id}
                        onToggle={toggleTaskStatus}
                        onOpen={openTask}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState message="No tasks in this project yet." />
                )}
              </div>
            </section>

            <aside className="space-y-6 lg:border-l lg:border-[#e8e9ec] lg:pl-7">
              <div>
                <h2 className="mb-4 text-sm font-semibold">
                  Project details
                </h2>

                <DetailRow
                  icon={<FileText size={16} />}
                  label="Project ID"
                  value={`#${project.id}`}
                />

                <DetailRow
                  icon={<Users size={16} />}
                  label="Created by user"
                  value={`User #${project.user_id}`}
                />

                <DetailRow
                  icon={<Clock3 size={16} />}
                  label="Task count"
                  value={`${tasks.length} tasks`}
                />
              </div>
            </aside>
          </div>
        )}

        {/* TASKS */}
        {activeTab === "Tasks" && (
          <section className="py-7">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold">All tasks</h2>

                <p className="mt-1 text-xs text-[#858b96]">
                  {tasks.length} tasks in this project
                </p>
              </div>

              <button
                onClick={() => {
                  setCreateError("");
                  setShowCreate(true);
                }}
                className="inline-flex h-9 items-center gap-2 rounded-md bg-[#252932] px-3 text-sm font-medium text-white transition hover:bg-[#3c424e]"
              >
                <Plus size={15} />
                Add task
              </button>
            </div>

            <div className="overflow-hidden rounded-lg border border-[#e8e9ec] bg-white">
              <div className="grid grid-cols-[minmax(0,1fr)_110px] gap-3 border-b border-[#e8e9ec] bg-[#f7f7f8] px-4 py-3 text-xs font-medium text-[#858b96] sm:grid-cols-[minmax(0,1fr)_130px_100px]">
                <span>Task</span>
                <span>Status</span>
                <span className="hidden text-right sm:block">Priority</span>
              </div>

              {tasks.map((task) => (
                <div
                  key={task.id}
                  className="grid grid-cols-[minmax(0,1fr)_110px] items-center gap-3 border-b border-[#f0f0f2] px-4 py-4 last:border-0 sm:grid-cols-[minmax(0,1fr)_130px_100px]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {task.status.toLowerCase() === "completed" ||
                    task.status.toLowerCase() === "done" ? (
                      <CheckCircle2
                        size={16}
                        className="shrink-0 text-[#64866d]"
                      />
                    ) : (
                      <Circle
                        size={16}
                        className="shrink-0 text-[#b5b8c0]"
                      />
                    )}

                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => openTask(task)}
                        className="block max-w-full truncate text-left text-sm font-medium hover:text-[#526b91] hover:underline"
                      >
                        {task.title}
                      </button>

                      {task.description && (
                        <p className="mt-1 truncate text-xs text-[#9297a1]">
                          {task.description}
                        </p>
                      )}

                      {task.due_date && (
                        <p className="mt-1 text-[11px] text-[#858b96]">
                          Due {formatDueDate(task.due_date)}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    disabled={updatingTask === task.id}
                    onClick={() => toggleTaskStatus(task)}
                    className={`w-fit rounded px-2 py-1 text-[11px] font-medium disabled:opacity-50 ${getStatusStyle(
                      task.status
                    )}`}
                  >
                    {updatingTask === task.id
                      ? "Updating..."
                      : getStatusLabel(task.status)}
                  </button>

                  <span className="hidden text-right text-xs capitalize text-[#858b96] sm:block">
                    {task.priority || "—"}
                  </span>
                </div>
              ))}

              {tasks.length === 0 && (
                <EmptyState message="No tasks yet. Add your first task to get started." />
              )}
            </div>

            <p className="mt-3 text-xs text-[#858b96]">
              Click a task title to view its details. Click its status to mark
              it completed or reopen it.
            </p>
          </section>
        )}

        {/* MEMBERS */}
        {activeTab === "Members" && (
          <section className="max-w-3xl py-7">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold">Project members</h2>
                <p className="mt-1 text-xs text-[#858b96]">
                  People invited to or working on this project.
                </p>
              </div>

              <button
                onClick={() => {
                  setInviteError("");
                  setShowInvite(true);
                }}
                className="inline-flex h-9 shrink-0 items-center gap-2 rounded-md bg-[#252932] px-3 text-sm font-medium text-white transition hover:bg-[#3b414d]"
              >
                <Plus size={15} />
                Invite member
              </button>
            </div>

            {membersLoading ? (
              <div className="py-12 text-center text-sm text-[#858b96]">
                Loading members...
              </div>
            ) : membersError ? (
              <div className="rounded-lg border border-[#e8e9ec] bg-white px-5 py-8 text-center">
                <p className="text-sm text-[#858b96]">{membersError}</p>
              </div>
            ) : members.length === 0 ? (
              <div className="rounded-lg border border-[#e8e9ec] bg-white px-5 py-12 text-center">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#f1f2f4] text-[#858b96]">
                  <Users size={19} />
                </div>

                <h3 className="text-sm font-medium">No members yet</h3>

                <p className="mt-1 text-xs text-[#9297a1]">
                  Project members and invitations will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-[#e8e9ec] bg-white">
                <div className="grid grid-cols-[minmax(0,1fr)_110px_90px] gap-3 border-b border-[#e8e9ec] bg-[#f7f7f8] px-4 py-3 text-xs font-medium text-[#858b96]">
                  <span>Member</span>
                  <span>Role</span>
                  <span>Status</span>
                </div>

                {members.map((member) => {
                  const canChangeRole =
                    isProjectOwner &&
                    member.status === "accepted" &&
                    member.user_id !== project.user_id;

                  return (
                    <div
                      key={member.id}
                      className="grid grid-cols-[minmax(0,1fr)_110px_90px] items-center gap-3 border-b border-[#f0f0f2] px-4 py-4 last:border-0"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#eef1f5] text-[#526b91]">
                          <UserRound size={17} />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">
                            {member.username}
                          </p>

                          <p className="mt-0.5 text-[11px] text-[#9297a1]">
                            User #{member.user_id}
                          </p>
                        </div>
                      </div>

                      {canChangeRole ? (
                        <select
                          value={member.role}
                          disabled={updatingRole === member.user_id}
                          onChange={(event) =>
                            updateMemberRole(member, event.target.value)
                          }
                          aria-label={`Change ${member.username}'s role`}
                          className="h-8 w-full rounded-md border border-[#e5e7eb] bg-white px-2 text-xs capitalize text-[#424854] outline-none transition focus:border-[#8a9bb9] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                        </select>
                      ) : (
                        <span className="text-xs capitalize text-[#606875]">
                          {member.role}
                        </span>
                      )}

                      <span
                        className={`w-fit rounded px-2 py-1 text-[10px] font-medium capitalize ${getMemberStatusStyle(
                          member.status
                        )}`}
                      >
                        {member.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {isProjectOwner && (
              <p className="mt-3 text-xs text-[#858b96]">
                You can change the role of accepted members. Pending
                invitations cannot be assigned a role yet.
              </p>
            )}
          </section>
        )}

        {/* ACTIVITY */}
        {activeTab === "Activity" && (
          <section className="max-w-2xl py-7">
            <h2 className="mb-1 text-base font-semibold">
              Project activity
            </h2>

            <p className="mb-7 text-xs text-[#858b96]">
              Recent updates from your project team.
            </p>

            {activities.length === 0 ? (
              <EmptyState message="No activity recorded for this project yet." />
            ) : (
              <div className="space-y-6">
                {activities.map((activity) => (
                  <div key={activity.id} className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#edf0f4] text-[#526b91]">
                      <Clock3 size={15} />
                    </div>

                    <div>
                      <p className="text-sm text-[#424854]">
                        {activity.description}
                      </p>

                      <p className="mt-1 text-xs text-[#999da6]">
                        {activity.user_id === currentUser?.id
                          ? currentUser.username
                          : members.find(
                              (member) =>
                                member.user_id === activity.user_id
                            )?.username ?? `User #${activity.user_id}`}{" "}
                        ·{" "}
                        {new Date(activity.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* INVITE MEMBER DIALOG */}
      {showInvite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-[420px] rounded-lg border border-[#e8e9ec] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">
                Invite a member
              </h2>

              <button
                type="button"
                onClick={() => {
                  setShowInvite(false);
                  setInviteError("");
                }}
                aria-label="Close dialog"
                className="rounded p-1 text-[#858b96] hover:bg-[#f0f1f3]"
              >
                <X size={17} />
              </button>
            </div>

            <p className="mt-1 text-xs text-[#9297a1]">
              Invite an existing TeamUp user to this project.
            </p>

            <form onSubmit={inviteMember} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Username
                </label>

                <input
                  autoFocus
                  required
                  value={inviteUsername}
                  onChange={(event) => {
                    setInviteUsername(event.target.value);
                    if (inviteError) setInviteError("");
                  }}
                  placeholder="Enter TeamUp username"
                  className="h-10 w-full rounded-md border border-[#e5e7eb] px-3 text-sm outline-none focus:border-[#8a9bb9]"
                />
              </div>

              {inviteError && (
                <p role="alert" className="text-xs text-red-600">
                  {inviteError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#eceef0] pt-4">
                <button
                  type="button"
                  disabled={inviting}
                  onClick={() => {
                    setShowInvite(false);
                    setInviteError("");
                  }}
                  className="rounded-md border border-[#e5e7eb] px-4 py-2 text-xs font-medium text-[#606875] hover:bg-[#f7f7f8]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={inviting}
                  className="rounded-md bg-[#252932] px-4 py-2 text-xs font-medium text-white hover:bg-[#3b414d] disabled:opacity-50"
                >
                  {inviting ? "Sending..." : "Send invitation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE TASK DIALOG */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-[440px] rounded-lg border border-[#e8e9ec] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Create task</h2>

              <button
                type="button"
                onClick={() => {
                  setShowCreate(false);
                  setCreateError("");
                }}
                aria-label="Close dialog"
                className="rounded p-1 text-[#858b96] hover:bg-[#f0f1f3]"
              >
                <X size={17} />
              </button>
            </div>

            <p className="mt-1 text-xs text-[#9297a1]">
              Add a task to {project.project_name}.
            </p>

            <form className="mt-6 space-y-4" onSubmit={createTask}>
              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Task title
                </label>

                <input
                  required
                  autoFocus
                  maxLength={150}
                  value={newTitle}
                  onChange={(event) => setNewTitle(event.target.value)}
                  placeholder="e.g. Build authentication API"
                  className="h-10 w-full rounded-md border border-[#e5e7eb] px-3 text-sm outline-none focus:border-[#8a9bb9]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Description
                </label>

                <textarea
                  value={newDescription}
                  onChange={(event) => setNewDescription(event.target.value)}
                  placeholder="Describe what needs to be done..."
                  rows={3}
                  className="w-full resize-none rounded-md border border-[#e5e7eb] px-3 py-2 text-sm outline-none focus:border-[#8a9bb9]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Priority
                </label>

                <select
                  value={newPriority}
                  onChange={(event) => setNewPriority(event.target.value)}
                  className="h-10 w-full rounded-md border border-[#e5e7eb] bg-white px-3 text-sm outline-none focus:border-[#8a9bb9]"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Due date
                </label>

                <input
                  type="date"
                  value={newDueDate}
                  onChange={(event) => setNewDueDate(event.target.value)}
                  className="h-10 w-full rounded-md border border-[#e5e7eb] bg-white px-3 text-sm outline-none focus:border-[#8a9bb9]"
                />
              </div>

              {createError && (
                <p role="alert" className="text-xs text-red-600">
                  {createError}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#eceef0] pt-4">
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => {
                    setShowCreate(false);
                    setCreateError("");
                  }}
                  className="rounded-md border border-[#e5e7eb] px-4 py-2 text-xs font-medium text-[#606875] hover:bg-[#f7f7f8]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-md bg-[#252932] px-4 py-2 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creating ? "Creating..." : "Create task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TASK DETAILS AND EDIT DIALOG */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-[480px] rounded-lg border border-[#e8e9ec] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">
                {editingTask ? "Edit task" : "Task details"}
              </h2>

              <button
                type="button"
                onClick={() => {
                  setSelectedTask(null);
                  setEditingTask(false);
                  setTaskActionError("");
                }}
                aria-label="Close dialog"
                className="rounded p-1 text-[#858b96] hover:bg-[#f0f1f3]"
              >
                <X size={17} />
              </button>
            </div>

            {editingTask ? (
              <form onSubmit={saveTaskChanges} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium">
                    Task title
                  </label>

                  <input
                    required
                    maxLength={150}
                    value={editTitle}
                    onChange={(event) => setEditTitle(event.target.value)}
                    className="h-10 w-full rounded-md border border-[#e5e7eb] px-3 text-sm outline-none focus:border-[#8a9bb9]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium">
                    Description
                  </label>

                  <textarea
                    rows={4}
                    value={editDescription}
                    onChange={(event) => setEditDescription(event.target.value)}
                    className="w-full resize-none rounded-md border border-[#e5e7eb] px-3 py-2 text-sm outline-none focus:border-[#8a9bb9]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium">
                    Status
                  </label>

                  <select
                    value={editStatus}
                    onChange={(event) => setEditStatus(event.target.value)}
                    className="h-10 w-full rounded-md border border-[#e5e7eb] bg-white px-3 text-sm"
                  >
                    <option value="todo">To do</option>
                    <option value="in_progress">In progress</option>
                    <option value="completed">Completed</option>
                    <option value="on_hold">On hold</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium">
                    Priority
                  </label>

                  <select
                    value={editPriority}
                    onChange={(event) => setEditPriority(event.target.value)}
                    className="h-10 w-full rounded-md border border-[#e5e7eb] bg-white px-3 py-2 text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium">
                    Due date
                  </label>

                  <input
                    type="date"
                    value={editDueDate}
                    onChange={(event) => setEditDueDate(event.target.value)}
                    className="h-10 w-full rounded-md border border-[#e5e7eb] bg-white px-3 text-sm outline-none focus:border-[#8a9bb9]"
                  />
                </div>

                {taskActionError && (
                  <p role="alert" className="text-xs text-red-600">
                    {taskActionError}
                  </p>
                )}

                <div className="flex justify-end gap-2 border-t border-[#eceef0] pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTask(false);
                      setTaskActionError("");
                    }}
                    disabled={savingTask}
                    className="rounded-md border border-[#e5e7eb] px-4 py-2 text-xs font-medium"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={savingTask}
                    className="rounded-md bg-[#252932] px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
                  >
                    {savingTask ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-6">
                <h3 className="text-lg font-semibold">
                  {selectedTask.title}
                </h3>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#737781]">
                  {selectedTask.description || "No description provided."}
                </p>

                <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#e8e9ec] py-4">
                  <div>
                    <p className="text-xs text-[#9297a1]">Status</p>
                    <span
                      className={`mt-2 inline-block rounded px-2 py-1 text-xs font-medium ${getStatusStyle(
                        selectedTask.status
                      )}`}
                    >
                      {getStatusLabel(selectedTask.status)}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs text-[#9297a1]">Priority</p>
                    <p className="mt-2 text-sm font-medium capitalize">
                      {selectedTask.priority}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-[#9297a1]">Task ID</p>
                    <p className="mt-2 text-sm font-medium">
                      #{selectedTask.id}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-[#9297a1]">Assigned to</p>
                    <p className="mt-2 text-sm font-medium">
                      {selectedTask.assigned_to
                        ? `User #${selectedTask.assigned_to}`
                        : "Unassigned"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-[#9297a1]">Due date</p>
                    <p className="mt-2 text-sm font-medium">
                      {formatDueDate(selectedTask.due_date)}
                    </p>
                  </div>
                </div>

                {taskActionError && (
                  <p role="alert" className="mt-4 text-xs text-red-600">
                    {taskActionError}
                  </p>
                )}

                <div className="mt-5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={deleteTask}
                    disabled={deletingTask}
                    className="rounded-md border border-[#eadada] px-3 py-2 text-xs font-medium text-[#a34f4f] hover:bg-[#fbf4f4] disabled:opacity-50"
                  >
                    {deletingTask ? "Deleting..." : "Delete task"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditTitle(selectedTask.title);
                      setEditDescription(selectedTask.description || "");
                      setEditStatus(selectedTask.status);
                      setEditPriority(selectedTask.priority);
                      setEditDueDate(selectedTask.due_date || "");
                      setTaskActionError("");
                      setEditingTask(true);
                    }}
                    className="rounded-md bg-[#252932] px-4 py-2 text-xs font-medium text-white hover:bg-[#3b414d]"
                  >
                    Edit task
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function TaskRow({
  task,
  updating,
  onToggle,
  onOpen,
}: {
  task: Task;
  updating: boolean;
  onToggle: (task: Task) => void;
  onOpen: (task: Task) => void;
}) {
  const isCompleted =
    task.status.toLowerCase() === "completed" ||
    task.status.toLowerCase() === "done";

  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <button
          disabled={updating}
          onClick={() => onToggle(task)}
          aria-label={`Change status of ${task.title}`}
          className="shrink-0 disabled:opacity-50"
        >
          {isCompleted ? (
            <CheckCircle2 size={17} className="text-[#64866d]" />
          ) : (
            <Clock3 size={17} className="text-[#526b91]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onOpen(task)}
          className="truncate text-left text-sm text-[#424854] hover:text-[#526b91] hover:underline"
        >
          {task.title}
        </button>
      </div>

      <span
        className={`shrink-0 rounded px-2 py-1 text-[10px] font-medium ${getStatusStyle(
          task.status
        )}`}
      >
        {getStatusLabel(task.status)}
      </span>
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="text-[#9297a1]">{icon}</span>

      <div className="min-w-0">
        <p className="text-[11px] text-[#9297a1]">{label}</p>
        <p className="mt-1 text-sm font-medium">{value}</p>
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="px-5 py-12 text-center">
      <p className="text-sm text-[#858b96]">{message}</p>
    </div>
  );
}
