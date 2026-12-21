import WorkspaceLayout from "@/components/layout/WorkspaceLayout";

export default function TeamLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceLayout>{children}</WorkspaceLayout>;
}