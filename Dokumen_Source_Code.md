2 Source Code
Source code merupakan bagian yang berisi kode program dari sistem informasi yang dikembangkan. Pada bagian ini, source code disusun berdasarkan struktur halaman dan fungsi utama dalam Sistem Penilaian 360 Derajat berbasis Core Values AKHLAK. Penyusunan source code dilakukan per halaman agar lebih mudah dipahami, diperiksa, dan dikaitkan dengan fitur yang telah dijelaskan pada bagian sebelumnya. Adapun link repository github yang kami miliki: [LINK GITHUB ANDA DI SINI]

1. Source Code

### 1. Konfigurasi Database (Prisma Schema)


**File: `prisma/schema.prisma`**
```prisma
// This is your Prisma schema file,
// learn more about it in the docs: https://pris.ly/d/prisma-schema

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = "file:./dev.db"
}

model User {
  id         String   @id @default(uuid())
  name       String
  email      String   @unique
  password   String
  role       String   // e.g., "ADMIN_HR", "KARYAWAN", "MANAGER", "MANAJEMEN"
  employeeId String?  @unique
  employee   Employee? @relation(fields: [employeeId], references: [id])
  status     String   @default("ACTIVE")
  createdAt  DateTime @default(now())
  updatedAt  DateTime @updatedAt
  auditLogs  AuditLog[]
}

model Employee {
  id             String   @id @default(uuid())
  employeeNumber String   @unique
  name           String
  email          String   @unique
  positionId     String?
  position       Position? @relation(fields: [positionId], references: [id])
  unitId         String?
  unit           Unit?     @relation(fields: [unitId], references: [id])
  managerId      String?
  manager        Employee? @relation("ManagerSubordinates", fields: [managerId], references: [id])
  subordinates   Employee[] @relation("ManagerSubordinates")
  status         String   @default("ACTIVE")
  user           User?
  
  // Relations for Assessment
  assessmentsGiven    Assessment[] @relation("Rater")
  assessmentsReceived Assessment[] @relation("Employee")
  raterAssignmentsRater    RaterAssignment[] @relation("RaterAssignmentRater")
  raterAssignmentsEmployee RaterAssignment[] @relation("RaterAssignmentEmployee")
  scoreResults        ScoreResult[]
}

model Unit {
  id          String   @id @default(uuid())
  name        String
  description String?
  employees   Employee[]
}

model Position {
  id        String   @id @default(uuid())
  name      String
  level     Int      @default(1)
  employees Employee[]
}

model AssessmentPeriod {
  id        String   @id @default(uuid())
  name      String
  startDate DateTime
  endDate   DateTime
  status    String   @default("INACTIVE") // ACTIVE, INACTIVE, CLOSED
  
  assessments       Assessment[]
  raterAssignments  RaterAssignment[]
  scoreResults      ScoreResult[]
}

model AkhlakValue {
  id          String   @id @default(uuid())
  name        String   @unique // Amanah, Kompeten, Harmonis, Loyal, Adaptif, Kolaboratif
  description String?
  indicators  Indicator[]
  scoreResults ScoreResult[]
}

model Indicator {
  id            String   @id @default(uuid())
  statement     String
  weight        Float    @default(1.0)
  status        String   @default("ACTIVE")
  
  akhlakValueId String
  akhlakValue   AkhlakValue @relation(fields: [akhlakValueId], references: [id])
  
  assessmentAnswers AssessmentAnswer[]
}

model RaterAssignment {
  id         String   @id @default(uuid())
  raterType  String   // SELF, PEER, SUBORDINATE, SUPERIOR
  
  periodId   String
  period     AssessmentPeriod @relation(fields: [periodId], references: [id])
  
  employeeId String
  employee   Employee @relation("RaterAssignmentEmployee", fields: [employeeId], references: [id])
  
  raterId    String
  rater      Employee @relation("RaterAssignmentRater", fields: [raterId], references: [id])

  @@unique([periodId, employeeId, raterId])
}

model Assessment {
  id         String   @id @default(uuid())
  raterType  String   // SELF, PEER, SUBORDINATE, SUPERIOR
  status     String   @default("DRAFT") // DRAFT, SUBMITTED
  submittedAt DateTime?

  periodId   String
  period     AssessmentPeriod @relation(fields: [periodId], references: [id])
  
  employeeId String
  employee   Employee @relation("Employee", fields: [employeeId], references: [id])
  
  raterId    String
  rater      Employee @relation("Rater", fields: [raterId], references: [id])

  answers    AssessmentAnswer[]

  @@unique([periodId, employeeId, raterId])
}

model AssessmentAnswer {
  id           String   @id @default(uuid())
  score        Int
  comment      String?

  assessmentId String
  assessment   Assessment @relation(fields: [assessmentId], references: [id])
  
  indicatorId  String
  indicator    Indicator  @relation(fields: [indicatorId], references: [id])

  @@unique([assessmentId, indicatorId])
}

model ScoreResult {
  id          String   @id @default(uuid())
  akhlakScore Float?
  finalScore  Float?
  category    String?

  periodId    String
  period      AssessmentPeriod @relation(fields: [periodId], references: [id])
  
  employeeId  String
  employee    Employee @relation(fields: [employeeId], references: [id])
  
  akhlakValueId String?
  akhlakValue   AkhlakValue? @relation(fields: [akhlakValueId], references: [id])

  @@unique([periodId, employeeId, akhlakValueId])
}

model Notification {
  id        String   @id @default(uuid())
  userId    String
  title     String
  message   String
  status    String   @default("UNREAD") // UNREAD, READ
  createdAt DateTime @default(now())
}

model AuditLog {
  id          String   @id @default(uuid())
  action      String
  module      String
  description String
  createdAt   DateTime @default(now())
  
  userId      String?
  user        User?    @relation(fields: [userId], references: [id])
}

```


