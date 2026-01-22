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
        <nav className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 z-50">
            <div className="flex items-center gap-8">
                <div className="flex items-center gap-2 cursor-pointer" onClick={() => onViewChange('dashboard')}>
                    <div className="bg-indigo-600 p-1.5 rounded-lg shadow-sm">
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                    </div>
                    <span className="font-bold text-slate-800 text-lg tracking-tight">DocuSignify <span className="text-indigo-600">AI</span></span>
                </div>
                <div className="flex items-center gap-6">
                    <button onClick={() => onViewChange('dashboard')} className={`text-sm font-medium transition-colors ${view === 'dashboard' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}>Dashboard</button>
                    <button onClick={() => onViewChange('customers')} className={`text-sm font-medium transition-colors ${view === 'customers' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}>Customers</button>
                    <button onClick={() => onViewChange('templates')} className={`text-sm font-medium transition-colors ${view === 'templates' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}>Templates</button>
                </div>
            </div>
            <div className="flex items-center gap-4">
                <Button size="sm" onClick={onNewEnvelope}>+ New Envelope</Button>
                <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-600">{user?.email}</span>
                    <Button size="sm" variant="ghost" onClick={() => signOut(auth)}>Logout</Button>
                </div>
            </div>
        </nav>
    );
};
