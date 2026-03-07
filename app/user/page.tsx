'use client';

import { useState, useEffect } from 'react';
import UserSelect from '@/components/users/UserSelect';
import PasswordForm from '@/components/users/PasswordForm';
import ReportForm from '@/components/users/ReportForm';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function UserPage() {
  const [selectedUser,    setSelectedUser]    = useState<{ id: string; name: string } | null>(null);
  const [verified,        setVerified]        = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    fetch('/api/user/session', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (data.deleted) {
          toast.error('Your account has been removed. Please contact admin.');
        } else if (data.user) {
          setSelectedUser({ id: data.user.userId, name: data.user.name });
          setVerified(true);
        }
      })
      .catch(() => {})
      .finally(() => setCheckingSession(false));
  }, []);

  const handleLogout = async () => {
    await fetch('/api/user/verify', { method: 'DELETE' });
    setVerified(false);
    setSelectedUser(null);
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-2.5 shadow-sm">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <span className="text-white text-sm font-bold">G</span>
        </div>
        <div>
          <p className="text-slate-800 font-bold text-sm leading-tight">GrandJournify</p>
          <p className="text-blue-500 text-xs">Driver Portal</p>
        </div>
      </div>

      <div className="flex flex-col items-center justify-start p-4 pt-6">
        <div className="w-full max-w-sm">
          {!verified && (
            <div className="text-center mb-6">
              <h1 className="text-2xl font-bold text-slate-800">Daily Report</h1>
              <p className="text-slate-500 text-sm mt-1">Select your name to continue</p>
            </div>
          )}

          {verified && selectedUser ? (
            <ReportForm
              driverName={selectedUser.name}
              driverId={selectedUser.id}
              onLogout={handleLogout}
            />
          ) : selectedUser ? (
            <PasswordForm
              userId={selectedUser.id}
              userName={selectedUser.name}
              onSuccess={() => setVerified(true)}
              onBack={() => setSelectedUser(null)}
            />
          ) : (
            <UserSelect onSelect={setSelectedUser} />
          )}
        </div>
      </div>
    </div>
  );
}