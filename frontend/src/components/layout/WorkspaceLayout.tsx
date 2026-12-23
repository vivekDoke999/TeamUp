
import AuthGuard from "@/components/AuthGuard";
import Sidebar from "@/components/layout/Sidebar";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <div className="min-h-screen bg-[#F7F7F5] dark:bg-[#111214] md:flex">
        <Sidebar />

        <main className="min-w-0 flex-1 overflow-x-hidden pt-14 md:pt-0">
          {children}
        </main>
      </div>
    </AuthGuard>
  );
}
