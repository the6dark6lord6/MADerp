import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { RoleTabs } from '@/components/layout/RoleTabs';
import { BillingQueueClientWrapper } from '@/components/accounting/BillingQueueClientWrapper';

export default async function AccountingPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect('/login');
  }

  // Vérifier accès (accounting, admin, ou superadmin)
  const allowedRoles = ['accounting', 'admin', 'superadmin'];
  if (!allowedRoles.includes(session.user.role)) {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <RoleTabs role={session.user.role as any} />
      
      {/* Full height console */}
      <div className="h-[calc(100vh-64px)]">
        <BillingQueueClientWrapper />
      </div>
    </div>
  );
}
