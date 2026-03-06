'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users, Car, FileText, X, Menu } from 'lucide-react';
import { useState } from 'react';

const links = [
  { href: '/admin/users',   icon: Users,    label: 'Drivers'       },
  { href: '/admin/cars',    icon: Car,      label: 'Vehicles'      },
  { href: '/admin/reports', icon: FileText, label: 'Daily Reports' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const NavLinks = () => (
    <nav className="space-y-1 p-3">
      {links.map(({ href, icon: Icon, label }) => {
        const active = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
              active
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-700/60'
            }`}
          >
            <Icon className="w-5 h-5 flex-shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={() => setOpen(true)}
        className="md:hidden fixed top-4 left-4 z-40 p-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-300 hover:text-white"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Mobile overlay */}
      {open && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/60"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <div className={`md:hidden fixed top-0 left-0 z-50 h-full w-64 bg-slate-900 border-r border-slate-700 transform transition-transform duration-200 ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800">
          <p className="text-white font-bold">GrandJournify</p>
          <button onClick={() => setOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
        <NavLinks />
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-56 bg-slate-900 border-r border-slate-700/80 min-h-screen flex-shrink-0">
        <div className="px-5 py-5 border-b border-slate-800">
          <p className="text-white font-bold text-lg">GrandJournify</p>
          <p className="text-slate-500 text-xs mt-0.5">Admin Panel</p>
        </div>
        <NavLinks />
      </aside>
    </>
  );
}