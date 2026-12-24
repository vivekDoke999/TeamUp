
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  FolderKanban,
  Inbox,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  Settings2,
  Sun,
  Users,
  X,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { getCurrentUser, logoutUser, type User } from "@/lib/auth";
import { TeamUpLogo } from "@/components/TeamUpLogo";
import api from "@/lib/api";

const sections = [
  {
    label: "WORKSPACE",
    items: [
      { label: "Overview", href: "/dashboard", icon: LayoutGrid },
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
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [sidebarDark, setSidebarDark] = useState(false);
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);

  useEffect(() => {
    setMounted(true);

    const savedTheme = localStorage.getItem("teamup-sidebar-theme");
    setSidebarDark(savedTheme === "dark");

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

  // Load and refresh unread notification status.
  useEffect(() => {
    let active = true;

    async function loadUnreadStatus() {
      try {
        const response = await api.get("/notifications/me");

        if (active) {
          setHasUnreadNotifications(
            response.data.some(
              (notification: { is_read: boolean }) => !notification.is_read
            )
          );
        }
      } catch (error) {
        console.error("Unable to load notification status:", error);
      }
    }

    function handleNotificationUpdate() {
      loadUnreadStatus();
    }

    loadUnreadStatus();

    const interval = window.setInterval(loadUnreadStatus, 30_000);

    window.addEventListener(
      "notifications-updated",
      handleNotificationUpdate
    );

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener(
        "notifications-updated",
        handleNotificationUpdate
      );
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Prevent background scrolling while the mobile drawer is open.
  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  const username = user?.username ?? "Loading...";
  const email = user?.email ?? "Personal account";
  const initials = username.slice(0, 2).toUpperCase();

  function handleLogout() {
    logoutUser();
    router.replace("/login");
  }

  function toggleSidebarTheme() {
    const nextTheme = !sidebarDark;
    setSidebarDark(nextTheme);

    localStorage.setItem(
      "teamup-sidebar-theme",
      nextTheme ? "dark" : "light"
    );
  }

  function linkClass(active: boolean) {
    return `group relative flex h-10 items-center rounded-lg transition-colors ${
      collapsed
        ? "gap-3 px-3 md:justify-center md:gap-0 md:px-0"
        : "gap-3 px-3"
    } ${
      active
        ? "bg-[#E9EEE9] font-semibold text-[#25332B] dark:bg-[#29342D] dark:text-[#DCE9DF]"
        : "font-medium text-[#707784] hover:bg-[#F1F2EF] hover:text-[#1D211F] dark:text-[#A0A4AC] dark:hover:bg-[#24262A] dark:hover:text-white"
    }`;
  }

  return (
    <>
      {/* Mobile header */}
      <div
        className={`fixed left-0 right-0 top-0 z-40 flex h-14 items-center border-b px-4 md:hidden ${
          sidebarDark
            ? "dark border-[#2A2B2E] bg-[#17181B] text-white"
            : "border-[#E4E6E3] bg-white text-[#1D211F]"
        }`}
      >
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-[#F1F2EF] dark:hover:bg-[#24262A]"
        >
          <Menu size={20} />
        </button>

        <span className="ml-3 text-sm font-semibold">
          TeamUp<span className="text-[#8FA89B]">.</span>
        </span>
      </div>

      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/40 md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-dvh min-h-0 w-[238px] shrink-0 flex-col overflow-hidden border-r transition-[width,transform] duration-300 ease-in-out md:sticky md:top-0 md:z-20 md:h-screen md:translate-x-0 ${
          sidebarDark
            ? "dark border-[#2A2B2E] bg-[#17181B] text-white"
            : "border-[#E4E6E3] bg-[#FBFBFA] text-[#1D211F]"
        } ${
          collapsed ? "md:w-[68px]" : "md:w-[238px]"
        } ${
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Brand */}
        <div
          className={`flex h-[62px] shrink-0 items-center border-b border-[#E4E6E3] dark:border-[#2A2B2E] ${
            collapsed
              ? "justify-between px-5 md:justify-center md:px-2"
              : "justify-between px-5"
          }`}
        >
          <span
            className={`text-[17px] font-semibold tracking-tight ${
              collapsed ? "md:hidden" : ""
            }`}
          >
            TeamUp<span className="text-[#8FA89B]">.</span>
          </span>

          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              title="Expand sidebar"
              aria-label="Expand sidebar"
              className="hidden h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-[#F1F2EF] dark:hover:bg-[#24262A] md:flex"
            >
              <TeamUpLogo className="h-7 w-7" />
            </button>
          )}

          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="hidden h-8 w-8 items-center justify-center rounded-lg text-[#9297A1] transition hover:bg-[#F1F2EF] hover:text-[#1D211F] dark:hover:bg-[#24262A] dark:hover:text-white md:flex"
            >
              <ChevronLeft size={18} />
            </button>
          )}
        </div>

        {/* Expand control: desktop only */}
        {collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="mx-auto mt-3 hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#9297A1] hover:bg-[#F1F2EF] dark:hover:bg-[#24262A] md:flex"
          >
            <ChevronRight size={17} />
          </button>
        )}

        {/* Navigation */}
        <nav
          className={`min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-y-contain py-5 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            collapsed ? "px-3 md:px-2" : "px-3"
          }`}
        >
          {sections.map((section) => (
            <div key={section.label}>
              {!collapsed && (
                <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.1em] text-[#9297A1]">
                  {section.label}
                </p>
              )}

              {collapsed && (
                <>
                  <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.1em] text-[#9297A1] md:hidden">
                    {section.label}
                  </p>
                  <div className="mx-auto mb-3 hidden h-px w-8 bg-[#E4E6E3] dark:bg-[#2A2B2E] md:block" />
                </>
              )}

              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;

                  const active =
                    item.href === "/dashboard"
                      ? pathname === item.href
                      : pathname === item.href ||
                        pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      className={linkClass(active)}
                    >
                      <span className="relative flex shrink-0">
                        <Icon size={19} strokeWidth={1.8} />

                        {item.href === "/notifications" &&
                          hasUnreadNotifications && (
                            <span
                              aria-label="Unread notifications"
                              className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[#FBFBFA] bg-red-500 dark:border-[#17181B]"
                            />
                          )}
                      </span>

                      <span
                        className={`truncate ${
                          collapsed ? "md:hidden" : ""
                        }`}
                      >
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom actions */}
        <div
          className={`shrink-0 space-y-1 border-t border-[#E4E6E3] py-3 dark:border-[#2A2B2E] ${
            collapsed ? "px-3 md:px-2" : "px-3"
          }`}
        >
          <Link
            href="/settings"
            title={collapsed ? "Settings" : undefined}
            className={linkClass(pathname === "/settings")}
          >
            <Settings2 size={19} strokeWidth={1.8} />
            <span className={collapsed ? "md:hidden" : ""}>Settings</span>
          </Link>

          <button
            type="button"
            title={collapsed ? "Help & support" : undefined}
            className={`${linkClass(false)} w-full`}
          >
            <CircleHelp size={19} strokeWidth={1.8} />
            <span className={collapsed ? "md:hidden" : ""}>
              Help & support
            </span>
          </button>

          <button
            type="button"
            onClick={toggleSidebarTheme}
            disabled={!mounted}
            title={`Switch sidebar to ${sidebarDark ? "light" : "dark"} mode`}
            aria-label="Toggle sidebar appearance"
            className={`${linkClass(false)} w-full disabled:opacity-60`}
          >
            {sidebarDark ? (
              <Sun size={19} strokeWidth={1.8} />
            ) : (
              <Moon size={19} strokeWidth={1.8} />
            )}

            <span className={collapsed ? "md:hidden" : ""}>
              {sidebarDark ? "Light sidebar" : "Dark sidebar"}
            </span>
          </button>
        </div>

        {/* User account */}
        <div
          className={`flex shrink-0 border-t border-[#E4E6E3] py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] dark:border-[#2A2B2E] ${
            collapsed
              ? "items-center gap-2 px-3 md:flex-col md:px-2"
              : "items-center gap-2.5 px-3"
          }`}
        >
          <div
            title={collapsed ? username : undefined}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#DFE9E1] text-[11px] font-semibold text-[#526B5D] dark:bg-[#34463B] dark:text-[#C1D6C7]"
          >
            {user ? initials : "..."}
          </div>

          <div className={`min-w-0 flex-1 ${collapsed ? "md:hidden" : ""}`}>
            <p className="truncate text-xs font-semibold">{username}</p>
            <p className="truncate text-[10px] text-[#9297A1]">
              {email}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            aria-label="Log out"
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#9297A1] hover:bg-[#F1F2EF] hover:text-[#1D211F] dark:hover:bg-[#24262A] dark:hover:text-white ${
              collapsed ? "md:mx-auto" : ""
            }`}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      {/* Mobile close */}
      {mobileOpen && (
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation"
          className={`fixed right-4 top-4 z-[60] flex h-9 w-9 items-center justify-center rounded-lg shadow md:hidden ${
            sidebarDark
              ? "dark bg-[#222327] text-white"
              : "bg-white text-[#1D211F]"
          }`}
        >
          <X size={18} />
        </button>
      )}
    </>
  );
}
