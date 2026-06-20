import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function MonitoringPage() {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN_HR') redirect("/dashboard");

  const activePeriod = await prisma.assessmentPeriod.findFirst({
    where: { status: "ACTIVE" }
  });

  if (!activePeriod) {
    return <div className="p-8 text-center">Tidak ada periode aktif.</div>;
  }

  // Aggregate stats
  const totalParticipants = await prisma.employee.count();
  const completed = await prisma.assessment.count({
    where: { periodId: activePeriod.id, status: "SUBMITTED", raterType: "SELF" }
  });
  const inProgress = await prisma.assessment.count({
    where: { periodId: activePeriod.id, status: "DRAFT", raterType: "SELF" }
  });
  const notStarted = totalParticipants - completed - inProgress;

  const completedPct = totalParticipants > 0 ? Math.round((completed / totalParticipants) * 100) : 0;
  const inProgressPct = totalParticipants > 0 ? Math.round((inProgress / totalParticipants) * 100) : 0;
  const notStartedPct = totalParticipants > 0 ? Math.round((notStarted / totalParticipants) * 100) : 0;

  // Fetch employees with their assessment status
  const employees = await prisma.employee.findMany({
    include: {
      unit: true,
      assessmentsGiven: {
        where: { periodId: activePeriod.id, raterType: 'SELF' }
      }
    }
  });

  return (
    <div className="max-w-container-max mx-auto flex flex-col gap-margin-desktop">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-headline-lg text-headline-lg text-primary mb-2">Monitoring Progres Penilaian</h2>
          <p className="font-body-md text-body-md text-secondary">Pantau status pengisian penilaian 360° untuk periode aktif ({activePeriod.name}).</p>
        </div>
      </div>

      {/* Summary Cards (Bento) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-stack-lg">
        {/* Card 1 */}
        <div className="bg-surface-card border border-border-subtle rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="material-symbols-outlined text-primary text-[24px]">groups</span>
          </div>
          <div>
            <p className="font-label-sm text-label-sm text-secondary mb-1">Total Partisipan</p>
            <p className="font-headline-lg text-headline-lg text-on-surface">{totalParticipants}</p>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-surface-card border border-border-subtle rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="w-12 h-12 rounded-full bg-status-success/10 flex items-center justify-center">
            <span className="material-symbols-outlined text-status-success text-[24px]">check_circle</span>
          </div>
          <div>
            <p className="font-label-sm text-label-sm text-secondary mb-1">Selesai</p>
            <div className="flex items-baseline gap-2">
              <p className="font-headline-lg text-headline-lg text-on-surface">{completed}</p>
              <span className="font-label-sm text-label-sm text-status-success bg-status-success/10 px-2 py-0.5 rounded-full">{completedPct}%</span>
            </div>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-surface-card border border-border-subtle rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="w-12 h-12 rounded-full bg-status-warning/10 flex items-center justify-center">
            <span className="material-symbols-outlined text-status-warning text-[24px]">pending_actions</span>
          </div>
          <div>
            <p className="font-label-sm text-label-sm text-secondary mb-1">Sedang Berjalan</p>
            <div className="flex items-baseline gap-2">
              <p className="font-headline-lg text-headline-lg text-on-surface">{inProgress}</p>
              <span className="font-label-sm text-label-sm text-status-warning bg-status-warning/10 px-2 py-0.5 rounded-full">{inProgressPct}%</span>
            </div>
          </div>
        </div>

        {/* Card 4 */}
        <div className="bg-surface-card border border-border-subtle rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="w-12 h-12 rounded-full bg-status-error/10 flex items-center justify-center">
            <span className="material-symbols-outlined text-status-error text-[24px]">warning</span>
          </div>
          <div>
            <p className="font-label-sm text-label-sm text-secondary mb-1">Belum Mulai</p>
            <div className="flex items-baseline gap-2">
              <p className="font-headline-lg text-headline-lg text-on-surface">{notStarted}</p>
              <span className="font-label-sm text-label-sm text-status-error bg-status-error/10 px-2 py-0.5 rounded-full">{notStartedPct}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-surface-card border border-border-subtle rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col">
        <div className="p-6 border-b border-border-subtle flex justify-between items-center bg-surface-card">
          <h3 className="font-headline-md text-headline-md text-on-surface">Daftar Partisipan</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-border-subtle">
                <th className="py-4 px-6 font-label-md text-label-md text-secondary whitespace-nowrap">Nama Pegawai</th>
                <th className="py-4 px-6 font-label-md text-label-md text-secondary whitespace-nowrap">Unit Kerja</th>
                <th className="py-4 px-6 font-label-md text-label-md text-secondary whitespace-nowrap text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {employees.map((emp) => {
                const assessment = emp.assessmentsGiven[0];
                const status = assessment?.status || 'BELUM MULAI';
                
                let badgeClass = "bg-status-pending/10 text-status-pending";
                let badgeText = "Belum Mulai";
                if (status === "SUBMITTED") {
                  badgeClass = "bg-status-success/10 text-status-success";
                  badgeText = "Selesai";
                } else if (status === "DRAFT") {
                  badgeClass = "bg-status-warning/10 text-status-warning";
                  badgeText = "Draft";
                }

                return (
                  <tr key={emp.id} className="hover:bg-surface-container-lowest transition-colors group">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label-sm font-bold">
                          {emp.name.substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-label-md text-label-md text-on-surface">{emp.name}</p>
                          <p className="font-body-sm text-body-sm text-secondary">NIP: {emp.employeeNumber}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-body-sm text-body-sm text-on-surface">{emp.unit?.name || '-'}</td>
                    <td className="py-4 px-6 text-center">
                      <span className={`inline-flex items-center justify-center px-3 py-1 rounded-full font-label-sm text-label-sm whitespace-nowrap ${badgeClass}`}>
                        {badgeText}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
