'use client';
import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, ArrowLeft, LogOut, Loader2, Calendar } from 'lucide-react';

function SuccessContent() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const date         = searchParams.get('date') || '';
  const [checking, setChecking] = useState(false);

  useEffect(() => { if (!date) router.replace('/user'); }, [date, router]);

  const handleLogout = async () => {
    await fetch('/api/user/verify', { method: 'DELETE' });
    router.replace('/user');
  };

  if (!date) return null;

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-57px)] p-6">
      <div className="w-full max-w-sm flex flex-col gap-4">

        {/* Success card */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5 ring-8 ring-green-50">
            <CheckCircle2 className="w-10 h-10 text-green-500" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 mb-1">Report Submitted!</h1>
          <p className="text-slate-500 text-sm mb-5">Your daily report has been saved.</p>
          <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 text-blue-600 font-semibold text-sm px-4 py-2 rounded-xl">
            <Calendar className="w-4 h-4" />
            {date}
          </div>
        </div>

        {/* Go back — stays logged in, returns to report form */}
        <button
          onClick={() => router.push('/user')}
          disabled={checking}
          className="w-full h-14 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-blue-300 text-white font-bold text-base rounded-2xl shadow-md shadow-blue-100 transition-all flex items-center justify-center gap-2"
        >
          {checking
            ? <><Loader2 className="w-5 h-5 animate-spin" />Loading...</>
            : <><ArrowLeft className="w-5 h-5" />Go Back</>}
        </button>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="w-full h-14 bg-white hover:bg-slate-50 text-slate-600 hover:text-red-500 font-bold text-base rounded-2xl border border-slate-200 shadow-sm transition-all flex items-center justify-center gap-2"
        >
          <LogOut className="w-5 h-5" /> Logout
        </button>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  const router = useRouter();

  const handleLogout = async () => {
    await fetch('/api/user/verify', { method: 'DELETE' });
    router.replace('/user');
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Brand bar with back + logout */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between shadow-sm">
        <button
          onClick={() => router.push('/user')}
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">G</span>
          </div>
          <p className="text-slate-800 font-bold text-sm">GrandJournify</p>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 hover:bg-red-50 hover:text-red-500 transition-colors text-xs font-semibold border border-slate-200"
        >
          <LogOut className="w-3.5 h-3.5" /> Logout
        </button>
      </div>

      <Suspense fallback={
        <div className="flex items-center justify-center min-h-[calc(100vh-57px)]">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
        </div>
      }>
        <SuccessContent />
      </Suspense>
    </div>
  );
}