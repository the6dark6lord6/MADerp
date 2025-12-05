'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from '@/lib/auth-client';

interface DebugProfile {
  label: string;
  email: string;
  password: string;
  role: string;
}

const DEBUG_PROFILES: DebugProfile[] = [
  {
    label: 'Tech - Jean Tremblay',
    email: 'jean.tremblay@madservices.pro',
    password: 'password123',
    role: 'tech',
  },
  {
    label: 'Dispatcher - David Chasse',
    email: 'david.chasse@madservices.ca',
    password: 'dispatch',
    role: 'dispatcher',
  },
  {
    label: 'Admin - Sophie Gagnon',
    email: 'sophie.gagnon@madservices.ca',
    password: 'password123',
    role: 'admin',
  },
];

export function DebugRoleSwitcher() {
  const router = useRouter();
  const [loadingEmail, setLoadingEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSwitch = async (profile: DebugProfile) => {
    setLoadingEmail(profile.email);
    setError(null);
    try {
      const result = await signIn.email({
        email: profile.email,
        password: profile.password,
      });

      if (result.error) {
        throw new Error(result.error.message || 'Impossible de changer de contexte');
      }

      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Erreur lors du changement de contexte');
    } finally {
      setLoadingEmail(null);
    }
  };

  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-slate-900">Debug: changer de contexte</p>
          <p className="text-xs text-slate-500">
            Ces boutons reconnectent la session avec les comptes de test.
          </p>
        </div>
      </div>

      {error && (
        <p className="mt-3 text-xs text-red-600">
          {error}
        </p>
      )}

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {DEBUG_PROFILES.map((profile) => (
          <button
            key={profile.email}
            type="button"
            onClick={() => handleSwitch(profile)}
            disabled={loadingEmail !== null}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-left text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 disabled:opacity-50"
          >
            <span className="block text-slate-900">{profile.label}</span>
            <span className="text-[11px] text-slate-500">{profile.role}</span>
            {loadingEmail === profile.email && (
              <span className="mt-1 block text-[11px] text-blue-600">
                Changement en cours...
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

