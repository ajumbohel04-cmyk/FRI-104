import { prisma } from "@/lib/prisma";
import SelfAssessmentForm from "./SelfAssessmentForm";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function SelfAssessmentPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const activePeriod = await prisma.assessmentPeriod.findFirst({
    where: { status: "ACTIVE" }
  });

  if (!activePeriod) {
    return <div className="p-8 text-center text-secondary">Tidak ada periode penilaian aktif saat ini.</div>;
  }

  // Check if they already submitted
  const existingAssessment = await prisma.assessment.findUnique({
    where: {
      periodId_employeeId_raterId: {
        periodId: activePeriod.id,
        employeeId: session.employeeId,
        raterId: session.employeeId
      }
    }
  });

  if (existingAssessment && existingAssessment.status === "SUBMITTED") {
    return (
      <div className="max-w-container-max mx-auto p-8 text-center bg-surface-card rounded-xl border border-border-subtle mt-8">
        <span className="material-symbols-outlined text-status-success text-6xl mb-4">check_circle</span>
        <h2 className="font-headline-md text-headline-md text-on-surface mb-2">Assessment Selesai</h2>
        <p className="text-secondary">Anda sudah menyelesaikan Self Assessment untuk periode ini.</p>
        <a href="/dashboard" className="inline-block mt-6 px-6 py-2 bg-primary text-on-primary rounded-lg">Kembali ke Dashboard</a>
      </div>
    );
  }

  // Fetch indicators
  const indicators = await prisma.indicator.findMany({
    where: { status: "ACTIVE" },
    include: { akhlakValue: true },
    orderBy: { akhlakValue: { name: 'asc' } } // Ideally order by a sequence field
  });

  return <SelfAssessmentForm periodId={activePeriod.id} indicators={indicators} />;
}
