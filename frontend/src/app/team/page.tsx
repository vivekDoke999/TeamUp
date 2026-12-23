
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import api from "@/lib/api";
import {
  Users,
  FolderKanban,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

interface Project {
  id: number;
  project_name: string;
  project_description: string;
  project_status: string;
  user_id: number;
}

interface ProjectMember {
  id: number;
  project_id: number;
  user_id: number;
  username: string;
  role: string;
  status: string;
}

interface ProjectTeam {
  project: Project;
  members: ProjectMember[];
  error: boolean;
}

export default function TeamPage() {
  const [projectTeams, setProjectTeams] = useState<ProjectTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchTeamData() {
      try {
        setLoading(true);
        setPageError("");

        const projectResponse = await api.get<Project[]>("/projects/");
        const projects = projectResponse.data;

        const results = await Promise.all(
          projects.map(async (project) => {
            try {
              const response = await api.get<ProjectMember[]>(
                `/projects/${project.id}/members`
              );

              return {
                project,
                members: response.data,
                error: false,
              };
            } catch (error) {
              console.error(
                `Unable to load members for project ${project.id}:`,
                error
              );

              return {
                project,
                members: [],
                error: true,
              };
            }
          })
        );

        if (!cancelled) {
          setProjectTeams(results);
        }
      } catch (error) {
        console.error("Unable to load team data:", error);

        if (!cancelled) {
          setPageError("Unable to load projects. Please try again.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchTeamData();

    return () => {
      cancelled = true;
    };
  }, []);

  const allMembers = projectTeams.flatMap((team) => team.members);

  const acceptedCount = allMembers.filter(
    (member) => member.status.toLowerCase() === "accepted"
  ).length;

  const pendingCount = allMembers.filter(
    (member) => member.status.toLowerCase() === "pending"
  ).length;

  function getInitials(username: string) {
    return username.slice(0, 2).toUpperCase();
  }

  function getRoleStyle(role: string) {
    switch (role.toLowerCase()) {
      case "admin":
        return "bg-purple-50 text-purple-700";
      case "manager":
        return "bg-blue-50 text-blue-700";
      default:
        return "bg-slate-100 text-slate-600";
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f9fb] px-6 py-8 md:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-[#9297a1]">
            Organization / Team
          </p>

          <h1 className="text-2xl font-semibold tracking-tight text-[#20242c]">
            Team
          </h1>

          <p className="mt-2 text-sm text-[#777e89]">
            View members and their roles across your projects.
          </p>
        </div>

        {/* Connected statistics bar */}
        <div className="mb-7 overflow-hidden rounded-lg border border-[#e8e9ec] bg-white">
          <div className="grid grid-cols-1 divide-y divide-[#e8e9ec] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm text-[#777e89]">Projects</p>
                <p className="mt-2 text-2xl font-semibold text-[#20242c]">
                  {projectTeams.length}
                </p>
              </div>
              <FolderKanban size={18} className="shrink-0 text-[#9297a1]" />
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm text-[#777e89]">
                  Accepted memberships
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#20242c]">
                  {acceptedCount}
                </p>
              </div>
              <CheckCircle2 size={18} className="shrink-0 text-[#9297a1]" />
            </div>

            <div className="flex items-center justify-between gap-4 px-5 py-4">
              <div>
                <p className="text-sm text-[#777e89]">
                  Pending invitations
                </p>
                <p className="mt-2 text-2xl font-semibold text-[#20242c]">
                  {pendingCount}
                </p>
              </div>
              <Clock size={18} className="shrink-0 text-[#9297a1]" />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="rounded-lg border border-[#e8e9ec] bg-white p-10 text-center text-sm text-[#777e89]">
            Loading team members...
          </div>
        ) : pageError ? (
          <div className="rounded-lg border border-red-100 bg-white p-8 text-center">
            <AlertCircle className="mx-auto mb-3 text-red-500" size={24} />
            <p className="text-sm text-red-600">{pageError}</p>
          </div>
        ) : projectTeams.length === 0 ? (
          <div className="rounded-lg border border-[#e8e9ec] bg-white px-6 py-14 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#f1f2f3]">
              <Users size={21} className="text-[#9297a1]" />
            </div>

            <h2 className="text-base font-semibold text-[#303540]">
              No projects found
            </h2>

            <p className="mt-2 text-sm text-[#9297a1]">
              Create a project to start building your team.
            </p>

            <Link
              href="/projects"
              className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-[#59677d] hover:text-[#20242c]"
            >
              View projects <ArrowRight size={15} />
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {projectTeams.map((team) => {
              const acceptedMembers = team.members.filter(
                (member) => member.status.toLowerCase() === "accepted"
              );

              const pendingMembers = team.members.filter(
                (member) => member.status.toLowerCase() === "pending"
              );

              return (
                <section
                  key={team.project.id}
                  className="overflow-hidden rounded-lg border border-[#e8e9ec] bg-white"
                >
                  <div className="flex flex-col gap-2 border-b border-[#eef0f2] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-sm font-semibold text-[#303540]">
                        {team.project.project_name}
                      </h2>
                      <p className="mt-1 text-xs text-[#9297a1]">
                        {team.members.length} membership
                        {team.members.length !== 1 ? "s" : ""}
                      </p>
                    </div>

                    <Link
                      href={`/projects/${team.project.id}`}
                      className="flex items-center gap-1 text-xs font-medium text-[#59677d] hover:text-[#20242c]"
                    >
                      View project <ArrowRight size={14} />
                    </Link>
                  </div>

                  {team.error ? (
                    <div className="flex items-center gap-2 px-5 py-5 text-sm text-amber-700">
                      <AlertCircle size={17} />
                      Unable to load members for this project. Check your access.
                    </div>
                  ) : (
                    <div className="p-5">
                      <div className="mb-5">
                        <div className="mb-3 flex items-center gap-2">
                          <CheckCircle2 size={16} className="text-emerald-600" />
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#606875]">
                            Accepted ({acceptedMembers.length})
                          </h3>
                        </div>

                        {acceptedMembers.length === 0 ? (
                          <p className="text-xs text-[#9297a1]">
                            No accepted members.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {acceptedMembers.map((member) => (
                              <div
                                key={member.id}
                                className="flex items-center justify-between gap-3 rounded-md border border-[#eef0f2] px-3 py-3"
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e9edf5] text-xs font-semibold text-[#46536b]">
                                    {getInitials(member.username)}
                                  </div>
                                  <span className="truncate text-sm font-medium text-[#303540]">
                                    {member.username}
                                  </span>
                                </div>

                                <span
                                  className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium ${getRoleStyle(member.role)}`}
                                >
                                  {member.role}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="mb-3 flex items-center gap-2">
                          <Clock size={16} className="text-amber-600" />
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#606875]">
                            Pending ({pendingMembers.length})
                          </h3>
                        </div>

                        {pendingMembers.length === 0 ? (
                          <p className="text-xs text-[#9297a1]">
                            No pending invitations.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {pendingMembers.map((member) => (
                              <div
                                key={member.id}
                                className="flex items-center justify-between gap-3 rounded-md border border-[#eef0f2] px-3 py-3"
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f2eee4] text-xs font-semibold text-[#8b7448]">
                                    {getInitials(member.username)}
                                  </div>
                                  <span className="truncate text-sm font-medium text-[#303540]">
                                    {member.username}
                                  </span>
                                </div>

                                <span className="shrink-0 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                                  {member.role}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
