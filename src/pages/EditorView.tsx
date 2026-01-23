import React, { useRef, useCallback, useEffect, useState } from 'react';
import { Button } from '../../components/Button';
import { Envelope, Customer, SignatureField, FieldType, Signer } from '../../types';

declare const pdfjsLib: any;

interface EditorViewProps {
    activeEnvelope: Envelope | null;
    customers: Customer[];
    onUpdateEnvelope: (envelope: Envelope) => void;
    onSave: (asComplete: boolean) => void;
    onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onAutoDetect: (canvasDataUrl: string) => Promise<any[]>;
    isAnalyzing: boolean;
}

export const EditorView: React.FC<EditorViewProps> = ({
    activeEnvelope,
    customers,
    onUpdateEnvelope,
    onSave,
    onFileUpload,
    onAutoDetect,
    isAnalyzing
}) => {
    const [currentPage, setCurrentPage] = useState<number>(1);
    const [activeDocIndex, setActiveDocIndex] = useState(0);
    const [draggedField, setDraggedField] = useState<string | null>(null);
    const [zoom, setZoom] = useState(1.1);
    const [activeSignerId, setActiveSignerId] = useState<string>('s1');
    const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (activeEnvelope && activeEnvelope.signers.length > 0) {
            setActiveSignerId(activeEnvelope.signers[0].id);
        }
    }, [activeEnvelope]);

    const renderPage = useCallback(async (url: string, pageNum: number, scale: number) => {
        if (!url || !canvasRef.current) return;
        const loadingTask = pdfjsLib.getDocument(url);
        const pdf = await loadingTask.promise;
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        canvas.style.width = viewport.width + 'px';
        canvas.style.height = viewport.height + 'px';

        setCanvasSize({ width: viewport.width, height: viewport.height });

        const renderContext = { canvasContext: context, viewport: viewport };
        await page.render(renderContext).promise;
    }, []);

    useEffect(() => {
        const currentDoc = activeEnvelope?.documents[activeDocIndex];
        if (currentDoc) {
            renderPage(currentDoc.url, currentPage, zoom);
        } else {
            setCanvasSize({ width: 0, height: 0 });
        }
    }, [currentPage, activeEnvelope, activeDocIndex, zoom, renderPage]);

    const addField = (type: FieldType, x: number = 20, y: number = 20) => {
        if (!activeEnvelope || activeEnvelope.documents.length === 0) return;

        const dimensions = {
            signature: { w: 160, h: 64 },
            initial: { w: 80, h: 48 },
            date: { w: 120, h: 48 },
            name: { w: 160, h: 48 }
        };

        const dims = dimensions[type as keyof typeof dimensions] || { w: 100, h: 40 };

        const newField: SignatureField = {
            id: `field_${Math.random().toString(36).substr(2, 5)}`,
            type, x, y, page: currentPage,
            width: dims.w,
            height: dims.h,
            signerId: activeSignerId
        };

        const updatedEnvelope = { ...activeEnvelope };
        updatedEnvelope.documents = [...updatedEnvelope.documents];
        updatedEnvelope.documents[activeDocIndex] = {
            ...updatedEnvelope.documents[activeDocIndex],
            fields: [...updatedEnvelope.documents[activeDocIndex].fields, newField]
        };
        onUpdateEnvelope(updatedEnvelope);
    };

    const removeField = (id: string) => {
        if (!activeEnvelope) return;
        const updatedEnvelope = { ...activeEnvelope };
        updatedEnvelope.documents = [...updatedEnvelope.documents];
        updatedEnvelope.documents[activeDocIndex] = {
            ...updatedEnvelope.documents[activeDocIndex],
            fields: updatedEnvelope.documents[activeDocIndex].fields.filter(f => f.id !== id)
        };
        onUpdateEnvelope(updatedEnvelope);
    };

    const addSigner = () => {
        if (!activeEnvelope || activeEnvelope.signers.length >= 3) return;
        const SIGNER_COLORS = ['#4f46e5', '#10b981', '#f59e0b'];
        const newId = `s${Date.now()}`;
        const newSigner: Signer = {
            id: newId,
            name: `Signer ${activeEnvelope.signers.length + 1}`,
            email: '',
            color: SIGNER_COLORS[activeEnvelope.signers.length]
        };
        const updatedEnvelope = {
            ...activeEnvelope,
            signers: [...activeEnvelope.signers, newSigner]
        };
        onUpdateEnvelope(updatedEnvelope);
        setActiveSignerId(newId);
    };

    const updateSigner = (id: string, updates: Partial<Signer>) => {
        if (!activeEnvelope) return;
        const updatedEnvelope = {
            ...activeEnvelope,
            signers: activeEnvelope.signers.map(s => s.id === id ? { ...s, ...updates } : s)
        };
        onUpdateEnvelope(updatedEnvelope);
    };

    const handleAutoDetect = async () => {
        if (!canvasRef.current || !activeEnvelope) return;
        try {
            const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.8);
            const suggestions = await onAutoDetect(dataUrl);

            const newFields = suggestions.map((s: any) => ({
                id: `field_${Math.random().toString(36).substr(2, 5)}`,
                type: s.type as FieldType,
                x: s.x, y: s.y, page: currentPage,
                width: 150, height: 40,
                signerId: activeSignerId
            }));

            const updatedEnvelope = { ...activeEnvelope };
            updatedEnvelope.documents = [...updatedEnvelope.documents];
            updatedEnvelope.documents[activeDocIndex] = {
                ...updatedEnvelope.documents[activeDocIndex],
                fields: [...updatedEnvelope.documents[activeDocIndex].fields, ...newFields]
            };
            onUpdateEnvelope(updatedEnvelope);
        } catch (error) {
            alert("Failed to analyze PDF page.");
        }
    };

    const onMouseMove = (e: React.MouseEvent) => {
        if (draggedField && containerRef.current && activeEnvelope) {
            const rect = containerRef.current.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;

            const updatedEnvelope = { ...activeEnvelope };
            updatedEnvelope.documents = [...updatedEnvelope.documents];
            updatedEnvelope.documents[activeDocIndex] = {
                ...updatedEnvelope.documents[activeDocIndex],
                fields: updatedEnvelope.documents[activeDocIndex].fields.map(f =>
                    f.id === draggedField ? { ...f, x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) } : f
                )
            };
            onUpdateEnvelope(updatedEnvelope);
        }
    };

    const onMouseUp = () => setDraggedField(null);

    return (
        <div className="flex h-[calc(100vh-80px)] overflow-hidden animate-fade-in">
            {/* Sidebar */}
            <aside className="w-84 bg-white border-r border-slate-100 flex flex-col shadow-2xl z-20">
                <div className="flex-1 overflow-y-auto p-6 space-y-8">
                    <div className="space-y-6">
                        <div>
                            <h3 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-3 ml-1">Target Customer</h3>
                            <select
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all appearance-none"
                                value={activeEnvelope?.customerId}
                                onChange={(e) => onUpdateEnvelope({ ...activeEnvelope!, customerId: e.target.value })}
                            >
                                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <h3 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-3 ml-1">Envelope Name</h3>
                            <input
                                type="text"
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:ring-4 focus:ring-indigo-100 focus:border-indigo-500 transition-all placeholder-slate-300"
                                value={activeEnvelope?.name || ''}
                                onChange={(e) => onUpdateEnvelope({ ...activeEnvelope!, name: e.target.value })}
                                placeholder="e.g. Service Agreement v1"
                            />
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-4 ml-1">
                            <h3 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Documents <span className="text-indigo-600 ml-1">({activeEnvelope?.documents.length})</span></h3>
                            <label className="text-[10px] text-indigo-600 font-extrabold cursor-pointer hover:text-indigo-700 transition-colors flex items-center gap-1">
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" /></svg>
                                ADD FILE
                                <input type="file" className="hidden" accept=".pdf" multiple onChange={onFileUpload} />
                            </label>
                        </div>
                        <div className="space-y-2">
                            {activeEnvelope?.documents.map((doc, idx) => (
                                <div
                                    key={doc.id}
                                    onClick={() => { setActiveDocIndex(idx); setCurrentPage(1); }}
                                    className={`px-4 py-3 rounded-xl text-xs flex items-center gap-3 cursor-pointer transition-all duration-300 ${activeDocIndex === idx ? 'bg-indigo-600 text-white font-bold shadow-lg shadow-indigo-100 scale-[1.02]' : 'hover:bg-slate-50 text-slate-600 font-semibold'}`}
                                >
                                    <div className={`p-1.5 rounded-lg ${activeDocIndex === idx ? 'bg-white/20' : 'bg-slate-100'}`}>
                                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                    </div>
                                    <span className="truncate">{doc.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-4 ml-1">
                            <h3 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest">Signers</h3>
                            {activeEnvelope && activeEnvelope.signers.length < 3 && (
                                <button onClick={addSigner} className="text-[10px] text-indigo-600 font-extrabold hover:text-indigo-700 transition-colors flex items-center gap-1">
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 4v16m8-8H4" /></svg>
                                    ADD SIGNER
                                </button>
                            )}
                        </div>
                        <div className="space-y-3">
                            {activeEnvelope?.signers.map((signer) => (
                                <div
                                    key={signer.id}
                                    onClick={() => setActiveSignerId(signer.id)}
                                    className={`p-3 rounded-xl border-2 transition-all duration-300 cursor-pointer ${activeSignerId === signer.id ? 'border-indigo-500 bg-indigo-50/50 shadow-sm' : 'border-slate-100 hover:border-slate-200 bg-white'}`}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center text-[10px] text-white font-black shadow-md shadow-inner" style={{ backgroundColor: signer.color }}>
                                            {signer.id === 's1' ? 'P' : 'S'}
                                        </div>
                                        <div className="flex-1">
                                            <input
                                                type="text"
                                                value={signer.name}
                                                onChange={(e) => updateSigner(signer.id, { name: e.target.value })}
                                                className="bg-transparent text-[11px] font-extrabold text-slate-800 focus:outline-none w-full"
                                                placeholder="Signer display name"
                                            />
                                            <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Recipient</div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {activeEnvelope && activeEnvelope.documents.length > 0 && (
                        <div className="pt-4">
                            <h3 className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest mb-4 ml-1">Field Palette</h3>
                            <div className="grid grid-cols-2 gap-3 mb-4">
                                <button onClick={() => addField('signature')} className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col items-center gap-2 hover:border-indigo-400 hover:bg-slate-50 transition-all group scale-100 active:scale-95">
                                    <div className="w-8 h-8 rounded-lg bg-slate-50 group-hover:bg-indigo-50 flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-500 group-hover:text-slate-700">Signature</span>
                                </button>
                                <button onClick={() => addField('initial')} className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col items-center gap-2 hover:border-indigo-400 hover:bg-slate-50 transition-all group scale-100 active:scale-95">
                                    <div className="w-8 h-8 rounded-lg bg-slate-50 group-hover:bg-indigo-50 flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors">
                                        <span className="text-[10px] font-black tracking-tighter">INI</span>
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-500 group-hover:text-slate-700">Initials</span>
                                </button>
                                <button onClick={() => addField('date')} className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col items-center gap-2 hover:border-indigo-400 hover:bg-slate-50 transition-all group scale-100 active:scale-95">
                                    <div className="w-8 h-8 rounded-lg bg-slate-50 group-hover:bg-indigo-50 flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-500 group-hover:text-slate-700">Date</span>
                                </button>
                                <button onClick={() => addField('name')} className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col items-center gap-2 hover:border-indigo-400 hover:bg-slate-50 transition-all group scale-100 active:scale-95">
                                    <div className="w-8 h-8 rounded-lg bg-slate-50 group-hover:bg-indigo-50 flex items-center justify-center text-slate-400 group-hover:text-indigo-600 transition-colors">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                    </div>
                                    <span className="text-[10px] font-bold text-slate-500 group-hover:text-slate-700">Full Name</span>
                                </button>
                            </div>
                            <Button variant="primary" className="w-full py-4 bg-gradient-to-br from-indigo-600 to-violet-700 shadow-xl shadow-indigo-100 border-none" onClick={handleAutoDetect} isLoading={isAnalyzing}>
                                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                                AI SMART DETECT
                            </Button>
                        </div>
                    )}
                </div>

                <div className="p-6 border-t border-slate-100 bg-white flex gap-3">
                    <Button variant="secondary" className="flex-1 font-bold text-xs py-4" onClick={() => onSave(false)}>SAVE DRAFT</Button>
                    <Button variant="primary" className="flex-[1.5] font-bold text-xs py-4" onClick={() => onSave(true)}>FINALIZE & SEND</Button>
                </div>
            </aside>

            <main className="flex-1 flex flex-col relative overflow-hidden bg-slate-100/50" onMouseMove={onMouseMove} onMouseUp={onMouseUp}>
                <div className="bg-white/80 backdrop-blur-sm border-b border-slate-100 p-4 flex items-center justify-between px-10 z-10 shadow-sm h-16">
                    <div className="flex items-center gap-6">
                        <div className="flex flex-col">
                            <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mb-0.5">Displaying</span>
                            <span className="text-sm font-bold text-slate-900 truncate max-w-[240px] leading-none">{activeEnvelope?.documents[activeDocIndex]?.name || 'Preview Mode'}</span>
                        </div>
                        <div className="h-8 w-px bg-slate-200 mx-2"></div>
                        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white text-slate-600 disabled:opacity-30 transition-all font-bold text-lg leading-none">&lsaquo;</button>
                            <span className="text-[11px] px-3 font-extrabold text-slate-700">PAGE {currentPage} <span className="text-slate-400 ml-1">/ {activeEnvelope?.documents[activeDocIndex]?.numPages || 1}</span></span>
                            <button onClick={() => setCurrentPage(p => Math.min(activeEnvelope?.documents[activeDocIndex]?.numPages || 1, p + 1))} disabled={currentPage === activeEnvelope?.documents[activeDocIndex]?.numPages} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white text-slate-600 disabled:opacity-30 transition-all font-bold text-lg leading-none">&rsaquo;</button>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                            <button onClick={() => setZoom(z => Math.max(0.5, z - 0.1))} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white text-slate-600 transition-all font-bold text-lg leading-none">&minus;</button>
                            <span className="text-[11px] px-2 font-extrabold text-slate-700 w-12 text-center">{Math.round(zoom * 100)}%</span>
                            <button onClick={() => setZoom(z => Math.min(3, z + 0.1))} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white text-slate-600 transition-all font-bold text-lg leading-none">&plus;</button>
                        </div>
                    </div>
                </div>

                <div className="flex-1 overflow-auto p-12 flex justify-center">
                    {activeEnvelope?.documents[activeDocIndex] ? (
                        <div ref={containerRef} className="relative shadow-2xl bg-white" style={{ width: canvasSize.width || 'auto', height: canvasSize.height || 'auto' }}>
                            <canvas ref={canvasRef} className="rounded-sm" />
                            {activeEnvelope.documents[activeDocIndex].fields.filter(f => f.page === currentPage).map(field => {
                                const fieldSigner = activeEnvelope.signers.find(s => s.id === field.signerId);
                                const isDragging = draggedField === field.id;

                                return (
                                    <div
                                        key={field.id}
                                        className={`absolute flex flex-col justify-between border-2 rounded-xl p-2 group select-none cursor-move transition-all duration-200 ${isDragging ? 'z-50 shadow-2xl scale-105 ring-4 ring-indigo-500/20' : 'z-20 shadow-sm'}`}
                                        style={{
                                            left: `${field.x}%`,
                                            top: `${field.y}%`,
                                            width: field.width,
                                            height: field.height,
                                            transform: 'translate(-50%, -50%)',
                                            borderColor: fieldSigner?.color || '#94a3b8',
                                            backgroundColor: isDragging ? `${fieldSigner?.color}30` : `${fieldSigner?.color}15`,
                                            backdropFilter: 'blur(4px)'
                                        }}
                                        onMouseDown={(e) => { e.stopPropagation(); setDraggedField(field.id); }}
                                    >
                                        <div className="flex items-center justify-between pointer-events-none">
                                            <div className="flex items-center gap-1.5 overflow-hidden">
                                                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: fieldSigner?.color }}></div>
                                                <span className="text-[8px] font-black uppercase tracking-widest truncate" style={{ color: fieldSigner?.color }}>
                                                    {field.type === 'signature' ? 'Sign Here' : field.type.toUpperCase()}
                                                </span>
                                            </div>
                                            {isDragging && <div className="w-1.5 h-1.5 border-r-2 border-b-2" style={{ borderColor: fieldSigner?.color }}></div>}
                                        </div>

                                        <div className="flex-1 flex items-center justify-center opacity-40 pointer-events-none">
                                            {field.type === 'signature' && (
                                                <svg className="w-6 h-6" style={{ color: fieldSigner?.color }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                                            )}
                                            {field.type === 'date' && (
                                                <svg className="w-5 h-5" style={{ color: fieldSigner?.color }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2-2v12a2 2 0 002 2z" /></svg>
                                            )}
                                            {field.type === 'initial' && (
                                                <span className="text-xs font-black italic" style={{ color: fieldSigner?.color }}>INI</span>
                                            )}
                                            {field.type === 'name' && (
                                                <svg className="w-5 h-5" style={{ color: fieldSigner?.color }} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                                            )}
                                        </div>

                                        <div className="flex items-center justify-between pointer-events-none mt-auto">
                                            <span className="text-[7px] font-bold truncate max-w-[80%] opacity-80" style={{ color: fieldSigner?.color }}>
                                                {fieldSigner?.name}
                                            </span>
                                        </div>

                                        <button
                                            className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-3 -right-3 w-6 h-6 rounded-full shadow-lg border-2 border-white flex items-center justify-center text-white scale-0 group-hover:scale-100 duration-200 z-[100]"
                                            style={{ backgroundColor: fieldSigner?.color }}
                                            onClick={(e) => { e.stopPropagation(); removeField(field.id); }}
                                        >
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    ) : <div className="text-slate-400 mt-20">No document selected.</div>}
                </div>
            </main>
        </div>
    );
};
