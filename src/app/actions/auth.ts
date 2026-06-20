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
