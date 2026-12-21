import WorkspaceLayout from "@/components/layout/WorkspaceLayout";

export default function ProjectsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceLayout>{children}</WorkspaceLayout>;
}