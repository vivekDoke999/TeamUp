
import WorkspaceLayout from "@/components/layout/WorkspaceLayout";

export default function CalendarLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceLayout>{children}</WorkspaceLayout>;
}
