import WorkspaceLayout from "@/components/layout/WorkspaceLayout";

export default function TasksLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceLayout>{children}</WorkspaceLayout>;
}