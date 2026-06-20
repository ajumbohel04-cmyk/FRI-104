import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  // Fetch metrics based on role
  let totalParticipants = 0;
  let completedAssessments = 0;
  let activePeriodName = "Tidak Ada";

  const activePeriod = await prisma.assessmentPeriod.findFirst({
    where: { status: "ACTIVE" }
  });

  if (activePeriod) {
    activePeriodName = activePeriod.name;

    if (session.role === "ADMIN_HR") {
      totalParticipants = await prisma.employee.count();
      completedAssessments = await prisma.assessment.count({
        where: { periodId: activePeriod.id, status: "SUBMITTED", raterType: "SELF" }
      });
    } else {
      // For Karyawan, show their own assessments progress
      totalParticipants = await prisma.raterAssignment.count({
        where: { periodId: activePeriod.id, raterId: session.employeeId }
      });
      completedAssessments = await prisma.assessment.count({
        where: { periodId: activePeriod.id, raterId: session.employeeId, status: "SUBMITTED" }
      });
    }
  }

  const remainingAssessments = Math.max(0, totalParticipants - completedAssessments);

  return (
    <div className="max-w-[1440px] mx-auto flex flex-col gap-stack-lg">
      {/* Page Header & Shortcuts */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface">Dashboard Overview</h1>
          <p className="font-body-md text-body-md text-secondary mt-1">Selamat datang, {session.name}!</p>
        </div>
        <div className="flex gap-3 w-full lg:w-auto">
          {session.role === "ADMIN_HR" ? (
            <a href="/monitoring" className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:bg-primary-container transition-colors shadow-sm">
              <span className="material-symbols-outlined">monitoring</span>
              Lihat Monitoring
            </a>
          ) : (
            <a href="/self-assessment" className="flex-1 lg:flex-none flex items-center justify-center gap-2 px-4 py-2.5 bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:bg-primary-container transition-colors shadow-sm">
              <span className="material-symbols-outlined">play_arrow</span>
              Mulai Assessment
            </a>
          )}
        </div>
      </div>

      {/* Summary Cards (Bento Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter">
        {/* Card 1 */}
        <div className="bg-surface-card rounded-xl border border-border-subtle p-6 shadow-sm flex flex-col gap-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <span className="material-symbols-outlined text-6xl text-primary">calendar_month</span>
          </div>
          <div className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">Periode Aktif</div>
          <div>
            <div className="font-headline-lg text-headline-lg text-on-surface">{activePeriodName}</div>
            <div className="font-body-sm text-body-sm text-status-success flex items-center gap-1 mt-1">
              <span className="material-symbols-outlined text-[16px]">check_circle</span> Sedang Berjalan
            </div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-surface-card rounded-xl border border-border-subtle p-6 shadow-sm flex flex-col gap-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <span className="material-symbols-outlined text-6xl text-status-success">task_alt</span>
          </div>
          <div className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">Penilaian Selesai</div>
          <div>
            <div className="font-headline-lg text-headline-lg text-on-surface">{completedAssessments}</div>
            <div className="font-body-sm text-body-sm text-secondary flex items-center gap-1 mt-1">
              Dari tugas penilaian
            </div>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-surface-card rounded-xl border border-border-subtle p-6 shadow-sm flex flex-col gap-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <span className="material-symbols-outlined text-6xl text-status-warning">pending_actions</span>
          </div>
          <div className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">Belum Selesai</div>
          <div>
            <div className="font-headline-lg text-headline-lg text-on-surface">{remainingAssessments}</div>
            <div className="font-body-sm text-body-sm text-status-warning flex items-center gap-1 mt-1">
              <span className="material-symbols-outlined text-[16px]">schedule</span> Perlu diselesaikan
            </div>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-surface-card rounded-xl border border-border-subtle p-6 shadow-sm flex flex-col gap-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <span className="material-symbols-outlined text-6xl text-primary">groups</span>
          </div>
          <div className="font-label-sm text-label-sm text-secondary uppercase tracking-wider">{session.role === 'ADMIN_HR' ? 'Total Karyawan' : 'Total Tugas'}</div>
          <div>
            <div className="font-headline-lg text-headline-lg text-on-surface">{totalParticipants}</div>
            <div className="font-body-sm text-body-sm text-secondary flex items-center gap-1 mt-1">
              {session.role === 'ADMIN_HR' ? 'Terdaftar di sistem' : 'Perlu dinilai'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
        {/* Chart Area (Left/Main) */}
        <div className="lg:col-span-2 bg-surface-card rounded-xl border border-border-subtle shadow-sm p-6 flex flex-col gap-6">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="font-headline-md text-headline-md text-on-surface">Progress Penilaian Harian</h2>
              <p className="font-body-sm text-body-sm text-secondary">Tren penyelesaian assessment dalam 7 hari terakhir.</p>
            </div>
            <button className="text-primary hover:bg-surface-container-low p-2 rounded-lg transition-colors">
              <span className="material-symbols-outlined">more_horiz</span>
            </button>
          </div>

          {/* CSS Mocked Bar Chart */}
          <div className="flex-1 flex items-end justify-between gap-2 h-64 pt-8 border-b border-border-subtle relative">
            <div className="absolute left-0 top-0 bottom-0 flex flex-col justify-between text-label-sm text-secondary -ml-2">
              <span>40</span><span>30</span><span>20</span><span>10</span><span>0</span>
            </div>
            <div className="w-full flex justify-around items-end h-full ml-8">
              <div className="w-1/12 bg-primary/20 hover:bg-primary transition-colors rounded-t-sm" style={{ height: "20%" }} title="Mon: 8"></div>
              <div className="w-1/12 bg-primary/40 hover:bg-primary transition-colors rounded-t-sm" style={{ height: "45%" }} title="Tue: 18"></div>
              <div className="w-1/12 bg-primary/60 hover:bg-primary transition-colors rounded-t-sm" style={{ height: "70%" }} title="Wed: 28"></div>
              <div className="w-1/12 bg-primary hover:bg-primary-container transition-colors rounded-t-sm relative group" style={{ height: "90%" }}>
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-on-surface text-surface px-2 py-1 rounded text-label-sm opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">Thu: 36</div>
              </div>
              <div className="w-1/12 bg-primary/80 hover:bg-primary transition-colors rounded-t-sm" style={{ height: "60%" }} title="Fri: 24"></div>
              <div className="w-1/12 bg-primary/30 hover:bg-primary transition-colors rounded-t-sm" style={{ height: "15%" }} title="Sat: 6"></div>
              <div className="w-1/12 bg-primary/20 hover:bg-primary transition-colors rounded-t-sm" style={{ height: "10%" }} title="Sun: 4"></div>
            </div>
          </div>
          <div className="flex justify-around ml-8 text-label-sm text-secondary font-label-sm">
            <span className="w-1/12 text-center">Sen</span>
            <span className="w-1/12 text-center">Sel</span>
            <span className="w-1/12 text-center">Rab</span>
            <span className="w-1/12 text-center text-primary font-bold">Kam</span>
            <span className="w-1/12 text-center">Jum</span>
            <span className="w-1/12 text-center">Sab</span>
            <span className="w-1/12 text-center">Min</span>
          </div>
        </div>

        {/* Recent Activity (Right/Aside) */}
        <div className="bg-surface-card rounded-xl border border-border-subtle shadow-sm p-6 flex flex-col gap-6">
          <div className="flex justify-between items-center">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Aktivitas Terbaru</h2>
            <a className="font-label-sm text-label-sm text-primary hover:underline" href="#">Lihat Semua</a>
          </div>
          <div className="flex flex-col gap-4 overflow-y-auto pr-2">
            <div className="flex gap-4 items-start">
              <div className="w-8 h-8 rounded-full bg-surface-container-low text-primary flex items-center justify-center shrink-0 mt-1">
                <span className="material-symbols-outlined text-[18px]">check</span>
              </div>
              <div>
                <p className="font-body-sm text-body-sm text-on-surface"><span className="font-bold">Sistem</span> telah berjalan dan diinisialisasi.</p>
                <p className="font-label-sm text-label-sm text-secondary mt-1">Beberapa saat yang lalu</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
