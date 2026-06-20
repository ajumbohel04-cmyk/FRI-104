"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions/auth";

export default function Sidebar({ role }: { role?: string }) {
  const pathname = usePathname();

  const baseLinks = [
    { href: "/dashboard", icon: "dashboard", label: "Dashboard" },
  ];

  if (role === "ADMIN_HR") {
    baseLinks.push({ href: "/monitoring", icon: "monitoring", label: "Monitoring Penilaian (HR)" });
  } else {
    // Only Karyawan sees assessment forms
    baseLinks.push({ href: "/self-assessment", icon: "person_check", label: "Self Assessment" });
    baseLinks.push({ href: "/assessment-360", icon: "group", label: "Penilaian 360°" });
  }

  baseLinks.push({ href: "/reports", icon: "assessment", label: "Laporan Penilaian" });

  const links = baseLinks;

  const adminLinks = [
    { href: "#", icon: "badge", label: "Data Karyawan (Admin)" },
    { href: "#", icon: "database", label: "Data Master" },
    { href: "#", icon: "calendar_today", label: "Periode Penilaian" },
    { href: "#", icon: "admin_panel_settings", label: "Manajemen Hak Akses" },
    { href: "#", icon: "history", label: "Audit Log" },
  ];

  return (
    <aside className="fixed left-0 top-0 h-full w-[280px] bg-primary dark:bg-on-primary-fixed-variant shadow-md flex-col p-4 overflow-y-auto z-20 hidden md:flex text-on-primary">
      <div className="flex items-center gap-4 mb-8 px-2 mt-2">
        <div className="w-10 h-10 rounded-lg bg-surface-card flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-primary text-[24px]">energy_savings_leaf</span>
        </div>
        <div>
          <h1 className="font-headline-sm text-headline-sm font-bold text-on-primary">Energi Nusantara</h1>
          <p className="font-label-sm text-label-sm text-on-primary/70">HR Performance Metrics</p>
        </div>
      </div>
      <nav className="flex flex-col gap-2 flex-grow font-label-md text-label-md">
        {links.map((link) => {
          const isActive = pathname === link.href || (pathname.startsWith(link.href) && link.href !== "#");
          return (
            <Link
              key={link.label}
              href={link.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 active:scale-95 font-label-md text-label-md ${
                isActive
                  ? "bg-primary-container text-on-primary-container font-bold"
                  : "text-on-primary/70 hover:text-on-primary hover:bg-primary-container/20"
              }`}
            >
              <span className="material-symbols-outlined">{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
        
        {role === "ADMIN_HR" && (
          <>
            <div className="mt-4 mb-2 px-4">
              <span className="font-label-sm text-label-sm text-on-primary/50 uppercase tracking-wider">Administration</span>
            </div>
            
            {adminLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-primary/70 hover:text-on-primary hover:bg-primary-container/20 transition-all duration-200 active:scale-95 font-label-md text-label-md"
              >
                <span className="material-symbols-outlined">{link.icon}</span>
                {link.label}
              </Link>
            ))}
          </>
        )}

        <form action={logout} className="mt-auto mb-4 px-2">
           <button 
            type="submit"
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-error hover:bg-error/10 transition-all duration-200 active:scale-95 font-label-md text-label-md cursor-pointer"
          >
            <span className="material-symbols-outlined">logout</span>
            Logout
          </button>
        </form>
      </nav>
    </aside>
  );
}
