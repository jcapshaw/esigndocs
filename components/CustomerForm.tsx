import React, { useState } from 'react';
import { Button } from '../components/Button';
import { Customer, Signer } from '../types';

interface CustomerFormProps {
    customer?: Customer;
    onSave: (customer: Omit<Customer, 'id'> | Customer) => Promise<void>;
    onCancel: () => void;
}

export const CustomerForm: React.FC<CustomerFormProps> = ({ customer, onSave, onCancel }) => {
    const [formData, setFormData] = useState<Partial<Customer>>({
        name: customer?.name || '',
        email: customer?.email || '',
        phone: customer?.phone || '',
        address: customer?.address || '',
        dob: customer?.dob || '',
        driverLicense: customer?.driverLicense || { number: '', state: '', expiration: '' },
        additionalSigners: customer?.additionalSigners || []
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const dataToSave = customer
            ? { ...customer, ...formData }
            : { ...formData, createdAt: new Date().toISOString() } as Omit<Customer, 'id'>;
        await onSave(dataToSave);
    };

    const addSigner = () => {
        const signers = formData.additionalSigners || [];
        const newSigner: Signer = {
            id: `signer_${Date.now()}`,
            name: '',
            email: '',
            color: '#10b981'
        };
        setFormData({ ...formData, additionalSigners: [...signers, newSigner] });
    };

    const updateSigner = (index: number, field: keyof Signer, value: string) => {
        const signers = [...(formData.additionalSigners || [])];
        signers[index] = { ...signers[index], [field]: value };
        setFormData({ ...formData, additionalSigners: signers });
    };

    const removeSigner = (index: number) => {
        const signers = [...(formData.additionalSigners || [])];
        signers.splice(index, 1);
        setFormData({ ...formData, additionalSigners: signers });
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center">
                    <h2 className="text-xl font-bold text-slate-800">
                        {customer ? 'Edit Customer' : 'Add New Customer'}
                    </h2>
                    <button onClick={onCancel} className="text-slate-400 hover:text-slate-600">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* Basic Info */}
                    <div className="space-y-4">
                        <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Basic Information</h3>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
                            <input
                                type="text"
                                required
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                                <input
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
                            <textarea
                                value={formData.address}
                                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                rows={2}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
                            <input
                                type="date"
                                value={formData.dob}
                                onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            />
                        </div>
                    </div>

                    {/* Driver's License */}
                    <div className="space-y-4">
                        <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Driver's License</h3>

                        <div className="grid grid-cols-3 gap-4">
                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-slate-700 mb-1">License Number</label>
                                <input
                                    type="text"
                                    value={formData.driverLicense?.number}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        driverLicense: { ...formData.driverLicense!, number: e.target.value }
                                    })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">State</label>
                                <input
                                    type="text"
                                    value={formData.driverLicense?.state}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        driverLicense: { ...formData.driverLicense!, state: e.target.value }
                                    })}
                                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                    placeholder="CA"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Expiration Date</label>
                            <input
                                type="date"
                                value={formData.driverLicense?.expiration}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    driverLicense: { ...formData.driverLicense!, expiration: e.target.value }
                                })}
                                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                            />
                        </div>
                    </div>

                    {/* Additional Signers */}
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Additional Signers</h3>
                            <button type="button" onClick={addSigner} className="text-xs text-indigo-600 font-bold hover:underline">
                                + Add Signer
                            </button>
                        </div>

                        {formData.additionalSigners?.map((signer, index) => (
                            <div key={signer.id} className="flex gap-2 items-start p-3 bg-slate-50 rounded-lg">
                                <div className="flex-1 grid grid-cols-2 gap-2">
                                    <input
                                        type="text"
                                        placeholder="Name"
                                        value={signer.name}
                                        onChange={(e) => updateSigner(index, 'name', e.target.value)}
                                        className="px-2 py-1 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500"
                                    />
                                    <input
                                        type="email"
                                        placeholder="Email"
                                        value={signer.email}
                                        onChange={(e) => updateSigner(index, 'email', e.target.value)}
                                        className="px-2 py-1 text-sm border border-slate-300 rounded focus:ring-2 focus:ring-indigo-500"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={() => removeSigner(index)}
                                    className="text-red-500 hover:text-red-700 p-1"
                                >
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                </button>
                            </div>
                        ))}

                        {(!formData.additionalSigners || formData.additionalSigners.length === 0) && (
                            <p className="text-xs text-slate-400 italic text-center py-2">
                                No additional signers. Click "Add Signer" to add co-signers (e.g., spouse).
                            </p>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4 border-t border-slate-200">
                        <Button type="button" variant="secondary" className="flex-1" onClick={onCancel}>
                            Cancel
                        </Button>
                        <Button type="submit" variant="primary" className="flex-1">
                            Save Customer
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};
