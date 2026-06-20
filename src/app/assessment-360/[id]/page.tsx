import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import AssessmentForm360 from "./AssessmentForm360";

// Make the route dynamic, since we use cookies for auth and route params for target employee
export const dynamic = 'force-dynamic';

export default async function Assessment360TargetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: targetEmployeeId } = await params;
  const session = await getSession();
  if (!session) redirect("/login");

  const activePeriod = await prisma.assessmentPeriod.findFirst({
    where: { status: "ACTIVE" }
  });

  if (!activePeriod) {
    return <div className="p-8 text-center text-secondary">Tidak ada periode penilaian aktif saat ini.</div>;
  }

  // Verify the user has the right to rate this employee
  const assignment = await prisma.raterAssignment.findUnique({
    where: {
      periodId_employeeId_raterId: {
        periodId: activePeriod.id,
        employeeId: targetEmployeeId,
        raterId: session.employeeId
      }
    },
    include: {
      employee: true
    }
  });

  if (!assignment || assignment.raterType === "SELF") {
    redirect("/assessment-360");
  }

  // Check if they already submitted
  const existingAssessment = await prisma.assessment.findUnique({
    where: {
      periodId_employeeId_raterId: {
        periodId: activePeriod.id,
        employeeId: targetEmployeeId,
        raterId: session.employeeId
      }
    }
  });

  if (existingAssessment && existingAssessment.status === "SUBMITTED") {
    return (
      <div className="max-w-container-max mx-auto p-8 text-center bg-surface-card rounded-xl border border-border-subtle mt-8">
        <span className="material-symbols-outlined text-status-success text-6xl mb-4">check_circle</span>
        <h2 className="font-headline-md text-headline-md text-on-surface mb-2">Penilaian Selesai</h2>
        <p className="text-secondary">Anda sudah menyelesaikan penilaian untuk {assignment.employee.name}.</p>
        <a href="/assessment-360" className="inline-block mt-6 px-6 py-2 bg-primary text-on-primary rounded-lg">Kembali ke Daftar Tugas</a>
      </div>
    );
  }

  const indicators = await prisma.indicator.findMany({
    where: { status: "ACTIVE" },
    include: { akhlakValue: true },
    orderBy: { akhlakValue: { name: 'asc' } }
  });

  return (
    <div className="max-w-container-max mx-auto flex flex-col gap-margin-desktop">
      <div>
        <a href="/assessment-360" className="inline-flex items-center gap-2 text-primary hover:underline font-label-md mb-4">
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Kembali
        </a>
        <h1 className="font-headline-lg text-headline-lg text-on-surface mb-2">Penilaian 360°</h1>
        <p className="font-body-md text-body-md text-secondary">
          Anda sedang menilai <strong className="text-on-surface">{assignment.employee.name}</strong> sebagai <strong className="text-on-surface">{assignment.raterType}</strong>.
        </p>
      </div>

      <AssessmentForm360 
        periodId={activePeriod.id} 
        targetEmployeeId={targetEmployeeId} 
        raterType={assignment.raterType}
        indicators={indicators} 
      />
    </div>
  );
}
