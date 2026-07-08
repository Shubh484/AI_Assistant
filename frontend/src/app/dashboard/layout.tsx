'use client';

import ProtectedRoute from '../../components/ProtectedRoute';
import Sidebar from '../../components/Sidebar';
import ChatWidget from '../../components/ChatWidget';
import { useAppSelector } from '../../store/hooks';

function DashboardLayoutContent({ children }: { children: React.ReactNode }) {
  const { user } = useAppSelector((state) => state.auth);

  return (
    <ProtectedRoute>
      <div className="flex min-h-screen bg-background relative overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-auto z-10">
          <div className="p-6 lg:p-8 max-w-7xl mx-auto">{children}</div>
        </main>
        {user?.organizationId && <ChatWidget orgId={user.organizationId} />}
      </div>
    </ProtectedRoute>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardLayoutContent>{children}</DashboardLayoutContent>;
}
