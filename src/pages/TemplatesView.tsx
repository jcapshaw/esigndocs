import React from 'react';
import { Button } from '../../components/Button';
import { Template, Customer } from '../../types';

interface TemplatesViewProps {
    templates: Template[];
    customers: Customer[];
    onUploadTemplate: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onAssignTemplate: (customerId: string, template: Template) => void;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({
    templates,
    customers,
    onUploadTemplate,
    onAssignTemplate
}) => {
    return (
        <div className="p-10 max-w-6xl mx-auto">
            <div className="flex justify-between items-end mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-slate-800">Standard Templates</h2>
                    <p className="text-slate-500 text-sm">Reusable forms for quick customer assignment.</p>
                </div>
                <label className="cursor-pointer">
                    <Button>+ Upload New Template</Button>
                    <input type="file" className="hidden" accept=".pdf" onChange={onUploadTemplate} />
                </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {templates.map(temp => (
                    <div key={temp.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm group">
                        <div className="aspect-[3/4] bg-slate-100 rounded-lg mb-4 flex items-center justify-center text-slate-300">
                            <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                        </div>
                        <h4 className="font-bold text-slate-800 text-sm mb-1">{temp.name}</h4>
                        <p className="text-[10px] text-slate-400 mb-4">{temp.documents[0].numPages} Pages</p>
                        <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <select
                                className="text-[10px] border border-slate-200 rounded p-1 outline-none"
                                onChange={(e) => onAssignTemplate(e.target.value, temp)}
                                defaultValue=""
                            >
                                <option value="" disabled>Assign to Customer...</option>
                                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </div>
                    </div>
                ))}
                {templates.length === 0 && (
                    <div className="col-span-full py-20 bg-white border-2 border-dashed border-slate-200 rounded-xl text-center">
                        <p className="text-slate-400">No templates uploaded. Add your standard forms here.</p>
                    </div>
                )}
            </div>
        </div>
    );
};