### 2. Autentikasi & Keamanan (Middleware & Auth Library)


**File: `src/lib/auth.ts`**
```typescript
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';

const secretKey = process.env.JWT_SECRET || 'super-secret-key-for-akhlak-360';
const key = new TextEncoder().encode(secretKey);

export async function encrypt(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(key);
}

export async function decrypt(input: string): Promise<any> {
  const { payload } = await jwtVerify(input, key, {
    algorithms: ['HS256'],
  });
  return payload;
}

export async function getSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get('session')?.value;
  if (!session) return null;
  try {
    return await decrypt(session);
  } catch (error) {
    return null;
  }
}

export async function updateSession(request: NextRequest) {
  const session = request.cookies.get('session')?.value;
  if (!session) return;

  const parsed = await decrypt(session);
  parsed.expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const res = new Response();
  res.headers.append(
    'Set-Cookie',
    `session=${await encrypt(parsed)}; Path=/; HttpOnly; SameSite=Lax; Expires=${parsed.expires.toUTCString()}`
  );
  return res;
}

```


**File: `src/proxy.ts`**
```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { decrypt } from '@/lib/auth';

const protectedRoutes = ['/dashboard', '/self-assessment', '/monitoring'];

export async function proxy(request: NextRequest) {
  const session = request.cookies.get('session')?.value;
  const { pathname } = request.nextUrl;

  const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route));

  if (isProtectedRoute) {
    if (!session) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    try {
      await decrypt(session);
    } catch (e) {
      // Invalid token
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  // Redirect authenticated users away from login page
  if (pathname === '/login' || pathname === '/') {
    if (session) {
      try {
        await decrypt(session);
        return NextResponse.redirect(new URL('/dashboard', request.url));
      } catch (e) {
        // Fall through
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};

```


**File: `src/app/actions/auth.ts`**
```typescript
'use server';

import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { encrypt } from '@/lib/auth';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export async function login(prevState: any, formData: FormData) {
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;

  if (!username || !password) {
    return { error: 'Username dan Password wajib diisi.' };
  }

  // Find user by email or NIK (employeeNumber)
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { email: username },
        { employee: { employeeNumber: username } }
      ]
    },
    include: {
      employee: true
    }
  });

  if (!user) {
    return { error: 'Akun tidak ditemukan.' };
  }

  const isValid = await bcrypt.compare(password, user.password);

  if (!isValid) {
    return { error: 'Password salah.' };
  }

  // Create session payload
  const sessionPayload = {
    userId: user.id,
    role: user.role,
    name: user.name,
    employeeId: user.employeeId,
    unitId: user.employee?.unitId,
  };

  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const sessionToken = await encrypt({ ...sessionPayload, expires });

  const cookieStore = await cookies();
  cookieStore.set('session', sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    expires,
    sameSite: 'lax',
    path: '/',
  });

  redirect('/dashboard');
}

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete('session');
  redirect('/login');
}

```


