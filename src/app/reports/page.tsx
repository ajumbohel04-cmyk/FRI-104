import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function ReportsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const activePeriod = await prisma.assessmentPeriod.findFirst({
    where: { status: "ACTIVE" }
  });

  if (!activePeriod) {
    return <div className="p-8 text-center text-secondary">Tidak ada periode penilaian aktif saat ini.</div>;
  }

  // Common styles
  const badgeColors = (score: number) => {
    if (score >= 4.5) return "bg-primary/20 text-primary-container";
    if (score >= 3.5) return "bg-status-success/20 text-status-success";
    if (score >= 2.5) return "bg-status-warning/20 text-status-warning";
    return "bg-status-error/20 text-status-error";
  };

  const getPredicate = (score: number) => {
    if (score >= 4.5) return "Sangat Baik";
    if (score >= 3.5) return "Baik";
    if (score >= 2.5) return "Cukup";
    return "Kurang";
  };

  // If user is ADMIN_HR, show company-wide report
  if (session.role === "ADMIN_HR") {
    // Note: For MVP, we do a basic calculation here. In a real app, you'd store this in ScoreResult table via a cron job or manual trigger.
    const employees = await prisma.employee.findMany({
      include: {
        unit: true,
        assessmentsReceived: {
          where: { periodId: activePeriod.id, status: "SUBMITTED" },
          include: { answers: true }
        }
      }
    });

    const reportData = employees.map(emp => {
      let totalScore = 0;
      let totalAnswers = 0;

      emp.assessmentsReceived.forEach(assessment => {
        assessment.answers.forEach(ans => {
          totalScore += ans.score;
          totalAnswers += 1;
        });
      });

      const avgScore = totalAnswers > 0 ? (totalScore / totalAnswers).toFixed(2) : "0.00";
      
      return {
        ...emp,
        avgScore: parseFloat(avgScore),
        assessmentsCount: emp.assessmentsReceived.length
      };
    }).sort((a, b) => b.avgScore - a.avgScore);

    return (
      <div className="flex flex-col gap-margin-desktop">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary mb-2">Laporan Penilaian Keseluruhan</h1>
          <p className="font-body-md text-body-md text-secondary">Rangkuman nilai akhir AKHLAK 360° seluruh karyawan pada {activePeriod.name}.</p>
        </div>

        <div className="bg-surface-card border border-border-subtle rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.05)] overflow-hidden">
          <div className="p-6 border-b border-border-subtle flex justify-between items-center">
            <h3 className="font-headline-md text-headline-md text-on-surface">Peringkat Karyawan</h3>
            <button className="flex items-center gap-2 px-4 py-2 bg-surface border border-border-subtle rounded-lg text-secondary hover:text-primary transition-colors text-sm font-medium">
              <span className="material-symbols-outlined text-[18px]">download</span> Unduh CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-border-subtle">
                  <th className="py-4 px-6 font-label-md text-label-md text-secondary whitespace-nowrap">Nama Pegawai</th>
                  <th className="py-4 px-6 font-label-md text-label-md text-secondary whitespace-nowrap">Unit Kerja</th>
                  <th className="py-4 px-6 font-label-md text-label-md text-secondary whitespace-nowrap text-center">Jml Evaluator</th>
                  <th className="py-4 px-6 font-label-md text-label-md text-secondary whitespace-nowrap text-center">Nilai Rata-rata</th>
                  <th className="py-4 px-6 font-label-md text-label-md text-secondary whitespace-nowrap text-center">Predikat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {reportData.map(emp => (
                  <tr key={emp.id} className="hover:bg-surface-container-lowest transition-colors">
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
                    <td className="py-4 px-6 text-center text-on-surface">{emp.assessmentsCount}</td>
                    <td className="py-4 px-6 text-center">
                      <span className="font-headline-sm text-headline-sm text-on-surface">{emp.avgScore.toFixed(2)}</span>
                    </td>
                    <td className="py-4 px-6 text-center">
                      <span className={`inline-flex items-center justify-center px-3 py-1 rounded-full font-label-sm text-label-sm whitespace-nowrap ${badgeColors(emp.avgScore)}`}>
                        {emp.avgScore > 0 ? getPredicate(emp.avgScore) : "Belum Dinilai"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // If user is KARYAWAN, show personal report
  const assessments = await prisma.assessment.findMany({
    where: { periodId: activePeriod.id, employeeId: session.employeeId, status: "SUBMITTED" },
    include: { answers: true }
  });

  let totalScore = 0;
  let totalAnswers = 0;
  
  const scoreByRaterType: Record<string, { total: number, count: number }> = {
    SELF: { total: 0, count: 0 },
    PEER: { total: 0, count: 0 },
    SUPERIOR: { total: 0, count: 0 },
    SUBORDINATE: { total: 0, count: 0 },
  };

  assessments.forEach(assessment => {
    assessment.answers.forEach(ans => {
      totalScore += ans.score;
      totalAnswers += 1;
      
      scoreByRaterType[assessment.raterType].total += ans.score;
      scoreByRaterType[assessment.raterType].count += 1;
    });
  });

  const avgScore = totalAnswers > 0 ? totalScore / totalAnswers : 0;

  return (
    <div className="flex flex-col gap-margin-desktop">
      <div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface mb-2">Laporan Penilaian Saya</h1>
        <p className="font-body-md text-body-md text-secondary">Rangkuman hasil penilaian Anda pada periode {activePeriod.name}.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-stack-lg">
        {/* Main Score Card */}
        <div className="col-span-1 md:col-span-3 lg:col-span-1 bg-gradient-to-br from-primary to-primary-container rounded-xl p-8 shadow-lg flex flex-col items-center justify-center text-on-primary text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full opacity-10 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] mix-blend-overlay"></div>
          <span className="font-label-md text-label-md uppercase tracking-widest mb-4 opacity-90 z-10">Nilai Akhir AKHLAK</span>
          <div className="font-headline-lg text-[72px] leading-none mb-2 z-10">{avgScore.toFixed(2)}</div>
          <div className="inline-flex items-center justify-center px-4 py-1.5 rounded-full font-label-md text-label-md bg-surface text-primary z-10 mt-2">
            {avgScore > 0 ? getPredicate(avgScore) : "Belum Dinilai"}
          </div>
        </div>

        {/* Breakdown Cards */}
        <div className="col-span-1 md:col-span-3 lg:col-span-2 grid grid-cols-2 gap-stack-lg">
          {Object.entries(scoreByRaterType).map(([type, data]) => {
            const avg = data.count > 0 ? data.total / data.count : 0;
            return (
              <div key={type} className="bg-surface-card border border-border-subtle rounded-xl p-6 flex flex-col justify-between">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-secondary">
                    <span className="material-symbols-outlined">
                      {type === 'SELF' ? 'person' : type === 'PEER' ? 'group' : type === 'SUPERIOR' ? 'manage_accounts' : 'supervised_user_circle'}
                    </span>
                  </div>
                  <span className="font-label-md text-label-md text-secondary">Penilaian {type}</span>
                </div>
                <div>
                  <div className="font-headline-lg text-headline-lg text-on-surface">{avg.toFixed(2)}</div>
                  <div className="font-body-sm text-body-sm text-secondary mt-1">Dari {assessments.filter(a => a.raterType === type).length} Evaluator</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
