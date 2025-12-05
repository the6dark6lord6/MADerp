'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Role = 'tech' | 'dispatcher' | 'admin' | 'superadmin' | 'accounting';

interface NavItem {
  label: string;
  href: string;
  roles: Role[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/dashboard', roles: ['tech', 'dispatcher', 'admin', 'superadmin', 'accounting'] },
  { label: 'Dispatcher', href: '/dispatcher', roles: ['dispatcher', 'admin', 'superadmin'] },
  { label: 'Équipements', href: '/dispatcher/equipment', roles: ['dispatcher', 'admin', 'superadmin', 'accounting'] },
  { label: 'Tech UI', href: '/tech', roles: ['tech', 'superadmin'] },
  { label: 'Comptabilité', href: '/accounting', roles: ['accounting', 'admin', 'superadmin'] },
  { label: 'Carte', href: '/map', roles: ['tech', 'dispatcher', 'admin', 'superadmin'] },
  { label: 'Calendrier', href: '/scheduler', roles: ['dispatcher', 'admin', 'superadmin'] },
  { label: 'Super Admin', href: '/super-admin', roles: ['superadmin'] },
];

interface RoleTabsProps {
  role: Role;
}

export function RoleTabs({ role }: RoleTabsProps) {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((item) => item.roles.includes(role));

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-4">
      <div className="flex flex-wrap gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 shadow-sm">
        {items.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-full px-3 py-1 text-sm font-medium transition-colors ${
                active
                  ? 'bg-blue-600 text-white shadow'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
