import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  await prisma.assessmentAnswer.deleteMany();
  await prisma.assessment.deleteMany();
  await prisma.raterAssignment.deleteMany();
  await prisma.indicator.deleteMany();
  await prisma.akhlakValue.deleteMany();
  await prisma.user.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.assessmentPeriod.deleteMany();
  await prisma.unit.deleteMany();

  // 1. Create Units
  const unitOps = await prisma.unit.create({
    data: { name: 'Divisi Operasional Hulu', description: 'Operasional Energi Hulu' }
  });
  const unitKeu = await prisma.unit.create({
    data: { name: 'Keuangan & Akuntansi', description: 'Keuangan dan Akuntansi Pusat' }
  });

  // 2. Create Assessment Period
  const period = await prisma.assessmentPeriod.create({
    data: {
      name: 'Semester 1 2024',
      startDate: new Date('2024-01-01'),
      endDate: new Date('2024-06-30'),
      status: 'ACTIVE'
    }
  });

  // 3. Create AKHLAK Values & Indicators
  const akhlakValues = [
    { name: 'Amanah', description: 'Memegang teguh kepercayaan yang diberikan.' },
    { name: 'Kompeten', description: 'Terus belajar dan mengembangkan kapabilitas.' },
    { name: 'Harmonis', description: 'Saling peduli dan menghargai perbedaan.' },
    { name: 'Loyal', description: 'Berdedikasi dan mengutamakan kepentingan Bangsa dan Negara.' },
    { name: 'Adaptif', description: 'Terus berinovasi dan antusias dalam menggerakkan ataupun menghadapi perubahan.' },
    { name: 'Kolaboratif', description: 'Membangun kerja sama yang sinergis.' }
  ];

  for (const val of akhlakValues) {
    const createdValue = await prisma.akhlakValue.create({ data: val });
    
    // Add dummy indicators for each
    await prisma.indicator.create({
      data: {
        statement: `Saya mengimplementasikan nilai ${val.name} dalam pekerjaan sehari-hari.`,
        akhlakValueId: createdValue.id
      }
    });
    await prisma.indicator.create({
      data: {
        statement: `Saya memberikan contoh yang baik terkait ${val.name} kepada rekan kerja.`,
        akhlakValueId: createdValue.id
      }
    });
  }

  // 4. Create Employees and Users
  const passwordHash = await bcrypt.hash('password123', 10);

  // Admin User
  await prisma.user.create({
    data: {
      name: 'Budi Santoso (Admin)',
      email: 'admin@energi.com',
      password: passwordHash,
      role: 'ADMIN_HR'
    }
  });

  // Karyawan 1 (Budi Waseso)
  const emp1 = await prisma.employee.create({
    data: {
      employeeNumber: '19820304',
      name: 'Budi Waseso',
      email: 'budi.w@energi.com',
      unitId: unitOps.id,
      user: {
        create: {
          name: 'Budi Waseso',
          email: 'budi.w@energi.com',
          password: passwordHash,
          role: 'KARYAWAN'
        }
      }
    }
  });

  // Karyawan 2 (Anita Setiawan)
  const emp2 = await prisma.employee.create({
    data: {
      employeeNumber: '19901122',
      name: 'Anita Setiawan',
      email: 'anita.s@energi.com',
      unitId: unitKeu.id,
      user: {
        create: {
          name: 'Anita Setiawan',
          email: 'anita.s@energi.com',
          password: passwordHash,
          role: 'KARYAWAN'
        }
      }
    }
  });

  // 5. Create Rater Assignments & Initial Assessments (Self)
  // Budi Waseso Self Assessment
  await prisma.raterAssignment.create({
    data: { raterType: 'SELF', periodId: period.id, employeeId: emp1.id, raterId: emp1.id }
  });
  await prisma.assessment.create({
    data: { raterType: 'SELF', status: 'SUBMITTED', submittedAt: new Date(), periodId: period.id, employeeId: emp1.id, raterId: emp1.id }
  });

  // Anita Setiawan Self Assessment
  await prisma.raterAssignment.create({
    data: { raterType: 'SELF', periodId: period.id, employeeId: emp2.id, raterId: emp2.id }
  });
  await prisma.assessment.create({
    data: { raterType: 'SELF', status: 'DRAFT', periodId: period.id, employeeId: emp2.id, raterId: emp2.id }
  });

  // Budi rates Anita (PEER)
  await prisma.raterAssignment.create({
    data: { raterType: 'PEER', periodId: period.id, employeeId: emp2.id, raterId: emp1.id }
  });

  // Anita rates Budi (PEER)
  await prisma.raterAssignment.create({
    data: { raterType: 'PEER', periodId: period.id, employeeId: emp1.id, raterId: emp2.id }
  });

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
