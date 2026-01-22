import React from 'react';
import { Button } from '../../components/Button';
import { Envelope, Customer } from '../../types';

interface CertificateViewProps {
    envelope: Envelope;
    customer: Customer | undefined;
    onBack: () => void;
}

export const CertificateView: React.FC<CertificateViewProps> = ({ envelope, customer, onBack }) => {
    return (
        <div className="max-w-4xl mx-auto p-12">
            <div className="bg-white shadow-2xl rounded-2xl p-12 border-t-8 border-indigo-600">
                <h1 className="text-3xl font-bold mb-4">Certificate of Completion</h1>
                <div className="bg-slate-50 p-6 rounded-xl mb-8 flex justify-between">
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase">Customer</p>
                        <p className="font-bold text-slate-800">{customer?.name}</p>
                    </div>
                    <div>
                        <p className="text-xs font-bold text-slate-400 uppercase">Envelope ID</p>
                        <p className="font-mono text-xs">{envelope.id}</p>
                    </div>
                </div>
                <div className="space-y-4">
                    {envelope.activities.map(a => (
                        <div key={a.id} className="text-xs flex gap-4 p-2 border-b border-slate-50">
                            <span className="text-slate-400 min-w-[120px]">{new Date(a.timestamp).toLocaleString()}</span>
                            <span className="font-bold text-indigo-600">{a.action}</span>
                            <span>{a.details}</span>
                            <span className="ml-auto text-slate-400">by {a.signerName}</span>
                        </div>
                    ))}
                </div>
            </div>
            <div className="mt-8 flex gap-4 justify-center">
                <Button variant="secondary" onClick={onBack}>Dashboard</Button>
                <Button onClick={() => window.print()}>Print Certificate</Button>
            </div>
        </div>
    );
};
