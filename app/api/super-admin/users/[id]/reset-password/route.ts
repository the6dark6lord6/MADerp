import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'crypto';
import { requireSession, UnauthorizedError } from '@/lib/api/auth';
import { auth } from '@/lib/auth';

const SUPERADMIN_ROLE = 'superadmin';

function assertSuperAdmin(role: string) {
  if (role !== SUPERADMIN_ROLE) {
    throw new Error('forbidden');
  }
}

function generateTemporaryPassword(length = 12) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%';
  const bytes = randomBytes(length);
  let password = '';
  for (let i = 0; i < length; i++) {
    password += alphabet[bytes[i] % alphabet.length];
  }
  return password;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireSession(request);
    assertSuperAdmin(session.user.role);

    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const manualPassword = typeof body?.password === 'string' ? body.password.trim() : '';

    let tempPassword: string;
    if (manualPassword) {
      if (manualPassword.length < 8) {
        return NextResponse.json(
          { error: 'Le mot de passe doit contenir au moins 8 caractères.' },
          { status: 400 },
        );
      }
      tempPassword = manualPassword;
    } else {
      const requestedLength = Number(body?.length) || 12;
      const length = Math.min(Math.max(requestedLength, 8), 64);
      tempPassword = generateTemporaryPassword(length);
    }

    await auth.api.setUserPassword({
      body: {
        userId: id,
        newPassword: tempPassword,
      },
    });

    return NextResponse.json({
      tempPassword,
      generated: !manualPassword,
    });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (error instanceof Error && error.message === 'forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    console.error('Super-admin reset password error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
