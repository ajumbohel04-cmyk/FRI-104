import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function Assessment360Page() {
  const session = await getSession();
  if (!session) redirect("/login");

  const activePeriod = await prisma.assessmentPeriod.findFirst({
    where: { status: "ACTIVE" }
  });

  if (!activePeriod) {
    return <div className="p-8 text-center text-secondary">Tidak ada periode penilaian aktif saat ini.</div>;
  }

  // Fetch assignments where this user is the rater, excluding SELF
  const assignments = await prisma.raterAssignment.findMany({
    where: {
      periodId: activePeriod.id,
      raterId: session.employeeId,
      raterType: { not: "SELF" }
    },
    include: {
      employee: {
        include: { unit: true }
      }
    }
  });

  // Check which assignments have been submitted
  const submittedAssessments = await prisma.assessment.findMany({
    where: {
      periodId: activePeriod.id,
      raterId: session.employeeId,
      raterType: { not: "SELF" },
      status: "SUBMITTED"
    }
  });
  
  const submittedEmployeeIds = submittedAssessments.map(a => a.employeeId);

  return (
    <div className="flex flex-col gap-margin-desktop">
      <div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface mb-2">Penilaian 360°</h1>
        <p className="font-body-md text-body-md text-secondary">
          Daftar rekan kerja atau bawahan yang perlu Anda nilai pada periode {activePeriod.name}.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-stack-lg">
        {assignments.length === 0 ? (
          <div className="col-span-full p-8 text-center bg-surface-card rounded-xl border border-border-subtle">
            <span className="material-symbols-outlined text-4xl text-secondary mb-2">sentiment_satisfied</span>
            <p className="text-secondary font-body-md">Tidak ada tugas penilaian 360° untuk Anda saat ini.</p>
          </div>
        ) : (
          assignments.map((assignment) => {
            const isCompleted = submittedEmployeeIds.includes(assignment.employeeId);
            
            return (
              <div key={assignment.id} className="bg-surface-card border border-border-subtle rounded-xl p-6 shadow-sm flex flex-col gap-4 relative overflow-hidden">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label-lg font-bold">
                      {assignment.employee.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-label-lg text-label-lg text-on-surface line-clamp-1">{assignment.employee.name}</h3>
                      <p className="font-body-sm text-body-sm text-secondary">{assignment.employee.employeeNumber}</p>
                    </div>
                  </div>
                  {isCompleted ? (
                    <span className="material-symbols-outlined text-status-success">check_circle</span>
                  ) : (
                    <span className="material-symbols-outlined text-status-warning">pending_actions</span>
                  )}
                </div>

                <div className="py-3 border-y border-border-subtle text-sm">
                  <div className="flex justify-between mb-1">
                    <span className="text-secondary">Unit Kerja:</span>
                    <span className="font-medium text-on-surface text-right">{assignment.employee.unit?.name || "-"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-secondary">Tipe Evaluasi:</span>
                    <span className="font-medium text-on-surface text-right">{assignment.raterType}</span>
                  </div>
                </div>

                <div className="mt-auto pt-2">
                  {isCompleted ? (
                    <button disabled className="w-full py-2.5 bg-surface-container border border-border-subtle text-secondary rounded-lg font-label-md text-label-md cursor-not-allowed text-center">
                      Selesai Dinilai
                    </button>
                  ) : (
                    <Link href={`/assessment-360/${assignment.employeeId}`} className="w-full flex items-center justify-center py-2.5 bg-primary text-on-primary rounded-lg font-label-md text-label-md hover:bg-primary-container transition-colors shadow-sm">
                      Mulai Penilaian
                    </Link>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