### 3. Layout & Navigasi (Sidebar, Topbar)


**File: `src/components/layout/Sidebar.tsx`**
```typescript
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/actions/auth";

export default function Sidebar({ role }: { role?: string }) {
  const pathname = usePathname();

  const baseLinks = [
    { href: "/dashboard", icon: "dashboard", label: "Dashboard" },
  ];

  if (role === "ADMIN_HR") {
    baseLinks.push({ href: "/monitoring", icon: "monitoring", label: "Monitoring Penilaian (HR)" });
  } else {
    // Only Karyawan sees assessment forms
    baseLinks.push({ href: "/self-assessment", icon: "person_check", label: "Self Assessment" });
    baseLinks.push({ href: "/assessment-360", icon: "group", label: "Penilaian 360°" });
  }

  baseLinks.push({ href: "/reports", icon: "assessment", label: "Laporan Penilaian" });

  const links = baseLinks;

  const adminLinks = [
    { href: "#", icon: "badge", label: "Data Karyawan (Admin)" },
    { href: "#", icon: "database", label: "Data Master" },
    { href: "#", icon: "calendar_today", label: "Periode Penilaian" },
    { href: "#", icon: "admin_panel_settings", label: "Manajemen Hak Akses" },
    { href: "#", icon: "history", label: "Audit Log" },
  ];

  return (
    <aside className="fixed left-0 top-0 h-full w-[280px] bg-primary dark:bg-on-primary-fixed-variant shadow-md flex-col p-4 overflow-y-auto z-20 hidden md:flex text-on-primary">
      <div className="flex items-center gap-4 mb-8 px-2 mt-2">
        <div className="w-10 h-10 rounded-lg bg-surface-card flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-primary text-[24px]">energy_savings_leaf</span>
        </div>
        <div>
          <h1 className="font-headline-sm text-headline-sm font-bold text-on-primary">Energi Nusantara</h1>
          <p className="font-label-sm text-label-sm text-on-primary/70">HR Performance Metrics</p>
        </div>
      </div>
      <nav className="flex flex-col gap-2 flex-grow font-label-md text-label-md">
        {links.map((link) => {
          const isActive = pathname === link.href || (pathname.startsWith(link.href) && link.href !== "#");
          return (
            <Link
              key={link.label}
              href={link.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 active:scale-95 font-label-md text-label-md ${
                isActive
                  ? "bg-primary-container text-on-primary-container font-bold"
                  : "text-on-primary/70 hover:text-on-primary hover:bg-primary-container/20"
              }`}
            >
              <span className="material-symbols-outlined">{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
        
        {role === "ADMIN_HR" && (
          <>
            <div className="mt-4 mb-2 px-4">
              <span className="font-label-sm text-label-sm text-on-primary/50 uppercase tracking-wider">Administration</span>
            </div>
            
            {adminLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-on-primary/70 hover:text-on-primary hover:bg-primary-container/20 transition-all duration-200 active:scale-95 font-label-md text-label-md"
              >
                <span className="material-symbols-outlined">{link.icon}</span>
                {link.label}
              </Link>
            ))}
          </>
        )}

        <form action={logout} className="mt-auto mb-4 px-2">
           <button 
            type="submit"
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-error hover:bg-error/10 transition-all duration-200 active:scale-95 font-label-md text-label-md cursor-pointer"
          >
            <span className="material-symbols-outlined">logout</span>
            Logout
          </button>
        </form>
      </nav>
    </aside>
  );
}

```


**File: `src/components/layout/Topbar.tsx`**
```typescript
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

