"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Lock, AlertCircle, Loader2 } from "lucide-react";

interface Props {
    userId: string;
    userName: string;
    onSuccess: () => void;
    onBack: () => void;
}

export default function PasswordForm({ userId, userName, onSuccess, onBack }: Props) {
    const [password, setPassword] = useState("");
    const [loading, setLoading]   = useState(false);
    const [error, setError]       = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        try {
            const res = await fetch("/api/user/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId, password }),
            });
            if (res.ok) {
                toast.success("Welcome!");
                onSuccess();
            } else {
                setError("Wrong password. Please try again.");
                setPassword("");
            }
        } catch {
            setError("Something went wrong. Try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="bg-white rounded-2xl border border-slate-300 shadow-sm overflow-hidden">
            {/* Header strip */}
            <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-100">
                <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">Driver Login</p>
            </div>

            <div className="p-4 space-y-4">
                {/* Driver identity */}
                <div className="flex items-center gap-3 px-3 py-2.5 bg-blue-50 border border-blue-200 rounded-xl">
                    <div className="w-9 h-9 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                        {userName.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                        <p className="text-slate-900 font-bold text-sm leading-tight truncate">{userName}</p>
                        <p className="text-blue-500 text-xs font-medium mt-0.5">Enter your password to continue</p>
                    </div>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div>
                        <p className="text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                            <Lock className="w-3.5 h-3.5" /> Password
                        </p>
                        <input
                            id="password"
                            type="password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => { setPassword(e.target.value); setError(""); }}
                            autoFocus
                            required
                            className={`w-full h-11 px-3 rounded-xl border text-sm text-slate-900 bg-white placeholder:text-slate-400
                                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all
                                ${error ? "border-red-400 bg-red-50" : "border-slate-300 hover:border-slate-400"}`}
                        />
                        {error && (
                            <div className="flex items-start gap-1.5 mt-1.5 px-2.5 py-2 bg-red-50 border border-red-300 rounded-lg">
                                <AlertCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0 mt-0.5" />
                                <p className="text-xs text-red-500 leading-snug font-medium">{error}</p>
                            </div>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={loading || !password}
                        className="w-full h-12 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:bg-blue-200 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl shadow-sm shadow-blue-100 transition-all flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <><Loader2 className="w-4 h-4 animate-spin" /> Verifying...</>
                        ) : (
                            "Login"
                        )}
                    </button>
                </form>

                {/* Back */}
                <button
                    type="button"
                    onClick={onBack}
                    className="flex items-center gap-1.5 text-slate-500 hover:text-slate-700 text-xs font-semibold transition-colors w-full justify-center pt-1"
                >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back to driver selection
                </button>
            </div>
        </div>
    );
}