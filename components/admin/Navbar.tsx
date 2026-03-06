'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { LogOut, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Navbar() {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/auth/admin-logout', { method: 'POST' });
    toast.success('Logged out');
    router.push('/admin-login');
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-6 flex-shrink-0">
      <div className="flex items-center gap-2 ml-12 md:ml-0">
        <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 rounded-full px-3 py-1">
          <Shield className="w-3.5 h-3.5 text-blue-600" />
          <span className="text-xs font-semibold text-blue-700">Admin</span>
        </div>
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleLogout}
        className="text-slate-600 hover:text-red-600 hover:bg-red-50 gap-2"
      >
        <LogOut className="w-4 h-4" />
        <span className="hidden sm:inline">Logout</span>
      </Button>
    </header>
  );
}