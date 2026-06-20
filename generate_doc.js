const fs = require('fs');
const path = require('path');

const filesToInclude = [
  { section: '1. Konfigurasi Database (Prisma Schema)', path: 'prisma/schema.prisma' },
  { section: '2. Autentikasi & Keamanan (Middleware & Auth Library)', path: 'src/lib/auth.ts' },
  { section: '2. Autentikasi & Keamanan (Middleware & Auth Library)', path: 'src/proxy.ts' },
  { section: '2. Autentikasi & Keamanan (Middleware & Auth Library)', path: 'src/app/actions/auth.ts' },
  { section: '3. Layout & Navigasi (Sidebar, Topbar)', path: 'src/components/layout/Sidebar.tsx' },
  { section: '3. Layout & Navigasi (Sidebar, Topbar)', path: 'src/components/layout/Topbar.tsx' },
  { section: '3. Layout & Navigasi (Sidebar, Topbar)', path: 'src/components/layout/DashboardLayout.tsx' },
  { section: '4. Halaman Login', path: 'src/app/login/page.tsx' },
  { section: '5. Halaman Dashboard', path: 'src/app/dashboard/page.tsx' },
  { section: '6. Modul Self Assessment', path: 'src/app/self-assessment/page.tsx' },
  { section: '6. Modul Self Assessment', path: 'src/app/self-assessment/SelfAssessmentForm.tsx' },
  { section: '7. Modul Penilaian 360° (Peer & Superior)', path: 'src/app/assessment-360/page.tsx' },
  { section: '7. Modul Penilaian 360° (Peer & Superior)', path: 'src/app/assessment-360/[id]/page.tsx' },
  { section: '7. Modul Penilaian 360° (Peer & Superior)', path: 'src/app/assessment-360/[id]/AssessmentForm360.tsx' },
  { section: '8. Modul Monitoring Penilaian (Admin HR)', path: 'src/app/monitoring/page.tsx' },
  { section: '9. Modul Laporan Penilaian', path: 'src/app/reports/page.tsx' },
  { section: '10. Global Styling (Tailwind CSS v4)', path: 'src/app/globals.css' }
];

let docContent = `2 Source Code
Source code merupakan bagian yang berisi kode program dari sistem informasi yang dikembangkan. Pada bagian ini, source code disusun berdasarkan struktur halaman dan fungsi utama dalam Sistem Penilaian 360 Derajat berbasis Core Values AKHLAK. Penyusunan source code dilakukan per halaman agar lebih mudah dipahami, diperiksa, dan dikaitkan dengan fitur yang telah dijelaskan pada bagian sebelumnya. Adapun link repository github yang kami miliki: [LINK GITHUB ANDA DI SINI]

1. Source Code
`;

let currentSection = '';

filesToInclude.forEach(fileDef => {
  if (fileDef.section !== currentSection) {
    currentSection = fileDef.section;
    docContent += `\n### ${currentSection}\n\n`;
  }
  
  const fullPath = path.join(__dirname, fileDef.path);
  try {
    const content = fs.readFileSync(fullPath, 'utf-8');
    docContent += `\n**File: \`${fileDef.path}\`**\n`;
    docContent += `\`\`\`${fileDef.path.endsWith('.css') ? 'css' : fileDef.path.endsWith('.prisma') ? 'prisma' : 'typescript'}\n`;
    docContent += content;
    docContent += `\n\`\`\`\n\n`;
  } catch (err) {
    console.error(`Error reading file ${fileDef.path}:`, err);
  }
});

fs.writeFileSync(path.join(__dirname, 'Dokumen_Source_Code.md'), docContent);
console.log('Dokumen_Source_Code.md generated successfully!');
