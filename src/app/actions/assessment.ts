'use server';

import { prisma } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';

export async function submitSelfAssessment(periodId: string, answers: Record<string, number>) {
  const session = await getSession();
  if (!session) {
    return { error: 'Sesi telah berakhir. Silakan login kembali.' };
  }

  const employeeId = session.employeeId;
  if (!employeeId) {
    return { error: 'Akun Anda tidak memiliki profil karyawan.' };
  }

  // Verify assignment exists
  const assignment = await prisma.raterAssignment.findUnique({
    where: {
      periodId_employeeId_raterId: {
        periodId,
        employeeId,
        raterId: employeeId
      }
    }
  });

  if (!assignment) {
    return { error: 'Anda tidak memiliki tugas self-assessment di periode ini.' };
  }

  // Create or update assessment
  const assessment = await prisma.assessment.upsert({
    where: {
      periodId_employeeId_raterId: {
        periodId,
        employeeId,
        raterId: employeeId
      }
    },
    update: {
      status: 'SUBMITTED',
      submittedAt: new Date(),
    },
    create: {
      periodId,
      employeeId,
      raterId: employeeId,
      raterType: 'SELF',
      status: 'SUBMITTED',
      submittedAt: new Date(),
    }
  });

  // Save answers
  for (const [indicatorId, score] of Object.entries(answers)) {
    await prisma.assessmentAnswer.upsert({
      where: {
        assessmentId_indicatorId: {
          assessmentId: assessment.id,
          indicatorId
        }
      },
      update: { score },
      create: {
        assessmentId: assessment.id,
        indicatorId,
        score
      }
    });
  }

  redirect('/dashboard');
}

export async function submitPeerAssessment(periodId: string, targetEmployeeId: string, raterType: string, answers: Record<string, number>) {
  const session = await getSession();
  if (!session) {
    return { error: 'Sesi telah berakhir. Silakan login kembali.' };
  }

  const raterId = session.employeeId;
  if (!raterId) {
    return { error: 'Akun Anda tidak memiliki profil karyawan.' };
  }

  // Verify assignment exists
  const assignment = await prisma.raterAssignment.findUnique({
    where: {
      periodId_employeeId_raterId: {
        periodId,
        employeeId: targetEmployeeId,
        raterId
      }
    }
  });

  if (!assignment || assignment.raterType !== raterType) {
    return { error: 'Anda tidak memiliki tugas penilaian ini.' };
  }

  // Create or update assessment
  const assessment = await prisma.assessment.upsert({
    where: {
      periodId_employeeId_raterId: {
        periodId,
        employeeId: targetEmployeeId,
        raterId
      }
    },
    update: {
      status: 'SUBMITTED',
      submittedAt: new Date(),
    },
    create: {
      periodId,
      employeeId: targetEmployeeId,
      raterId,
      raterType: assignment.raterType,
      status: 'SUBMITTED',
      submittedAt: new Date(),
    }
  });

  // Save answers
  for (const [indicatorId, score] of Object.entries(answers)) {
    await prisma.assessmentAnswer.upsert({
      where: {
        assessmentId_indicatorId: {
          assessmentId: assessment.id,
          indicatorId
        }
      },
      update: { score },
      create: {
        assessmentId: assessment.id,
        indicatorId,
        score
      }
    });
  }

  redirect('/assessment-360');
}
