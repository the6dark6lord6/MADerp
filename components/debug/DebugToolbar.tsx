'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { signOut } from '@/lib/auth-client';

const DEBUG_ENABLED =
  process.env.NODE_ENV !== 'production' ||
  process.env.NEXT_PUBLIC_ENABLE_DEBUG_TOOLBAR === 'true';

const NAV_LINKS: Array<{ label: string; href: string; description: string }> = [
  { label: 'Dashboard', href: '/dashboard', description: 'Vue accueil' },
  { label: 'Tech UI', href: '/tech', description: 'Liste interventions tech' },
  { label: 'Dispatcher', href: '/dispatcher', description: 'Console dispatch' },
  { label: 'Super Admin', href: '/super-admin', description: 'Gestion comptes' },
  { label: 'Test Capture', href: '/test-capture', description: 'Demo cam/micro' },
];

const AUTH_LINKS = [
  { label: 'Login', href: '/login' },
  { label: 'Signup', href: '/signup' },
];

export function DebugToolbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);

  const show = DEBUG_ENABLED;
  const activePrefix = useMemo(() => pathname ?? '', [pathname]);

  if (!show) {
    return null;
  }

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await signOut();
      router.push('/login');
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2">
      <div className="rounded-2xl border border-slate-300 bg-white/90 shadow-xl backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-2 px-4 py-3 text-xs font-medium text-slate-600">
          <span className="text-slate-900">Debug Nav</span>
          <div className="h-3 w-px bg-slate-300" />
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-md border border-slate-200 px-2 py-1 hover:border-slate-400"
          >
            ← Retour
          </button>
          <button
            type="button"
            onClick={() => router.forward()}
            className="rounded-md border border-slate-200 px-2 py-1 hover:border-slate-400"
          >
            → Suivant
          </button>
          <button
            type="button"
            onClick={() => router.refresh()}
            className="rounded-md border border-slate-200 px-2 py-1 hover:border-slate-400"
          >
            Rafraîchir
          </button>
          <div className="h-3 w-px bg-slate-300" />
          {NAV_LINKS.map((link) => {
            const isActive =
              link.href === '/'
                ? activePrefix === '/'
                : activePrefix.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-md px-2 py-1 transition ${
                  isActive
                    ? 'bg-blue-600 text-white shadow'
                    : 'border border-slate-200 hover:border-blue-300'
                }`}
                title={link.description}
              >
                {link.label}
              </Link>
            );
          })}
          <div className="h-3 w-px bg-slate-300" />
          {AUTH_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md border border-slate-200 px-2 py-1 hover:border-blue-300"
            >
              {link.label}
            </Link>
          ))}
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="rounded-md border border-red-300 px-2 py-1 text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {signingOut ? 'Déconnexion...' : 'Se déconnecter'}
          </button>
        </div>
      </div>
    </div>
  );
}

