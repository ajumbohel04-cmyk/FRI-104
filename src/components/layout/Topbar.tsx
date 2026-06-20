"use client";

import Link from "next/link";

export default function Topbar({ name, role }: { name?: string, role?: string }) {
  return (
    <header className="fixed top-0 md:ml-[280px] w-full md:w-[calc(100%-280px)] h-16 bg-surface dark:bg-surface-dim border-b border-border-subtle shadow-sm flex justify-between items-center px-gutter z-10 flex-shrink-0">
      <div className="flex items-center gap-4">
        <button className="md:hidden text-primary p-2 -ml-2 rounded-lg hover:bg-surface-container-low">
          <span className="material-symbols-outlined">menu</span>
        </button>
        <div className="font-headline-sm text-headline-sm font-bold text-primary hidden sm:block">
            Sistem Penilaian 360° Core Values AKHLAK
        </div>
      </div>
      <div className="flex items-center gap-4 pr-4 md:pr-0">
        <button className="p-2 text-secondary hover:bg-surface-container-low transition-colors rounded-full cursor-pointer active:opacity-80">
          <span className="material-symbols-outlined">notifications</span>
        </button>
        <div className="flex items-center gap-3 md:pl-4 md:border-l md:border-border-subtle cursor-pointer active:opacity-80">
          <div className="text-right hidden sm:block">
            <p className="font-label-md text-label-md text-on-surface">{name || "Pengguna"}</p>
            <p className="font-label-sm text-label-sm text-secondary">{role === "ADMIN_HR" ? "HR Admin" : "Karyawan"}</p>
          </div>
          <img 
            alt="User Profile Photo" 
            className="w-10 h-10 rounded-full object-cover border border-border-subtle" 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuA0ePid5egRY40NQJIMm4Y29PVOKuwOXlXonvCnSOMAkPX_J5nXiooZYJ8JyyKyQBfQeOvmJs0awKT0wXdEaFOjlvTehk5Nb6DFBtb-HR85safD4itpSsKb0SRgD9M8elvDKWyu1m1fhkRmq8eDLv-UbmAYSJVWUrPmeZcWAohYhmX0ZKYHX44nRR60fEW28V3q-klaw6k8Wo4JpPF3_7kLExyYozSj87WCKo8a7bTIhOz74NA5DQWXXpvKan4pkVbh9dTMSCIY0V66" 
          />
        </div>
      </div>
    </header>
  );
}
