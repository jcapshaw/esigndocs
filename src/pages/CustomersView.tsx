import React, { useState } from 'react';
import { Button } from '../../components/Button';
import { Customer, Envelope } from '../../types';

interface CustomersViewProps {
    customers: Customer[];
    envelopes: Envelope[];
    onAddCustomer: (customer: Omit<Customer, 'id'>) => Promise<void>;
    onNewEnvelope: (customerId: string) => void;
    onEditCustomer: (customer: Customer) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
    customers,
    envelopes,
    onAddCustomer,
    onNewEnvelope,
    onEditCustomer
}) => {
    const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

    const handleAddCustomer = async () => {
        const name = prompt('Customer Name:');
        if (name) {
            await onAddCustomer({
                name,
                email: '',
                createdAt: new Date().toISOString()
            });
        }
    };

    return (
        <div className="p-12 max-w-7xl mx-auto animate-fade-in">
            <div className="flex justify-between items-end mb-12">
                <div>
                    <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">Customer Folders</h2>
                    <p className="text-slate-500 mt-2 font-medium">Manage and organize documents for each client.</p>
                </div>
                <Button onClick={() => onAddCustomer({ name: '', email: '', createdAt: new Date().toISOString() })} className="shadow-lg shadow-indigo-200">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" /></svg>
                    Add New Customer
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {customers.map((cust, idx) => {
                    const custEnvelopes = envelopes.filter(e => e.customerId === cust.id);
                    const isSelected = selectedCustomerId === cust.id;

                    return (
                        <div
                            key={cust.id}
                            style={{ animationDelay: `${idx * 50}ms` }}
                            className={`card-premium group relative flex flex-col transition-all duration-500 animate-slide-up ${isSelected ? 'ring-2 ring-indigo-500 border-transparent shadow-xl scale-[1.02]' : 'hover:scale-[1.01]'}`}
                            onClick={() => setSelectedCustomerId(isSelected ? null : cust.id)}
                        >
                            <div className="flex items-start justify-between mb-6">
                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-colors duration-300 ${isSelected ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-indigo-50 text-indigo-600 group-hover:bg-indigo-100'}`}>
                                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                                    </svg>
                                </div>
                                <div className="text-right">
                                    <span className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Storage</span>
                                    <p className="text-xs font-bold text-slate-500">{custEnvelopes.length} Files</p>
                                </div>
                            </div>

                            <div className="mb-8">
                                <h3 className="text-xl font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors">{cust.name || 'Unnamed Client'}</h3>
                                <p className="text-xs font-semibold text-slate-400 mt-1">{cust.email || 'No email provided'}</p>
                            </div>

                            <div className="flex gap-3 mt-auto">
                                <Button size="sm" className="flex-1 font-bold tracking-tight" onClick={(e) => { e.stopPropagation(); onNewEnvelope(cust.id); }}>
                                    NEW REQUEST
                                </Button>
                                <Button size="sm" variant="secondary" className="px-3" onClick={(e) => { e.stopPropagation(); onEditCustomer(cust); }}>
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                                </Button>
                            </div>

                            {isSelected && (
                                <div className="mt-6 pt-6 border-t border-slate-100 flex flex-col gap-2 animate-fade-in">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Recent Documents</p>
                                    {custEnvelopes.map(env => (
                                        <div key={env.id} className="group/item flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                                            <div className="flex items-center gap-3">
                                                <div className="w-2 h-2 rounded-full bg-indigo-400"></div>
                                                <span className="text-xs font-bold text-slate-700">{env.name}</span>
                                            </div>
                                            <span className={`text-[9px] font-black uppercase tracking-tighter px-2 py-0.5 rounded-md ${env.status === 'completed' ? 'bg-green-100 text-green-600' : 'bg-amber-100 text-amber-600'}`}>
                                                {env.status}
                                            </span>
                                        </div>
                                    ))}
                                    {custEnvelopes.length === 0 && (
                                        <div className="py-8 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                                            <p className="text-xs font-bold text-slate-300 italic">No documents found</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
