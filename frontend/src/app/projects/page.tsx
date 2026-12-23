
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import {
  Search,
  Plus,
  FolderKanban,
  X,
  MoreHorizontal,
  Pencil,
  Trash2,
  Users,
  Clock3,
} from "lucide-react";

interface ProjectMember {
  user_id: number;
  username: string;
  role: string;
}

interface Project {
  id: number;
  project_name: string;
  project_description: string;
  project_status: string;
  user_id: number;
  total_tasks: number;
  completed_tasks: number;
  progress: number;
  members: ProjectMember[];
  last_activity: string | null;
}

const filters = [
  "All projects",
  "Active",
  "Planning",
  "Completed",
  "On hold",
];

function getStatusLabel(status: string) {
  const normalized = status.toLowerCase().replace(/[_-]/g, " ");

  if (normalized === "active" || normalized === "in progress") return "Active";
  if (normalized === "on hold") return "On hold";

  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function getStatusStyle(status: string) {
  switch (getStatusLabel(status)) {
    case "Active":
      return "bg-[#edf3ff] text-[#47658f]";
    case "Planning":
      return "bg-[#faf3e7] text-[#92713b]";
    case "Completed":
      return "bg-[#edf5ef] text-[#52765b]";
    case "On hold":
      return "bg-[#f0f1f3] text-[#737b86]";
    default:
      return "bg-[#f0f1f3] text-[#606875]";
  }
}

function getInitials(username: string) {
  const parts = username.trim().split(/[\s._-]+/).filter(Boolean);

  if (parts.length > 1) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  return username.slice(0, 2).toUpperCase();
}

function formatLastActivity(value: string | null) {
  if (!value) return "No activity";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown";

  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: date.getFullYear() !== new Date().getFullYear()
      ? "numeric"
      : undefined,
  });
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All projects");

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [openMenu, setOpenMenu] = useState<number | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");

  const [deletingId, setDeletingId] = useState<number | null>(null);

  async function fetchProjects() {
    try {
      setLoading(true);
      setPageError("");

      const response = await api.get<Project[]>("/projects/summary");
      setProjects(response.data);
    } catch (error) {
      console.error("Unable to fetch projects:", error);
      setPageError("Unable to load projects. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        console.log("Loading projects...");

        const projectsResponse = await api.get<Project[]>("/projects/summary");

        if (!mounted) return;

        console.log("Projects loaded:", projectsResponse.data);
        setProjects(projectsResponse.data);
        setPageError("");
      } catch (error) {
        console.error("Projects summary request failed:", error);

        if (mounted) {
          setPageError("Unable to load projects. Please try again.");
        }
      }

      try {
        console.log("Loading current user...");

        const userResponse = await api.get("/users/me");

        if (!mounted) return;

        console.log("Current user loaded:", userResponse.data);
        setCurrentUserId(userResponse.data.id);
      } catch (error) {
        console.error("Current user request failed:", error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      mounted = false;
    };
  }, []);

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const query = search.toLowerCase();

      const matchesSearch =
        project.project_name.toLowerCase().includes(query) ||
        project.project_description.toLowerCase().includes(query);

      const matchesFilter =
        filter === "All projects" ||
        getStatusLabel(project.project_status) === filter;

      return matchesSearch && matchesFilter;
    });
  }, [projects, search, filter]);

  async function createProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = newName.trim();
    const description = newDescription.trim();

    if (!name) {
      setCreateError("Project name is required.");
      return;
    }

    try {
      setCreating(true);
      setCreateError("");

      await api.post("/projects/", {
        project_name: name,
        project_description: description || "No description added.",
        project_status: "active",
      });

      await fetchProjects();

      setNewName("");
      setNewDescription("");
      setShowCreate(false);
    } catch (error) {
      console.error("Project creation failed:", error);
      setCreateError("Unable to create project. Please try again.");
    } finally {
      setCreating(false);
    }
  }

  function openEdit(project: Project) {
    setEditingProject(project);
    setEditName(project.project_name);
    setEditDescription(project.project_description);
    setEditError("");
    setOpenMenu(null);
  }

  async function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingProject) return;

    if (editName.trim().length < 3) {
      setEditError("Project name must contain at least 3 characters.");
      return;
    }

    try {
      setSavingEdit(true);
      setEditError("");

      await api.patch(`/projects/${editingProject.id}`, {
        project_name: editName.trim(),
        project_description: editDescription.trim() || "No description added.",
      });

      setEditingProject(null);
      await fetchProjects();
    } catch (error) {
      console.error("Project update failed:", error);
      setEditError("Unable to update project. Please try again.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function deleteProject(project: Project) {
    const confirmed = window.confirm(
      `Delete "${project.project_name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(project.id);
      setOpenMenu(null);

      await api.delete(`/projects/${project.id}`);

      setProjects((current) =>
        current.filter((item) => item.id !== project.id)
      );
    } catch (error) {
      console.error("Project deletion failed:", error);
      window.alert("Unable to delete this project. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }

  const activeCount = projects.filter(
    (project) => getStatusLabel(project.project_status) === "Active"
  ).length;

  const planningCount = projects.filter(
    (project) => getStatusLabel(project.project_status) === "Planning"
  ).length;

  const completedCount = projects.filter(
    (project) => getStatusLabel(project.project_status) === "Completed"
  ).length;

  return (
    <main className="min-h-screen bg-[#fafafa] px-5 py-7 text-[#252932] sm:px-7">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.04em] text-[#9297a1]">
              WORKSPACE <span className="mx-1.5">/</span> PROJECTS
            </p>

            <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.7px]">
              Projects
            </h1>

            <p className="mt-1 text-[13px] text-[#858b96]">
              Manage your team&apos;s work in one place.
            </p>
          </div>

          <button
            onClick={() => {
              setCreateError("");
              setShowCreate(true);
            }}
            className="flex h-9 items-center gap-2 rounded-md bg-[#252932] px-3.5 text-xs font-medium text-white transition hover:bg-[#3b414d]"
          >
            <Plus size={15} />
            Create project
          </button>
        </div>

        <div className="mt-7 flex flex-wrap items-center rounded-lg border border-[#e8e9ec] bg-white">
          {[
            { label: "Total projects", value: projects.length },
            { label: "Active", value: activeCount },
            { label: "Planning", value: planningCount },
            { label: "Completed", value: completedCount },
          ].map((item, index) => (
            <div
              key={item.label}
              className={`min-w-[50%] flex-1 px-5 py-4 sm:min-w-0 ${
                index > 0 ? "border-l border-[#eceef0]" : ""
              }`}
            >
              <p className="text-[11px] text-[#858b96]">{item.label}</p>
              <p className="mt-1.5 text-[22px] font-semibold tabular-nums tracking-[-0.5px]">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-[320px]">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9297a1]"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search projects..."
              className="h-9 w-full rounded-md border border-[#e5e7eb] bg-white pl-9 pr-3 text-xs outline-none transition placeholder:text-[#a0a5ae] focus:border-[#aeb8c8]"
            />
          </div>

          <div className="inline-flex w-fit flex-wrap items-center gap-0.5 rounded-md bg-[#f0f1f3] p-1">
            {filters.map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`h-7 rounded px-3 text-[11px] font-medium transition ${
                  filter === status
                    ? "bg-white text-[#343944] shadow-sm"
                    : "text-[#737b86] hover:text-[#343944]"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 overflow-x-auto rounded-lg border border-[#e8e9ec] bg-white">
          <div className="grid min-w-[850px] grid-cols-[minmax(240px,1.8fr)_minmax(150px,1fr)_minmax(130px,0.8fr)_120px_36px] items-center gap-4 border-b border-[#eceef0] bg-[#fcfcfc] px-5 py-3 text-[10px] font-semibold tracking-wider text-[#969ca6]">
            <span>PROJECT</span>
            <span>PROGRESS</span>
            <span>TEAM</span>
            <span>STATUS</span>
            <span />
          </div>

          {loading && (
            <div className="px-5 py-14 text-center text-xs text-[#858b96]">
              Loading projects...
            </div>
          )}

          {!loading && pageError && (
            <div className="px-5 py-12 text-center">
              <p className="text-sm text-red-600">{pageError}</p>
              <button
                onClick={fetchProjects}
                className="mt-3 text-xs font-medium text-[#526b91] hover:underline"
              >
                Try again
              </button>
            </div>
          )}

          {!loading &&
            !pageError &&
            filteredProjects.map((project) => {
              const isOwner = currentUserId === project.user_id;

              return (
                <div
                  key={project.id}
                  className="grid min-w-[850px] grid-cols-[minmax(240px,1.8fr)_minmax(150px,1fr)_minmax(130px,0.8fr)_120px_36px] items-center gap-4 border-b border-[#f0f1f3] px-5 py-4 last:border-0 hover:bg-[#fcfcfd]"
                >
                  <Link
                    href={`/projects/${project.id}`}
                    className="flex min-w-0 items-center gap-3"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#f1f3f6] text-[#586273]">
                      <FolderKanban size={16} />
                    </div>

                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-[#343944]">
                        {project.project_name}
                      </p>
                      <p className="mt-1 truncate text-[12px] text-[#969ca6]">
                        {project.project_description}
                      </p>
                      <p className="mt-1 flex items-center gap-1 text-[10px] text-[#a0a5ae]">
                        <Clock3 size={11} />
                        {formatLastActivity(project.last_activity)}
                      </p>
                    </div>
                  </Link>

                  <div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium tabular-nums text-[#4b5360]">
                        {project.progress}%
                      </span>
                      <span className="text-[#969ca6]">
                        {project.completed_tasks}/{project.total_tasks} tasks
                      </span>
                    </div>

                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#edf0f2]">
                      <div
                        className="h-full rounded-full bg-[#7d8da6] transition-all"
                        style={{
                          width: `${Math.min(100, Math.max(0, project.progress))}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center">
                    {project.members.length > 0 ? (
                      <div className="flex items-center -space-x-2">
                        {project.members.slice(0, 4).map((member) => (
                          <div
                            key={member.user_id}
                            title={`${member.username} · ${member.role}`}
                            className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#e9edf2] text-[9px] font-semibold text-[#536174]"
                          >
                            {getInitials(member.username)}
                          </div>
                        ))}
                        {project.members.length > 4 && (
                          <span className="ml-2 text-[10px] text-[#858b96]">
                            +{project.members.length - 4}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="flex items-center gap-1 text-[11px] text-[#a0a5ae]">
                        <Users size={13} />
                        No members
                      </span>
                    )}
                  </div>

                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-[10px] font-medium ${getStatusStyle(
                        project.project_status
                      )}`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                      {getStatusLabel(project.project_status)}
                    </span>
                  </div>

                  <div className="relative flex justify-end">
                    {isOwner && (
                      <button
                        onClick={() =>
                          setOpenMenu(
                            openMenu === project.id ? null : project.id
                          )
                        }
                        aria-label="Project actions"
                        className="rounded-md p-1.5 text-[#9297a1] hover:bg-[#f0f1f3] hover:text-[#343944]"
                      >
                        <MoreHorizontal size={17} />
                      </button>
                    )}

                    {openMenu === project.id && isOwner && (
                      <div className="absolute right-0 top-9 z-20 w-36 rounded-md border border-[#e8e9ec] bg-white p-1 shadow-lg">
                        <button
                          onClick={() => openEdit(project)}
                          className="flex w-full items-center gap-2 rounded px-2.5 py-2 text-left text-xs text-[#4b5360] hover:bg-[#f5f6f7]"
                        >
                          <Pencil size={13} />
                          Edit project
                        </button>
                        <button
                          onClick={() => deleteProject(project)}
                          disabled={deletingId === project.id}
                          className="flex w-full items-center gap-2 rounded px-2.5 py-2 text-left text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 size={13} />
                          {deletingId === project.id ? "Deleting..." : "Delete"}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

          {!loading && !pageError && filteredProjects.length === 0 && (
            <div className="flex flex-col items-center px-5 py-14 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f1f2f3] text-[#9297a1]">
                <FolderKanban size={19} strokeWidth={1.7} />
              </div>

              <p className="mt-3 text-sm font-medium text-[#343944]">
                {projects.length === 0
                  ? "No projects yet"
                  : "No projects found"}
              </p>
              <p className="mt-1 text-xs text-[#9297a1]">
                {projects.length === 0
                  ? "Create your first project to get started."
                  : "Try another search or change your filter."}
              </p>
            </div>
          )}
        </div>

        <p className="mt-3 text-[11px] text-[#a0a5ae]">
          Showing {filteredProjects.length} of {projects.length} projects
        </p>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-[440px] rounded-lg border border-[#e8e9ec] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Create project</h2>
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
              Start a new project in your workspace.
            </p>

            <form className="mt-6 space-y-4" onSubmit={createProject}>
              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Project name
                </label>
                <input
                  required
                  autoFocus
                  maxLength={100}
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  placeholder="e.g. Website Redesign"
                  className="h-10 w-full rounded-md border border-[#e5e7eb] px-3 text-sm outline-none focus:border-[#aeb8c8]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Description
                </label>
                <textarea
                  value={newDescription}
                  onChange={(event) => setNewDescription(event.target.value)}
                  placeholder="What is this project about?"
                  rows={3}
                  className="w-full resize-none rounded-md border border-[#e5e7eb] px-3 py-2 text-sm outline-none focus:border-[#aeb8c8]"
                />
              </div>

              {createError && (
                <p className="text-xs text-red-600">{createError}</p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#eceef0] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreate(false);
                    setCreateError("");
                  }}
                  disabled={creating}
                  className="rounded-md border border-[#e5e7eb] px-4 py-2 text-xs font-medium text-[#606875] hover:bg-[#f7f7f8]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-md bg-[#252932] px-4 py-2 text-xs font-medium text-white hover:bg-[#3b414d] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creating ? "Creating..." : "Create project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-[440px] rounded-lg border border-[#e8e9ec] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Edit project</h2>
              <button
                type="button"
                onClick={() => setEditingProject(null)}
                aria-label="Close dialog"
                className="rounded p-1 text-[#858b96] hover:bg-[#f0f1f3]"
              >
                <X size={17} />
              </button>
            </div>

            <form className="mt-6 space-y-4" onSubmit={saveEdit}>
              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Project name
                </label>
                <input
                  required
                  minLength={3}
                  maxLength={100}
                  value={editName}
                  onChange={(event) => setEditName(event.target.value)}
                  className="h-10 w-full rounded-md border border-[#e5e7eb] px-3 text-sm outline-none focus:border-[#aeb8c8]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium">
                  Description
                </label>
                <textarea
                  value={editDescription}
                  onChange={(event) => setEditDescription(event.target.value)}
                  rows={3}
                  className="w-full resize-none rounded-md border border-[#e5e7eb] px-3 py-2 text-sm outline-none focus:border-[#aeb8c8]"
                />
              </div>

              {editError && (
                <p className="text-xs text-red-600">{editError}</p>
              )}

              <div className="flex justify-end gap-2 border-t border-[#eceef0] pt-4">
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  disabled={savingEdit}
                  className="rounded-md border border-[#e5e7eb] px-4 py-2 text-xs font-medium text-[#606875] hover:bg-[#f7f7f8]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-md bg-[#252932] px-4 py-2 text-xs font-medium text-white hover:bg-[#3b414d] disabled:opacity-50"
                >
                  {savingEdit ? "Saving..." : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
