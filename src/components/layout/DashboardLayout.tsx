import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { getSession } from "@/lib/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  return (
    <div className="flex min-h-screen">
      <Sidebar role={session?.role} />
      <div className="flex-1 flex flex-col md:ml-[280px] w-full md:w-[calc(100%-280px)] relative">
        <Topbar name={session?.name} role={session?.role} />
        <main className="flex-1 mt-16 p-gutter md:p-margin-desktop overflow-y-auto">
          {children}
        </main>
        <footer className="mt-auto bg-surface-container-low dark:bg-surface-container-lowest border-t border-border-subtle py-stack-md px-gutter flex justify-between items-center w-full">
          <div className="font-label-sm text-label-sm text-secondary dark:text-secondary-fixed">
            © 2024 PT Energi Nusantara. v1.2.0
          </div>
          <div className="flex gap-4">
            <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Privacy Policy</a>
            <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Terms of Service</a>
          </div>
        </footer>
      </div>
    </div>
  );
}
