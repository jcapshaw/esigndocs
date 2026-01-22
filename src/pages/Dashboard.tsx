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
    return (
        <div className="p-10 max-w-6xl mx-auto">
            <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-800">All Envelopes</h2>
                <p className="text-slate-500 text-sm">Review status and audit trails for all active requests.</p>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50 border-b border-slate-200">
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Document / Customer</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Status</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Signers</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase">Updated</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {envelopes.length === 0 ? (
                            <tr>
                                <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">No envelopes found.</td>
                            </tr>
                        ) : envelopes.map(env => {
                            const customer = customers.find(c => c.id === env.customerId);
                            return (
                                <tr key={env.id} className="hover:bg-slate-50/50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="font-semibold text-slate-800">{env.name}</div>
                                        <div className="text-[11px] text-indigo-600 font-bold bg-indigo-50 inline-block px-1.5 rounded mt-1">{customer?.name || 'No Customer'}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${env.status === 'completed' ? 'bg-green-100 text-green-700' :
                                            env.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                                            }`}>
                                            {env.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex -space-x-2">
                                            {env.signers.map(s => (
                                                <div key={s.id} className="w-7 h-7 rounded-full border-2 border-white flex items-center justify-center text-[10px] text-white font-bold" style={{ backgroundColor: s.color }} title={s.name}>
                                                    {s.name[0]}
                                                </div>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-xs text-slate-500">
                                        {new Date(env.updatedAt).toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button variant="ghost" size="sm" onClick={() => onViewCertificate(env.id)}>Audit</Button>
                                            <Button variant="secondary" size="sm" onClick={() => onEditEnvelope(env)}>Edit</Button>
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
