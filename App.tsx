
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from './components/Button';
import { analyzeSignatureLines } from './services/geminiService';
import { SignatureField, FieldType, Signer, Envelope, EnvelopeDocument, ActivityEntry, Customer, Template } from './types';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { auth } from './services/firebase';
import AuthForm from './components/AuthForm';
import { saveEnvelope, updateEnvelope, getEnvelopes, saveCustomer, getCustomers, saveTemplate, getTemplates } from './services/firestoreService';
import { uploadPDF } from './services/storageService';

// PDF.js typing support
declare const pdfjsLib: any;

const SIGNER_COLORS = ['#4f46e5', '#10b981', '#f59e0b'];

const App: React.FC = () => {
  // Auth State
  const [user, setUser] = useState<User | null>(null);
  
  // Routing
  const [view, setView] = useState<'create' | 'dashboard' | 'certificate' | 'customers' | 'templates'>('dashboard');
  
  // Data State
  const [envelopes, setEnvelopes] = useState<Envelope[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  
  const [activeEnvelope, setActiveEnvelope] = useState<Envelope | null>(null);
  const [activeDocIndex, setActiveDocIndex] = useState(0);
  const [selectedCertificateId, setSelectedCertificateId] = useState<string | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  // Editor State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [draggedField, setDraggedField] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1.1);
  const [activeSignerId, setActiveSignerId] = useState<string>('s1');
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Initialize PDF.js
  useEffect(() => {
    if (typeof pdfjsLib !== 'undefined') {
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js`;
    }
  }, []);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
    });
    return unsubscribe;
  }, []);

  // Load data when user is authenticated
  useEffect(() => {
    if (user) {
      const loadData = async () => {
        try {
          const [envelopesData, customersData, templatesData] = await Promise.all([
            getEnvelopes(),
            getCustomers(),
            getTemplates()
          ]);
          setEnvelopes(envelopesData);
          setCustomers(customersData);
          setTemplates(templatesData);
        } catch (error) {
          console.error('Error loading data:', error);
        }
      };
      loadData();
    }
  }, [user]);

  // Helper: Log activity
  const logActivity = (action: string, details: string, signerName: string = 'System') => {
    const entry: ActivityEntry = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      action,
      signerName,
      details
    };
    if (activeEnvelope) {
      setActiveEnvelope(prev => prev ? ({
        ...prev,
        activities: [entry, ...prev.activities]
      }) : null);
    }
  };

  // View switchers
  const startNewEnvelope = (custId?: string, template?: Template) => {
    const newId = `env_${Date.now()}`;
    const targetCustId = custId || (customers.length > 0 ? customers[0].id : '');
    
    const newEnv: Envelope = {
      id: newId,
      name: template ? `Template: ${template.name}` : "New Document Set",
      status: 'draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      customerId: targetCustId,
      signers: template?.signers || [{ id: 's1', name: 'Signer 1', email: '', color: SIGNER_COLORS[0] }],
      documents: template?.documents.map(d => ({...d, id: `${d.id}_copy_${Date.now()}`})) || [],
      activities: [{ id: '1', timestamp: new Date().toISOString(), action: 'Created', signerName: 'System', details: template ? `Created from template: ${template.name}` : 'Envelope created' }]
    };
    
    setActiveEnvelope(newEnv);
    setActiveDocIndex(0);
    setActiveSignerId(newEnv.signers[0].id);
    setView('create');
  };

  const saveEnvelope = async (asComplete: boolean = false) => {
    if (!activeEnvelope) return;
    const updated = {
      ...activeEnvelope,
      status: asComplete ? 'pending' : 'draft',
      updatedAt: new Date().toISOString()
    } as Envelope;
    
    try {
      if (activeEnvelope.id.startsWith('env_')) {
        // New envelope
        const firestoreId = await saveEnvelope(updated);
        updated.id = firestoreId;
      } else {
        // Update existing
        await updateEnvelope(activeEnvelope.id, updated);
      }
      
      setEnvelopes(prev => {
        const idx = prev.findIndex(e => e.id === activeEnvelope.id);
        if (idx > -1) {
          const copy = [...prev];
          copy[idx] = updated;
          return copy;
        }
        return [...prev, updated];
      });
      
      if (asComplete) {
        alert("Envelope sent to signers!");
        setView('dashboard');
      }
    } catch (error) {
      console.error('Error saving envelope:', error);
      alert('Failed to save envelope');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isTemplate: boolean = false) => {
    console.log('handleFileUpload called', e.target.files);
    console.log('User authenticated:', !!user);
    if (!user) {
      alert('You must be logged in to upload files');
      return;
    }
    const files = e.target.files;
    if (!files) {
      console.log('No files selected');
      return;
    }

    for (const file of Array.from(files) as File[]) {
      console.log('Processing file:', file.name, file.type, file.size);
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        console.log('File is PDF, starting upload');
        try {
          // Upload to Firebase Storage
          console.log('Starting Firebase upload for:', file.name);
          const path = `pdfs/${Date.now()}_${file.name}`;
          const url = await uploadPDF(file, path);
          console.log('Upload successful, URL:', url);

          // Load PDF to get numPages
          console.log('PDF.js available:', typeof pdfjsLib);
          if (typeof pdfjsLib === 'undefined') {
            throw new Error('PDF.js is not loaded');
          }
          const typedarray = new Uint8Array(await file.arrayBuffer());
          const loadingTask = pdfjsLib.getDocument(typedarray);
          const pdf = await loadingTask.promise;
          
          const newDoc: EnvelopeDocument = {
            id: `doc_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            name: file.name,
            numPages: pdf.numPages,
            fields: [],
            url
          };

          if (isTemplate) {
            const newTemp: Template = {
              id: `temp_${Date.now()}`,
              name: file.name.replace('.pdf', ''),
              documents: [newDoc],
              signers: [{ id: 's1', name: 'Primary Signer', email: '', color: SIGNER_COLORS[0] }]
            };
            const firestoreId = await saveTemplate(newTemp);
            newTemp.id = firestoreId;
            setTemplates(prev => [...prev, newTemp]);
          } else if (activeEnvelope) {
            setActiveEnvelope(prev => prev ? ({
              ...prev,
              documents: [...prev.documents, newDoc]
            }) : null);
            logActivity('Document Uploaded', `File added: ${file.name}`);
          }
        } catch (error) {
          console.error('Error uploading file:', error);
          alert('Failed to upload file');
        }
      }
    }
    // Reset the input value to allow re-uploading the same file
    e.target.value = '';
  };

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

    setActiveEnvelope(prev => {
      if (!prev) return null;
      const docs = [...prev.documents];
      docs[activeDocIndex].fields = [...docs[activeDocIndex].fields, newField];
      return { ...prev, documents: docs };
    });

    const signer = activeEnvelope.signers.find(s => s.id === activeSignerId);
    logActivity('Field Placed', `${type} field assigned to ${signer?.name}`, signer?.name);
  };

  const removeField = (id: string) => {
    setActiveEnvelope(prev => {
      if (!prev) return null;
      const docs = [...prev.documents];
      docs[activeDocIndex].fields = docs[activeDocIndex].fields.filter(f => f.id !== id);
      return { ...prev, documents: docs };
    });
  };

  const addSigner = () => {
    if (!activeEnvelope || activeEnvelope.signers.length >= 3) return;
    const newId = `s${Date.now()}`;
    const newSigner: Signer = {
      id: newId,
      name: `Signer ${activeEnvelope.signers.length + 1}`,
      email: '',
      color: SIGNER_COLORS[activeEnvelope.signers.length]
    };
    setActiveEnvelope(prev => prev ? ({ ...prev, signers: [...prev.signers, newSigner] }) : null);
    setActiveSignerId(newId);
  };

  const updateSigner = (id: string, updates: Partial<Signer>) => {
    setActiveEnvelope(prev => prev ? ({
      ...prev,
      signers: prev.signers.map(s => s.id === id ? { ...s, ...updates } : s)
    }) : null);
  };

  const handleAutoDetect = async () => {
    if (!canvasRef.current || !activeEnvelope) return;
    setIsAnalyzing(true);
    try {
      const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.8);
      const base64 = dataUrl.split(',')[1];
      const suggestions = await analyzeSignatureLines(base64);
      
      const newFields = suggestions.map((s: any) => ({
        id: `field_${Math.random().toString(36).substr(2, 5)}`,
        type: s.type as FieldType,
        x: s.x, y: s.y, page: currentPage,
        width: 150, height: 40,
        signerId: activeSignerId
      }));
      
      setActiveEnvelope(prev => {
        if (!prev) return null;
        const docs = [...prev.documents];
        docs[activeDocIndex].fields = [...docs[activeDocIndex].fields, ...newFields];
        return { ...prev, documents: docs };
      });
      
      logActivity('AI Analysis', `Auto-detected ${newFields.length} fields on page ${currentPage}`);
    } catch (error) {
      alert("Failed to analyze PDF page.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const Navbar = () => (
    <nav className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 z-50">
      <div className="flex items-center gap-8">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('dashboard')}>
          <div className="bg-indigo-600 p-1.5 rounded-lg shadow-sm">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          </div>
          <span className="font-bold text-slate-800 text-lg tracking-tight">DocuSignify <span className="text-indigo-600">AI</span></span>
        </div>
        <div className="flex items-center gap-6">
          <button onClick={() => setView('dashboard')} className={`text-sm font-medium transition-colors ${view === 'dashboard' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}>Dashboard</button>
          <button onClick={() => setView('customers')} className={`text-sm font-medium transition-colors ${view === 'customers' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}>Customers</button>
          <button onClick={() => setView('templates')} className={`text-sm font-medium transition-colors ${view === 'templates' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}>Templates</button>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <Button size="sm" onClick={() => startNewEnvelope()}>+ New Envelope</Button>
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-600">{user?.email}</span>
          <Button size="sm" variant="ghost" onClick={() => signOut(auth)}>Logout</Button>
        </div>
      </div>
    </nav>
  );

  const Dashboard = () => (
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
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      env.status === 'completed' ? 'bg-green-100 text-green-700' :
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
                      <Button variant="ghost" size="sm" onClick={() => { setSelectedCertificateId(env.id); setView('certificate'); }}>Audit</Button>
                      <Button variant="secondary" size="sm" onClick={() => { setActiveEnvelope(env); setView('create'); }}>Edit</Button>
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

  const CustomersView = () => (
    <div className="p-10 max-w-6xl mx-auto">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Customer Folders</h2>
          <p className="text-slate-500 text-sm">Organize documents by customer and view folder contents.</p>
        </div>
        <Button onClick={async () => {
          const name = prompt('Customer Name:');
          if (name) {
            try {
              const newCustomer = { id: `cust_${Date.now()}`, name, email: '', createdAt: new Date().toISOString() };
              const firestoreId = await saveCustomer(newCustomer);
              newCustomer.id = firestoreId;
              setCustomers(prev => [...prev, newCustomer]);
            } catch (error) {
              console.error('Error adding customer:', error);
              alert('Failed to add customer');
            }
          }
        }}>+ Add Customer</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {customers.map(cust => {
          const custEnvelopes = envelopes.filter(e => e.customerId === cust.id);
          return (
            <div key={cust.id} className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelectedCustomerId(cust.id === selectedCustomerId ? null : cust.id)}>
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
                <Button size="sm" className="flex-1" onClick={(e) => { e.stopPropagation(); startNewEnvelope(cust.id); }}>New Request</Button>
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

  const TemplatesView = () => (
    <div className="p-10 max-w-6xl mx-auto">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Standard Templates</h2>
          <p className="text-slate-500 text-sm">Reusable forms for quick customer assignment.</p>
        </div>
        <label className="cursor-pointer">
          <Button>+ Upload New Template</Button>
          <input type="file" className="hidden" accept=".pdf" onChange={(e) => handleFileUpload(e, true)} />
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
                 onChange={(e) => startNewEnvelope(e.target.value, temp)}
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

  const EditorView = () => (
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
                 onChange={(e) => setActiveEnvelope(prev => prev ? ({...prev, customerId: e.target.value}) : null)}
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
                 onChange={(e) => setActiveEnvelope(prev => prev ? ({...prev, name: e.target.value}) : null)}
                 placeholder="Envelope Name..."
               />
             </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Documents ({activeEnvelope?.documents.length})</h3>
              <label className="text-[10px] text-indigo-600 font-bold cursor-pointer hover:underline">
                + ADD FILE
                <input type="file" className="hidden" accept=".pdf" multiple onChange={(e) => handleFileUpload(e)} />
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
          <Button variant="secondary" className="flex-1" onClick={() => saveEnvelope(false)}>Draft</Button>
          <Button variant="primary" className="flex-[2]" onClick={() => saveEnvelope(true)}>Send Now</Button>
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

  const CertificateView = () => {
    const env = envelopes.find(e => e.id === selectedCertificateId);
    if (!env) return <div>Not found</div>;
    return (
      <div className="max-w-4xl mx-auto p-12">
        <div className="bg-white shadow-2xl rounded-2xl p-12 border-t-8 border-indigo-600">
           <h1 className="text-3xl font-bold mb-4">Certificate of Completion</h1>
           <div className="bg-slate-50 p-6 rounded-xl mb-8 flex justify-between">
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Customer</p>
                <p className="font-bold text-slate-800">{customers.find(c => c.id === env.customerId)?.name}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400 uppercase">Envelope ID</p>
                <p className="font-mono text-xs">{env.id}</p>
              </div>
           </div>
           <div className="space-y-4">
              {env.activities.map(a => (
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
          <Button variant="secondary" onClick={() => setView('dashboard')}>Dashboard</Button>
          <Button onClick={() => window.print()}>Print Certificate</Button>
        </div>
      </div>
    );
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (draggedField && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      setActiveEnvelope(prev => {
        if (!prev) return null;
        const docs = [...prev.documents];
        docs[activeDocIndex].fields = docs[activeDocIndex].fields.map(f => 
          f.id === draggedField ? { ...f, x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) } : f
        );
        return { ...prev, documents: docs };
      });
    }
  };

  const onMouseUp = () => setDraggedField(null);

  if (!user) {
    return <AuthForm />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar />
      {view === 'dashboard' && <Dashboard />}
      {view === 'create' && <EditorView />}
      {view === 'certificate' && <CertificateView />}
      {view === 'customers' && <CustomersView />}
      {view === 'templates' && <TemplatesView />}
      
      {isAnalyzing && (
        <div className="fixed bottom-8 right-8 bg-white rounded-2xl shadow-2xl px-6 py-4 flex items-center gap-4 border border-indigo-100 z-[100] animate-pulse">
          <div className="w-6 h-6 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <div>
            <div className="text-sm font-bold text-slate-800">AI Thinking</div>
            <div className="text-xs text-slate-500">Detecting signature lines with Gemini...</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
