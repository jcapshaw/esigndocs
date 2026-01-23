import React from 'react';
import { Button } from './Button';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';

interface NavbarProps {
    user: { email: string | null } | null;
    view: 'create' | 'dashboard' | 'certificate' | 'customers' | 'templates';
    onViewChange: (view: 'create' | 'dashboard' | 'certificate' | 'customers' | 'templates') => void;
    onNewEnvelope: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ user, view, onViewChange, onNewEnvelope }) => {
    return (
        <nav className="sticky top-0 h-20 glass-morphism flex items-center justify-between px-12 z-50">
            <div className="flex items-center gap-12">
                <div className="flex items-center gap-3 cursor-pointer group" onClick={() => onViewChange('dashboard')}>
                    <div className="bg-indigo-600 p-2 rounded-xl shadow-lg shadow-indigo-100 group-hover:scale-110 transition-transform duration-300">
                        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                    </div>
                    <span className="font-extrabold text-slate-900 text-xl tracking-tight">DocuSignify <span className="text-indigo-600">AI</span></span>
                </div>
                <div className="flex items-center gap-2 bg-slate-100/50 p-1.5 rounded-2xl">
                    <button
                        onClick={() => onViewChange('dashboard')}
                        className={`px-4 py-2 text-sm font-semibold transition-all duration-300 rounded-xl ${view === 'dashboard' ? 'bg-white text-indigo-600 shadow-sm scale-105' : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'}`}
                    >
                        Dashboard
                    </button>
                    <button
                        onClick={() => onViewChange('customers')}
                        className={`px-4 py-2 text-sm font-semibold transition-all duration-300 rounded-xl ${view === 'customers' ? 'bg-white text-indigo-600 shadow-sm scale-105' : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'}`}
                    >
                        Customers
                    </button>
                    <button
                        onClick={() => onViewChange('templates')}
                        className={`px-4 py-2 text-sm font-semibold transition-all duration-300 rounded-xl ${view === 'templates' ? 'bg-white text-indigo-600 shadow-sm scale-105' : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'}`}
                    >
                        Templates
                    </button>
                </div>
            </div>
            <div className="flex items-center gap-6">
                <Button size="md" onClick={onNewEnvelope} className="animate-scale-in">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" />
                    </svg>
                    New Envelope
                </Button>
                <div className="flex items-center gap-4 pl-6 border-l border-slate-200">
                    <div className="flex flex-col items-end">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Operator</span>
                        <span className="text-sm font-semibold text-slate-700">{user?.email?.split('@')[0]}</span>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => signOut(auth)} className="text-red-500 hover:bg-red-50 hover:text-red-600">
                        Logout
                    </Button>
                </div>
            </div>
        </nav>
    );
};
