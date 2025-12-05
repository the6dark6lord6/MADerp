/**
 * Super Admin Cleanup Page
 * 
 * Master cleanup interface for database management
 */

import { MasterCleanup } from '@/components/super-admin/MasterCleanup';
import { RoleTabs } from '@/components/layout/RoleTabs';
import Link from 'next/link';

export default function CleanupPage() {
  return (
    <div className="min-h-screen bg-slate-50 py-8">
      <RoleTabs role="superadmin" />
      
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Back Button */}
        <div className="mb-6">
          <Link
            href="/super-admin"
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span className="font-medium">Retour Super Admin</span>
          </Link>
        </div>

        <MasterCleanup />
      </div>
    </div>
  );
}
