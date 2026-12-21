
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BriefcaseBusiness,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  CircleHelp,
  Command,
  FolderKanban,
  Inbox,
  LogOut,
  Settings2,
  Users,
} from "lucide-react";
import { getCurrentUser, logoutUser, type User } from "@/lib/auth";
import { usePathname, useRouter } from "next/navigation";

const sections = [
  {
    label: "WORKSPACE",
    items: [
      { label: "Overview", href: "/dashboard", icon: Command },
      { label: "Projects", href: "/projects", icon: FolderKanban },
      { label: "My tasks", href: "/tasks", icon: CheckSquare },
      { label: "Inbox", href: "/notifications", icon: Inbox },
    ],
  },
  {
    label: "ORGANIZATION",
    items: [
      { label: "Team", href: "/team", icon: Users },
      { label: "Activity", href: "/activity", icon: Activity },
      { label: "Calendar", href: "/calendar", icon: CalendarDays },
    ],
  },
];

export default function Sidebar() {
  const router = useRouter();
const pathname = usePathname();

  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    async function loadUser() {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
      } catch (error) {
        console.error("Failed to load user:", error);
      }
    }

    loadUser();
  }, []);

  const username = user?.username ?? "Loading...";
  const email = user?.email ?? "Personal account";
  const initials = username.slice(0, 2).toUpperCase();

  function handleLogout() {
    logoutUser();
    router.replace("/login");
  }

  return (
    <aside className="flex h-screen w-[238px] shrink-0 flex-col border-r border-[#e8e9ec] bg-[#fbfbfc]">
      {/* Brand */}
      <div className="flex h-[62px] items-center gap-2.5 px-5">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#20242c] text-white">
          <BriefcaseBusiness size={15} strokeWidth={2} />
        </div>

        <span className="text-[15px] font-semibold tracking-[-0.4px] text-[#20242c]">
          TeamUp
        </span>

        <span className="ml-auto text-[10px] font-medium text-[#a0a4ad]">
          BETA
        </span>
      </div>

      {/* Workspace selector */}
      <div className="px-3 pb-5 pt-3">
        <button
          type="button"
          className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition hover:bg-[#f0f1f3]"
        >
          <div className="flex h-7 w-7 items-center justify-center rounded bg-[#e9edf5] text-[11px] font-semibold text-[#46536b]">
            MW
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-semibold text-[#303540]">
              My Workspace
            </p>
            <p className="text-[11px] text-[#9297a1]">
              Free workspace
            </p>
          </div>

          <ChevronDown size={14} className="text-[#9297a1]" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-7 overflow-y-auto px-3">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="mb-2 px-2.5 text-[10px] font-semibold tracking-[0.08em] text-[#a0a4ad]">
              {section.label}
            </p>

            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active =
  item.href === "/dashboard"
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex h-[35px] items-center gap-2.5 rounded-md px-2.5 text-[12.5px] transition ${
                      active
                        ? "bg-[#eceef2] font-semibold text-[#252a34]"
                        : "font-medium text-[#707784] hover:bg-[#f0f1f3] hover:text-[#303540]"
                    }`}
                  >
                    <Icon size={16} strokeWidth={1.8} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom navigation */}
      <div className="space-y-0.5 border-t border-[#e8e9ec] px-3 py-3">
        <Link
          href="/settings"
          className="flex h-[35px] items-center gap-2.5 rounded-md px-2.5 text-[12.5px] font-medium text-[#707784] hover:bg-[#f0f1f3]"
        >
          <Settings2 size={16} />
          Settings
        </Link>

        <button
          type="button"
          className="flex h-[35px] w-full items-center gap-2.5 rounded-md px-2.5 text-[12.5px] font-medium text-[#707784] hover:bg-[#f0f1f3]"
        >
          <CircleHelp size={16} />
          Help & support
        </button>
      </div>

      {/* User account */}
      <div className="flex items-center gap-2.5 border-t border-[#e8e9ec] px-4 py-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#dce5f3] text-[11px] font-semibold text-[#344765]">
          {user ? initials : "..."}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-semibold text-[#303540]">
            {username}
          </p>
          <p className="truncate text-[11px] text-[#9297a1]">
            {email}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title="Log out"
          className="rounded p-1 text-[#9297a1] hover:bg-[#f0f1f3] hover:text-[#303540]"
        >
          <LogOut size={15} />
        </button>
      </div>
    </aside>
  );
}
