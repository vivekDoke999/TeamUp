import WorkspaceLayout from "@/components/layout/WorkspaceLayout";

export default function ActivityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceLayout>{children}</WorkspaceLayout>;
}