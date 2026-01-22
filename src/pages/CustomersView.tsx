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
        <div className="p-10 max-w-6xl mx-auto">
            <div className="flex justify-between items-end mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">Customer Folders</h2>
                    <p className="text-slate-500 text-sm">Organize documents by customer and view folder contents.</p>
                </div>
                <Button onClick={handleAddCustomer}>+ Add Customer</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {customers.map(cust => {
                    const custEnvelopes = envelopes.filter(e => e.customerId === cust.id);
                    return (
                        <div
                            key={cust.id}
                            className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                            onClick={() => setSelectedCustomerId(cust.id === selectedCustomerId ? null : cust.id)}
                        >
                            <div className="flex items-center gap-4 mb-4">
                                <div className="w-12 h-12 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600">
                                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" /></svg>
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800">{cust.name}</h3>
                                    <p className="text-xs text-slate-400">{custEnvelopes.length} documents</p>
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button size="sm" className="flex-1" onClick={(e) => { e.stopPropagation(); onNewEnvelope(cust.id); }}>New Request</Button>
                                <Button size="sm" variant="secondary" onClick={(e) => { e.stopPropagation(); onEditCustomer(cust); }}>Edit</Button>
                            </div>

                            {selectedCustomerId === cust.id && (
                                <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                                    {custEnvelopes.map(env => (
                                        <div key={env.id} className="text-xs flex justify-between items-center hover:bg-slate-50 p-2 rounded">
                                            <span className="font-medium text-slate-600">{env.name}</span>
                                            <span className="text-[10px] text-slate-400">{env.status}</span>
                                        </div>
                                    ))}
                                    {custEnvelopes.length === 0 && <p className="text-[10px] text-slate-400 italic text-center">Folder empty.</p>}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};
