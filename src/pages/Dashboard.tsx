import React from 'react';
import { Button } from '../../components/Button';
import { Envelope, Customer } from '../../types';

interface DashboardProps {
    envelopes: Envelope[];
    customers: Customer[];
    onViewCertificate: (envelopeId: string) => void;
    onEditEnvelope: (envelope: Envelope) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ envelopes, customers, onViewCertificate, onEditEnvelope }) => {
    const stats = {
        total: envelopes.length,
        completed: envelopes.filter(e => e.status === 'completed').length,
        pending: envelopes.filter(e => e.status === 'pending').length,
    };

    return (
        <div className="p-12 max-w-7xl mx-auto animate-fade-in">
            <div className="flex justify-between items-end mb-12">
                <div>
                    <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">Active Envelopes</h2>
                    <p className="text-slate-500 mt-2 font-medium">Manage your digital signing workflow and track progress.</p>
                </div>
                <div className="flex gap-4">
                    <div className="bg-white px-6 py-3 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center min-w-[100px]">
                        <span className="text-2xl font-bold text-slate-900">{stats.total}</span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total</span>
                    </div>
                    <div className="bg-white px-6 py-3 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center min-w-[100px]">
                        <span className="text-2xl font-bold text-green-600">{stats.completed}</span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Signed</span>
                    </div>
                    <div className="bg-white px-6 py-3 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center min-w-[100px]">
                        <span className="text-2xl font-bold text-amber-500">{stats.pending}</span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Pending</span>
                    </div>
                </div>
            </div>

            <div className="card-premium !p-0 overflow-hidden animate-slide-up">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50/50 border-b border-slate-100">
                            <th className="px-8 py-5 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Document / Customer</th>
                            <th className="px-8 py-5 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Status</th>
                            <th className="px-8 py-5 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Signer Readiness</th>
                            <th className="px-8 py-5 text-[11px] font-bold text-slate-400 uppercase tracking-widest">Last Activity</th>
                            <th className="px-8 py-5 text-[11px] font-bold text-slate-400 uppercase tracking-widest text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {envelopes.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-8 py-20 text-center">
                                    <div className="text-slate-300 text-lg font-medium">No active envelopes found.</div>
                                    <div className="text-slate-400 text-sm mt-1">Start by creating a new document request.</div>
                                </td>
                            </tr>
                        ) : envelopes.map((env, idx) => {
                            const customer = customers.find(c => c.id === env.customerId);
                            return (
                                <tr key={env.id} className="group hover:bg-slate-50/50 transition-all duration-300" style={{ animationDelay: `${idx * 50}ms` }}>
                                    <td className="px-8 py-6">
                                        <div className="font-bold text-slate-800 text-base group-hover:text-indigo-600 transition-colors">{env.name}</div>
                                        <div className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
                                            {customer?.name || 'No Customer Assigned'}
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <span className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-widest shadow-sm ${env.status === 'completed' ? 'bg-green-100 text-green-700' :
                                            env.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                                            }`}>
                                            {env.status}
                                        </span>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="flex -space-x-3 hover:space-x-1 transition-all">
                                            {env.signers.map(s => (
                                                <div key={s.id} className="w-9 h-9 rounded-xl border-3 border-white flex items-center justify-center text-xs text-white font-bold shadow-md transition-transform hover:scale-110 hover:z-10" style={{ backgroundColor: s.color }} title={s.name}>
                                                    {s.name[0]}
                                                </div>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="text-xs font-bold text-slate-700">{new Date(env.updatedAt).toLocaleDateString()}</div>
                                        <div className="text-[10px] text-slate-400 font-medium">{new Date(env.updatedAt).toLocaleTimeString()}</div>
                                    </td>
                                    <td className="px-8 py-6 text-right">
                                        <div className="flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button variant="ghost" size="sm" onClick={() => onViewCertificate(env.id)}>View Audit</Button>
                                            <Button variant="secondary" size="sm" onClick={() => onEditEnvelope(env)}>Resume Edit</Button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
