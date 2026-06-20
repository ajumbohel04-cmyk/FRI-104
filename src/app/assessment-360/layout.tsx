import DashboardLayout from "@/components/layout/DashboardLayout";

export default function Assessment360Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
