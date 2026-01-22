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
        const newField: SignatureField = {
            id: `field_${Math.random().toString(36).substr(2, 5)}`,
            type, x, y, page: currentPage,
            width: type === 'signature' ? 150 : 100,
            height: 40,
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
        <div className="flex h-[calc(100vh-64px)] overflow-hidden">
            {/* Sidebar */}
            <aside className="w-80 bg-white border-r border-slate-200 flex flex-col shadow-lg z-10">
                <div className="flex-1 overflow-y-auto p-4 space-y-6">
                    <div className="space-y-4">
                        <div>
                            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Target Customer</h3>
                            <select
                                className="w-full bg-slate-50 border-none rounded-lg p-2 text-sm font-bold focus:ring-2 focus:ring-indigo-500"
                                value={activeEnvelope?.customerId}
                                onChange={(e) => onUpdateEnvelope({ ...activeEnvelope!, customerId: e.target.value })}
                            >
                                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Envelope Name</h3>
                            <input
                                type="text"
                                className="w-full bg-slate-50 border-none rounded-lg p-2 text-sm font-bold focus:ring-2 focus:ring-indigo-500"
                                value={activeEnvelope?.name || ''}
                                onChange={(e) => onUpdateEnvelope({ ...activeEnvelope!, name: e.target.value })}
                                placeholder="Envelope Name..."
                            />
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-2">
                            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Documents ({activeEnvelope?.documents.length})</h3>
                            <label className="text-[10px] text-indigo-600 font-bold cursor-pointer hover:underline">
                                + ADD FILE
                                <input type="file" className="hidden" accept=".pdf" multiple onChange={onFileUpload} />
                            </label>
                        </div>
                        <div className="space-y-1">
                            {activeEnvelope?.documents.map((doc, idx) => (
                                <div
                                    key={doc.id}
                                    onClick={() => { setActiveDocIndex(idx); setCurrentPage(1); }}
                                    className={`px-3 py-2 rounded-lg text-xs flex items-center gap-2 cursor-pointer transition-colors ${activeDocIndex === idx ? 'bg-indigo-600 text-white font-bold' : 'hover:bg-slate-50 text-slate-600'}`}
                                >
                                    <svg className="w-4 h-4 opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                                    <span className="truncate">{doc.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-3">
                            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Signers</h3>
                            {activeEnvelope && activeEnvelope.signers.length < 3 && (
                                <button onClick={addSigner} className="text-[10px] text-indigo-600 font-bold hover:underline">+ ADD SIGNER</button>
                            )}
                        </div>
                        <div className="space-y-2">
                            {activeEnvelope?.signers.map((signer) => (
                                <div
                                    key={signer.id}
                                    onClick={() => setActiveSignerId(signer.id)}
                                    className={`p-2 rounded-lg border-2 transition-all cursor-pointer ${activeSignerId === signer.id ? 'border-indigo-500 bg-indigo-50/30' : 'border-slate-100 hover:border-slate-200'}`}
                                >
                                    <div className="flex items-center gap-2">
                                        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: signer.color }}></div>
                                        <input
                                            type="text"
                                            value={signer.name}
                                            onChange={(e) => updateSigner(signer.id, { name: e.target.value })}
                                            className="bg-transparent text-[11px] font-bold focus:outline-none w-full"
                                            placeholder="Name"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {activeEnvelope && activeEnvelope.documents.length > 0 && (
                        <div>
                            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Field Palette</h3>
                            <div className="grid grid-cols-2 gap-2">
                                <Button variant="secondary" size="sm" onClick={() => addField('signature')} className="flex items-center gap-2 h-10">Signature</Button>
                                <Button variant="secondary" size="sm" onClick={() => addField('initial')} className="flex items-center gap-2 h-10">Initials</Button>
                            </div>
                            <Button variant="primary" className="w-full mt-4 h-10 bg-gradient-to-r from-indigo-600 to-violet-600" onClick={handleAutoDetect} isLoading={isAnalyzing}>
                                AI Smart Layout
                            </Button>
                        </div>
                    )}
                </div>

                <div className="p-4 border-t border-slate-100 bg-slate-50 flex gap-2">
                    <Button variant="secondary" className="flex-1" onClick={() => onSave(false)}>Draft</Button>
                    <Button variant="primary" className="flex-[2]" onClick={() => onSave(true)}>Send Now</Button>
                </div>
            </aside>

            <main className="flex-1 flex flex-col relative overflow-hidden bg-slate-200" onMouseMove={onMouseMove} onMouseUp={onMouseUp}>
                <div className="bg-white border-b border-slate-200 p-3 flex items-center justify-between px-8 z-10 shadow-sm h-14">
                    <div className="flex items-center gap-4">
                        <span className="text-sm font-semibold text-slate-700 truncate max-w-[200px]">{activeEnvelope?.documents[activeDocIndex]?.name || 'Viewer'}</span>
                        <div className="flex items-center gap-2">
                            <Button variant="ghost" size="sm" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}>Prev</Button>
                            <span className="text-xs text-slate-600 font-medium">Page {currentPage} of {activeEnvelope?.documents[activeDocIndex]?.numPages || 1}</span>
                            <Button variant="ghost" size="sm" onClick={() => setCurrentPage(p => Math.min(activeEnvelope?.documents[activeDocIndex]?.numPages || 1, p + 1))} disabled={currentPage === activeEnvelope?.documents[activeDocIndex]?.numPages}>Next</Button>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}>-</Button>
                        <span className="text-xs text-slate-500">{Math.round(zoom * 100)}%</span>
                        <Button variant="ghost" size="sm" onClick={() => setZoom(z => Math.min(3, z + 0.1))}>+</Button>
                    </div>
                </div>

                <div className="flex-1 overflow-auto p-12 flex justify-center">
                    {activeEnvelope?.documents[activeDocIndex] ? (
                        <div ref={containerRef} className="relative shadow-2xl bg-white" style={{ width: canvasSize.width || 'auto', height: canvasSize.height || 'auto' }}>
                            <canvas ref={canvasRef} className="rounded-sm" />
                            {activeEnvelope.documents[activeDocIndex].fields.filter(f => f.page === currentPage).map(field => {
                                const fieldSigner = activeEnvelope.signers.find(s => s.id === field.signerId);
                                return (
                                    <div
                                        key={field.id}
                                        className={`absolute signature-field flex flex-col justify-center border-2 rounded-md p-1 group select-none ${draggedField === field.id ? 'z-50 shadow-lg scale-105' : 'z-20'}`}
                                        style={{ left: `${field.x}%`, top: `${field.y}%`, width: field.width, height: field.height, transform: 'translate(-50%, -50%)', borderColor: fieldSigner?.color || '#94a3b8', backgroundColor: `${fieldSigner?.color}15` }}
                                        onMouseDown={(e) => { e.stopPropagation(); setDraggedField(field.id); }}
                                    >
                                        <span className="text-[9px] uppercase font-bold" style={{ color: fieldSigner?.color }}>{field.type}</span>
                                        <div className="flex-1 border-b border-dashed mb-1" style={{ borderColor: `${fieldSigner?.color}50` }}></div>
                                        <span className="text-[8px] font-medium truncate" style={{ color: fieldSigner?.color }}>{fieldSigner?.name}</span>
                                        <button className="opacity-0 group-hover:opacity-100 text-white rounded-full w-4 h-4 flex items-center justify-center absolute -top-2 -right-2 shadow-sm" style={{ backgroundColor: fieldSigner?.color }} onClick={(e) => { e.stopPropagation(); removeField(field.id); }}>×</button>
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