```


**File: `src/components/layout/DashboardLayout.tsx`**
```typescript
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { getSession } from "@/lib/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  return (
    <div className="flex min-h-screen">
      <Sidebar role={session?.role} />
      <div className="flex-1 flex flex-col md:ml-[280px] w-full md:w-[calc(100%-280px)] relative">
        <Topbar name={session?.name} role={session?.role} />
        <main className="flex-1 mt-16 p-gutter md:p-margin-desktop overflow-y-auto">
          {children}
        </main>
        <footer className="mt-auto bg-surface-container-low dark:bg-surface-container-lowest border-t border-border-subtle py-stack-md px-gutter flex justify-between items-center w-full">
          <div className="font-label-sm text-label-sm text-secondary dark:text-secondary-fixed">
            © 2024 PT Energi Nusantara. v1.2.0
          </div>
          <div className="flex gap-4">
            <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Privacy Policy</a>
            <a className="font-label-sm text-label-sm text-on-surface-variant hover:text-primary transition-colors" href="#">Terms of Service</a>
          </div>
        </footer>
      </div>
    </div>
  );
}

```


### 4. Halaman Login


**File: `src/app/login/page.tsx`**
```typescript
"use client";

import { useActionState } from "react";
import { login } from "@/app/actions/auth";

export default function LoginPage() {
  const [state, formAction, isPending] = useActionState(login, null);

  return (
    <main className="min-h-screen flex w-full">
      {/* Left Column: Imagery (Hidden on Mobile) */}
      <div 
        className="hidden lg:flex lg:w-1/2 relative bg-surface-container-high overflow-hidden bg-cover bg-center" 
        style={{ backgroundImage: "url('https://lh3.googleusercontent.com/aida-public/AB6AXuB5K8u5PwqbVcer0tm3pdEfz91CUH2wAPhn4-aXQPsY8JAV4XfAjkVHXgeDjk5NWqW0R8oboDAJiwBg0TnpQG40AWnSRKxGC7dvKtN8M9bUA_O7ztUIf2NRgdym8J0j-acubBemyJ2ilbnBfY2RrVXbGOJKx3sIwvvdMQcSfOB_RSLol9pPc37yfTKsHCKKiiegD-D3E508myJIhVQM8nr-VYINwEdjrP4hYW_GCa1iRjYfPIilbaGCoTtrQ4T7lIToCYEdYyJzap_o')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/80 to-surface-tint/90 mix-blend-multiply"></div>
        <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
          <span className="material-symbols-outlined" style={{ fontSize: "24vw" }}>assessment</span>
        </div>
      </div>
      
      {/* Right Column: Login Card */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-24 bg-gradient-to-br from-surface to-surface-container-low">
        <div className="w-full max-w-[480px] bg-surface-card rounded-xl shadow-[0px_4px_20px_rgba(0,0,0,0.05)] border border-border-subtle p-8 sm:p-12 flex flex-col gap-stack-lg relative overflow-hidden z-10">
          
          {/* Header / Brand */}
          <div className="flex flex-col gap-stack-sm items-start mb-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded bg-primary flex items-center justify-center text-on-primary">
                <span className="material-symbols-outlined text-[20px]">bolt</span>
              </div>
              <span className="font-headline-md text-headline-md text-primary tracking-tight">PT Energi Nusantara</span>
            </div>
            <h1 className="font-headline-sm text-headline-sm text-on-surface leading-tight">
              Sistem Penilaian 360° Core Values AKHLAK
            </h1>
            <p className="font-body-md text-body-md text-secondary mt-1">
              Silakan masuk ke akun Anda
            </p>
          </div>
          
          {/* Form */}
          <form className="flex flex-col gap-stack-md" action={formAction}>
            {state?.error && (
              <div className="bg-error-container text-on-error-container p-3 rounded-lg font-body-sm flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">error</span>
                {state.error}
              </div>
            )}
            
            {/* Username Field */}
            <div className="flex flex-col gap-2">
              <label className="font-label-sm text-label-sm text-on-surface-variant" htmlFor="username">Username / NIK</label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-3 text-secondary pointer-events-none">person</span>
                <input 
                  className="w-full pl-10 pr-4 py-3 bg-surface border border-border-subtle rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-status-pending" 
                  id="username" 
                  name="username" 
                  placeholder="Masukkan NIK atau Email" 
                  type="text"
                  required
                />
              </div>
            </div>
            
            {/* Password Field */}
            <div className="flex flex-col gap-2">
              <label className="font-label-sm text-label-sm text-on-surface-variant" htmlFor="password">Password</label>
              <div className="relative flex items-center">
                <span className="material-symbols-outlined absolute left-3 text-secondary pointer-events-none">lock</span>
                <input 
                  className="w-full pl-10 pr-10 py-3 bg-surface border border-border-subtle rounded-lg font-body-md text-body-md text-on-surface focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors placeholder:text-status-pending" 
                  id="password" 
                  name="password" 
                  placeholder="••••••••" 
                  type="password"
                  required
                />
                <button className="absolute right-3 text-secondary hover:text-primary transition-colors focus:outline-none" type="button">
                  <span className="material-symbols-outlined">visibility</span>
                </button>
              </div>
            </div>
            
            {/* Options */}
            <div className="flex items-center justify-between mt-2">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input className="w-4 h-4 rounded border-border-subtle text-primary focus:ring-primary focus:ring-offset-surface-card transition-colors" type="checkbox"/>
                <span className="font-body-sm text-body-sm text-secondary group-hover:text-on-surface transition-colors">Ingat saya</span>
              </label>
              <a className="font-label-sm text-label-sm text-primary hover:text-primary-container hover:underline transition-all" href="#">Lupa Password?</a>
            </div>
            
            {/* Action */}
            <button 
              className="mt-4 w-full bg-primary text-on-primary font-label-md text-label-md py-3.5 rounded-lg hover:bg-primary-container active:scale-[0.98] transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-70 disabled:cursor-not-allowed" 
              type="submit"
              disabled={isPending}
            >
              <span>{isPending ? 'Memproses...' : 'Login'}</span>
              {!isPending && <span className="material-symbols-outlined text-[18px]">login</span>}
            </button>
          </form>
          
          {/* Footer / Help */}
          <div className="mt-8 pt-6 border-t border-border-subtle text-center">
            <p className="font-body-sm text-body-sm text-secondary">
              Butuh bantuan? <a className="text-primary font-label-sm hover:underline" href="#">Hubungi HRD Support</a>
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}

```


### 5. Halaman Dashboard


**File: `src/app/dashboard/page.tsx`**
```typescript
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

```


### 6. Modul Self Assessment


**File: `src/app/self-assessment/page.tsx`**
```typescript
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

```


**File: `src/app/self-assessment/SelfAssessmentForm.tsx`**
```typescript
"use client";

import { useState, useTransition } from "react";
import { submitSelfAssessment } from "@/app/actions/assessment";

type Indicator = {
  id: string;
  statement: string;
  akhlakValue: {
    name: string;
    description: string | null;
  };
};

export default function SelfAssessmentForm({
  periodId,
  indicators,
}: {
  periodId: string;
  indicators: Indicator[];
}) {
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [isPending, startTransition] = useTransition();

  const handleRating = (indicatorId: string, rating: number) => {
    setRatings((prev) => ({ ...prev, [indicatorId]: rating }));
  };

  const handleSubmit = () => {
    if (Object.keys(ratings).length < indicators.length) {
      alert("Harap isi semua pertanyaan sebelum mengirim.");
      return;
    }
    startTransition(() => {
      submitSelfAssessment(periodId, ratings);
    });
  };

  const renderRatingButtons = (indicatorId: string) => {
    return [1, 2, 3, 4, 5].map((value) => {
      const isActive = ratings[indicatorId] === value;
      return (
        <button
          key={value}
          onClick={() => handleRating(indicatorId, value)}
          className={`py-3 px-2 border rounded-lg text-center hover:border-primary-container hover:text-primary-container transition-colors font-label-md text-label-md flex flex-col items-center gap-1 ${
            isActive ? "bg-primary-container text-on-primary border-primary-container" : "bg-surface border-border-subtle"
          }`}
        >
          <span>{value}</span>
          <span className={`text-[10px] font-normal leading-tight hidden md:block ${isActive ? "text-on-primary" : "text-secondary"}`}>
            {value === 1 && "Sangat Kurang"}
            {value === 2 && "Kurang"}
            {value === 3 && "Cukup"}
            {value === 4 && "Baik"}
            {value === 5 && "Sangat Baik"}
          </span>
        </button>
      );
    });
  };

  // Group indicators by AKHLAK value
  const groupedIndicators = indicators.reduce((acc, ind) => {
    if (!acc[ind.akhlakValue.name]) acc[ind.akhlakValue.name] = [];
    acc[ind.akhlakValue.name].push(ind);
    return acc;
  }, {} as Record<string, Indicator[]>);

  return (
    <div className="max-w-container-max mx-auto space-y-8 pb-16">
      {/* Header & Context */}
      <div>
        <h1 className="font-headline-lg text-headline-lg text-on-surface mb-2">Self Assessment</h1>
        <p className="font-body-md text-body-md text-on-surface-variant">Isi dengan jujur sesuai perilaku Anda.</p>
      </div>

      {Object.entries(groupedIndicators).map(([valueName, inds]) => (
        <div key={valueName} className="bg-surface-card rounded-xl ambient-shadow border border-border-subtle overflow-hidden">
          {/* Card Header */}
          <div className="p-6 md:p-8 border-b border-border-subtle bg-surface-container-low/50">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-primary-container rounded-lg flex items-center justify-center text-on-primary">
                <span className="font-bold text-xl">{valueName[0]}</span>
              </div>
              <div>
                <h3 className="font-headline-md text-headline-md text-primary">{valueName}</h3>
                <p className="font-body-sm text-body-sm text-secondary">{inds[0].akhlakValue.description}</p>
              </div>
            </div>
          </div>

          {/* Assessment Items */}
          <div className="p-6 md:p-8 space-y-8">
            {inds.map((ind, idx) => (
              <div key={ind.id} className="space-y-4">
                <div className="flex items-start gap-4">
                  <span className="flex-shrink-0 w-8 h-8 rounded-full bg-surface-container flex items-center justify-center font-label-md text-label-md text-primary-container font-bold">{idx + 1}</span>
                  <p className="font-body-md text-body-md text-on-surface pt-1">{ind.statement}</p>
                </div>
                <div className="pl-12">
                  <div className="grid grid-cols-5 gap-2 md:gap-4 max-w-3xl">
                    {renderRatingButtons(ind.id)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Footer Actions */}
      <div className="pt-4 flex justify-end">
        <button 
          onClick={handleSubmit} 
          disabled={isPending}
          className="w-full sm:w-auto px-6 py-3 bg-primary-container text-on-primary font-label-md text-label-md rounded-lg hover:bg-primary-container/90 shadow-sm transition-colors text-center flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isPending ? 'Menyimpan...' : 'Submit Assessment'}
          {!isPending && <span className="material-symbols-outlined text-sm">arrow_forward</span>}
        </button>
      </div>
    </div>
  );
}

```


### 7. Modul Penilaian 360° (Peer & Superior)


**File: `src/app/assessment-360/page.tsx`**
```typescript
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

```


**File: `src/app/assessment-360/[id]/page.tsx`**
```typescript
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

```


**File: `src/app/assessment-360/[id]/AssessmentForm360.tsx`**
```typescript
"use client";

import { useState, useTransition } from "react";
import { submitPeerAssessment } from "@/app/actions/assessment";

type Indicator = {
  id: string;
  statement: string;
  akhlakValue: {
    name: string;
    description: string | null;
  };
};

export default function AssessmentForm360({
  periodId,
  targetEmployeeId,
  raterType,
  indicators,
}: {
  periodId: string;
  targetEmployeeId: string;
  raterType: string;
  indicators: Indicator[];
}) {
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [isPending, startTransition] = useTransition();

  const handleRating = (indicatorId: string, rating: number) => {
    setRatings((prev) => ({ ...prev, [indicatorId]: rating }));
  };

  const handleSubmit = () => {
    if (Object.keys(ratings).length < indicators.length) {
      alert("Harap isi semua pertanyaan sebelum mengirim.");
      return;
    }
    startTransition(() => {
      submitPeerAssessment(periodId, targetEmployeeId, raterType, ratings);
    });
  };

  const renderRatingButtons = (indicatorId: string) => {
    return [1, 2, 3, 4, 5].map((value) => {
      const isActive = ratings[indicatorId] === value;
      return (
        <button
          key={value}
          onClick={() => handleRating(indicatorId, value)}
          className={`py-3 px-2 border rounded-lg text-center hover:border-primary-container hover:text-primary-container transition-colors font-label-md text-label-md flex flex-col items-center gap-1 ${
            isActive ? "bg-primary-container text-on-primary border-primary-container" : "bg-surface border-border-subtle"
          }`}
        >
          <span>{value}</span>
          <span className={`text-[10px] font-normal leading-tight hidden md:block ${isActive ? "text-on-primary" : "text-secondary"}`}>
            {value === 1 && "Sangat Kurang"}
            {value === 2 && "Kurang"}
            {value === 3 && "Cukup"}
            {value === 4 && "Baik"}
            {value === 5 && "Sangat Baik"}
          </span>
        </button>
      );
    });
  };

  const groupedIndicators = indicators.reduce((acc, ind) => {
    if (!acc[ind.akhlakValue.name]) acc[ind.akhlakValue.name] = [];
    acc[ind.akhlakValue.name].push(ind);
    return acc;
  }, {} as Record<string, Indicator[]>);

  return (
    <div className="space-y-8 pb-16">
      {Object.entries(groupedIndicators).map(([valueName, inds]) => (
        <div key={valueName} className="bg-surface-card rounded-xl ambient-shadow border border-border-subtle overflow-hidden">
          <div className="p-6 md:p-8 border-b border-border-subtle bg-surface-container-low/50">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-primary-container rounded-lg flex items-center justify-center text-on-primary">
                <span className="font-bold text-xl">{valueName[0]}</span>
              </div>
              <div>
                <h3 className="font-headline-md text-headline-md text-primary">{valueName}</h3>
                <p className="font-body-sm text-body-sm text-secondary">{inds[0].akhlakValue.description}</p>
              </div>
            </div>
          </div>

          <div className="p-6 md:p-8 space-y-8">
            {inds.map((ind, idx) => (
              <div key={ind.id} className="space-y-4">
                <div className="flex items-start gap-4">
                  <span className="flex-shrink-0 w-8 h-8 rounded-full bg-surface-container flex items-center justify-center font-label-md text-label-md text-primary-container font-bold">{idx + 1}</span>
                  <p className="font-body-md text-body-md text-on-surface pt-1">{ind.statement}</p>
                </div>
                <div className="pl-12">
                  <div className="grid grid-cols-5 gap-2 md:gap-4 max-w-3xl">
                    {renderRatingButtons(ind.id)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="pt-4 flex justify-end">
        <button 
          onClick={handleSubmit} 
          disabled={isPending}
          className="w-full sm:w-auto px-6 py-3 bg-primary-container text-on-primary font-label-md text-label-md rounded-lg hover:bg-primary-container/90 shadow-sm transition-colors text-center flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
        >
          {isPending ? 'Menyimpan...' : 'Submit Penilaian'}
          {!isPending && <span className="material-symbols-outlined text-sm">arrow_forward</span>}
        </button>
      </div>
    </div>
  );
}

```


### 8. Modul Monitoring Penilaian (Admin HR)


**File: `src/app/monitoring/page.tsx`**
```typescript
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

```


### 9. Modul Laporan Penilaian


**File: `src/app/reports/page.tsx`**
```typescript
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

```


### 10. Global Styling (Tailwind CSS v4)


**File: `src/app/globals.css`**
```css
@import "tailwindcss";

@theme {
  --color-primary: #004343;
  --color-on-tertiary-fixed-variant: #6c391c;
  --color-on-tertiary: #ffffff;
  --color-primary-container: #005c5c;
  --color-status-success: #10B981;
  --color-on-secondary: #ffffff;
  --color-surface-container-lowest: #ffffff;
  --color-border-subtle: #E5E7EB;
  --color-surface-tint: #1a6969;
  --color-secondary-fixed: #e1e3e4;
  --color-on-tertiary-fixed: #341100;
  --color-status-warning: #F59E0B;
  --color-tertiary-fixed: #ffdbcb;
  --color-on-tertiary-container: #ffb48e;
  --color-error: #ba1a1a;
  --color-on-primary-fixed: #002020;
  --color-status-error: #EF4444;
  --color-inverse-on-surface: #eaf1ff;
  --color-surface-container: #e6eeff;
  --color-status-pending: #9CA3AF;
  --color-tertiary-container: #7a4426;
  --color-secondary-fixed-dim: #c4c7c8;
  --color-outline-variant: #bec9c8;
  --color-surface-card: #FFFFFF;
  --color-surface-container-highest: #d9e3f6;
  --color-on-primary: #ffffff;
  --color-surface-dim: #d0dbed;
  --color-on-surface-variant: #3f4948;
  --color-primary-fixed: #a8efee;
  --color-surface-container-high: #dee9fc;
  --color-status-info: #3B82F6;
  --color-inverse-surface: #27313f;
  --color-on-error: #ffffff;
  --color-secondary: #5c5f60;
  --color-on-secondary-fixed: #191c1d;
  --color-on-surface: #121c2a;
  --color-surface-bright: #f8f9ff;
  --color-surface: #f8f9ff;
  --color-tertiary-fixed-dim: #ffb691;
  --color-primary-fixed-dim: #8cd3d2;
  --color-on-error-container: #93000a;
  --color-inverse-primary: #8cd3d2;
  --color-outline: #6f7979;
  --color-on-background: #121c2a;
  --color-on-primary-container: #8bd2d1;
  --color-surface-container-low: #eff4ff;
  --color-error-container: #ffdad6;
  --color-background: #f8f9ff;
  --color-tertiary: #5e2e12;
  --color-secondary-container: #dee0e1;
  --color-on-secondary-container: #606364;
  --color-on-secondary-fixed-variant: #444748;
  --color-surface-variant: #d9e3f6;
  --color-on-primary-fixed-variant: #004f4f;

  --spacing-gutter: 24px;
  --spacing-stack-lg: 24px;
  --spacing-stack-md: 16px;
  --spacing-margin-mobile: 16px;
  --spacing-container-max: 1440px;
  --spacing-stack-sm: 8px;
  --spacing-margin-desktop: 40px;

  --font-label-md: "Inter", sans-serif;
  --font-headline-lg: "Inter", sans-serif;
  --font-body-sm: "Inter", sans-serif;
  --font-label-sm: "Inter", sans-serif;
  --font-body-md: "Inter", sans-serif;
  --font-headline-md: "Inter", sans-serif;
  --font-headline-sm: "Inter", sans-serif;
  --font-body-lg: "Inter", sans-serif;
}

@utility text-label-md { font-size: 14px; line-height: 16px; font-weight: 600; }
@utility text-headline-lg { font-size: 32px; line-height: 40px; letter-spacing: -0.02em; font-weight: 700; }
@utility text-body-sm { font-size: 14px; line-height: 20px; font-weight: 400; }
@utility text-label-sm { font-size: 12px; line-height: 16px; font-weight: 500; }
@utility text-body-md { font-size: 16px; line-height: 24px; font-weight: 400; }
@utility text-headline-md { font-size: 24px; line-height: 32px; letter-spacing: -0.01em; font-weight: 600; }
@utility text-headline-sm { font-size: 20px; line-height: 28px; font-weight: 600; }
@utility text-body-lg { font-size: 18px; line-height: 28px; font-weight: 400; }

@layer base {
  body {
    background-color: var(--color-background);
    color: var(--color-on-background);
  }
}

.ambient-shadow { box-shadow: 0px 4px 20px rgba(0, 0, 0, 0.05); }
.rating-btn.active { background-color: var(--color-primary-container); color: white; border-color: var(--color-primary-container); }

```

