"use client";

import { useState, useEffect, useRef } from "react";
import { ChevronRight, ChevronDown, User, Loader2, Search, X } from "lucide-react";

interface UserItem {
    _id: string;
    name: string;
}
interface Props {
    onSelect: (user: { id: string; name: string }) => void;
}

export default function UserSelect({ onSelect }: Props) {
    const [users, setUsers]       = useState<UserItem[]>([]);
    const [loading, setLoading]   = useState(true);
    const [selected, setSelected] = useState<UserItem | null>(null);
    const [open, setOpen]         = useState(false);
    const [search, setSearch]     = useState("");
    const dropdownRef             = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetch("/api/user/verify", { cache: "no-store" })
            .then((r) => r.json())
            .then((d) => setUsers(d.users || []))
            .finally(() => setLoading(false));
    }, []);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setOpen(false);
                setSearch("");
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    const filtered = search
        ? users.filter((u) => u.name.toLowerCase().includes(search.toLowerCase()))
        : users;

    const handleSelect = (user: UserItem) => {
        setSelected(user);
        setOpen(false);
        setSearch("");
    };

    return (
        <div className="bg-white rounded-2xl border border-slate-300 shadow-sm">
            {/* Header strip */}
            <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-100 rounded-t-2xl">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">Select Driver</p>
            </div>

            <div className="p-4 space-y-3">
                {loading ? (
                    <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                    </div>
                ) : (
                    <div className="relative" ref={dropdownRef}>
                        {/* Trigger button */}
                        <button
                            type="button"
                            onClick={() => { setOpen(!open); setSearch(""); }}
                            className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border text-left transition-all ${
                                open
                                    ? "border-blue-500 ring-2 ring-blue-500/20 bg-white"
                                    : selected
                                      ? "border-blue-400 bg-blue-50"
                                      : "border-slate-300 bg-white hover:border-slate-400"
                            }`}
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold text-white ${
                                    selected ? "bg-blue-600" : "bg-slate-300"
                                }`}>
                                    {selected ? selected.name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
                                </div>
                                <span className={`text-sm font-semibold truncate ${
                                    selected ? "text-slate-900" : "text-slate-400"
                                }`}>
                                    {selected ? selected.name : "Select your name..."}
                                </span>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                                {selected && (
                                    <div
                                        role="button"
                                        tabIndex={0}
                                        onClick={(e) => { e.stopPropagation(); setSelected(null); }}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter" || e.key === " ") {
                                                e.stopPropagation();
                                                setSelected(null);
                                            }
                                        }}
                                        className="p-1 rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </div>
                                )}
                                <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
                            </div>
                        </button>

                        {/* Dropdown */}
                        {open && (
                            <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-300 rounded-xl shadow-lg z-50 overflow-hidden">
                                {/* Search */}
                                <div className="p-2 border-b border-slate-200 bg-slate-50">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                                        <input
                                            autoFocus
                                            placeholder="Search driver..."
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            className="w-full pl-8 pr-3 h-8 text-sm bg-white border border-slate-300 rounded-lg text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                        />
                                    </div>
                                </div>

                                {/* List */}
                                <div className="max-h-52 overflow-y-auto overscroll-contain">
                                    {filtered.length === 0 ? (
                                        <div className="py-8 text-center text-slate-400 text-sm">No drivers found</div>
                                    ) : (
                                        filtered.map((user) => (
                                            <button
                                                key={user._id}
                                                type="button"
                                                onClick={() => handleSelect(user)}
                                                className={`w-full flex items-center gap-3 px-4 py-3 text-left text-sm transition-colors border-b border-slate-100 last:border-0 ${
                                                    selected?._id === user._id ? "bg-blue-50" : "hover:bg-slate-50"
                                                }`}
                                            >
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-white ${
                                                    selected?._id === user._id ? "bg-blue-600" : "bg-slate-300"
                                                }`}>
                                                    {user.name.charAt(0).toUpperCase()}
                                                </div>
                                                <span className={`font-semibold ${
                                                    selected?._id === user._id ? "text-blue-600" : "text-slate-700"
                                                }`}>
                                                    {user.name}
                                                </span>
                                                {selected?._id === user._id && (
                                                    <span className="ml-auto text-blue-500 text-xs font-bold">✓</span>
                                                )}
                                            </button>
                                        ))
                                    )}
                                </div>

                                {/* Footer */}
                                <div className="px-4 py-2 border-t border-slate-200 bg-slate-50">
                                    <p className="text-xs text-slate-400 font-medium">
                                        {filtered.length} of {users.length} drivers
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Continue */}
                <button
                    type="button"
                    onClick={() => selected && onSelect({ id: selected._id, name: selected.name })}
                    disabled={!selected}
                    className="w-full h-12 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-blue-200 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl shadow-sm shadow-blue-100 transition-all flex items-center justify-center gap-2"
                >
                    Continue <ChevronRight className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}