
import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './services/firebase';
import AuthForm from './components/AuthForm';
import { Navbar } from './components/Navbar';
import { CustomerForm } from './components/CustomerForm';
import { Dashboard } from './src/pages/Dashboard';
import { CustomersView } from './src/pages/CustomersView';
import { TemplatesView } from './src/pages/TemplatesView';
import { CertificateView } from './src/pages/CertificateView';
import { EditorView } from './src/pages/EditorView';
import { analyzeSignatureLines } from './services/geminiService';
import { Envelope, Customer, Template, EnvelopeDocument } from './types';
import { saveEnvelope as saveEnvelopeToFirestore, updateEnvelope, getEnvelopes, saveCustomer as saveCustomerToFirestore, updateCustomer, getCustomers, saveTemplate, getTemplates } from './services/firestoreService';
import { uploadPDF } from './services/storageService';

//PDF.js typing support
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
  const [selectedCertificateId, setSelectedCertificateId] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Customer Form State
  const [customerFormOpen, setCustomerFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | undefined>(undefined);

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
      documents: template?.documents.map(d => ({ ...d, id: `${d.id}_copy_${Date.now()}` })) || [],
      activities: [{ id: '1', timestamp: new Date().toISOString(), action: 'Created', signerName: 'System', details: template ? `Created from template: ${template.name}` : 'Envelope created' }]
    };

    setActiveEnvelope(newEnv);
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
        const firestoreId = await saveEnvelopeToFirestore(updated);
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

      setActiveEnvelope(updated);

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
    if (!user) {
      alert('You must be logged in to upload files');
      return;
    }
    const files = e.target.files;
    if (!files) return;

    for (const file of Array.from(files) as File[]) {
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        try {
          // Upload to Firebase Storage
          const path = `pdfs/${Date.now()}_${file.name}`;
          const url = await uploadPDF(file, path);

          // Load PDF to get numPages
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
          }
        } catch (error) {
          console.error('Error uploading file:', error);
          alert('Failed to upload file');
        }
      }
    }
    e.target.value = '';
  };

  const handleAutoDetect = async (canvasDataUrl: string): Promise<any[]> => {
    setIsAnalyzing(true);
    try {
      const base64 = canvasDataUrl.split(',')[1];
      const suggestions = await analyzeSignatureLines(base64);
      return suggestions;
    } catch (error) {
      throw error;
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddCustomer = async (customer: Omit<Customer, 'id'>) => {
    try {
      const newCustomer = { ...customer, id: `cust_${Date.now()}` };
      const firestoreId = await saveCustomerToFirestore(newCustomer as Customer);
      newCustomer.id = firestoreId;
      setCustomers(prev => [...prev, newCustomer as Customer]);
      setCustomerFormOpen(false);
      setEditingCustomer(undefined);
    } catch (error) {
      console.error('Error adding customer:', error);
      alert('Failed to add customer');
    }
  };

  const handleSaveCustomer = async (customer: Omit<Customer, 'id'> | Customer) => {
    try {
      if ('id' in customer) {
        // Update existing
        await updateCustomer(customer.id, customer);
        setCustomers(prev => prev.map(c => c.id === customer.id ? customer : c));
      } else {
        // Add new
        await handleAddCustomer(customer);
      }
      setCustomerFormOpen(false);
      setEditingCustomer(undefined);
    } catch (error) {
      console.error('Error saving customer:', error);
      alert('Failed to save customer');
    }
  };

  const handleEditCustomer = (customer: Customer) => {
    setEditingCustomer(customer);
    setCustomerFormOpen(true);
  };

  if (!user) {
    return <AuthForm />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar
        user={user}
        view={view}
        onViewChange={setView}
        onNewEnvelope={() => startNewEnvelope()}
      />

      {view === 'dashboard' && (
        <Dashboard
          envelopes={envelopes}
          customers={customers}
          onViewCertificate={(id) => { setSelectedCertificateId(id); setView('certificate'); }}
          onEditEnvelope={(env) => { setActiveEnvelope(env); setView('create'); }}
        />
      )}

      {view === 'customers' && (
        <CustomersView
          customers={customers}
          envelopes={envelopes}
          onAddCustomer={() => { setEditingCustomer(undefined); setCustomerFormOpen(true); }}
          onNewEnvelope={(custId) => startNewEnvelope(custId)}
          onEditCustomer={handleEditCustomer}
        />
      )}

      {view === 'templates' && (
        <TemplatesView
          templates={templates}
          customers={customers}
          onUploadTemplate={(e) => handleFileUpload(e, true)}
          onAssignTemplate={(custId, template) => startNewEnvelope(custId, template)}
        />
      )}

      {view === 'create' && activeEnvelope && (
        <EditorView
          activeEnvelope={activeEnvelope}
          customers={customers}
          onUpdateEnvelope={setActiveEnvelope}
          onSave={saveEnvelope}
          onFileUpload={(e) => handleFileUpload(e, false)}
          onAutoDetect={handleAutoDetect}
          isAnalyzing={isAnalyzing}
        />
      )}

      {view === 'certificate' && selectedCertificateId && (
        <CertificateView
          envelope={envelopes.find(e => e.id === selectedCertificateId)!}
          customer={customers.find(c => c.id === envelopes.find(e => e.id === selectedCertificateId)?.customerId)}
          onBack={() => setView('dashboard')}
        />
      )}

      {customerFormOpen && (
        <CustomerForm
          customer={editingCustomer}
          onSave={handleSaveCustomer}
          onCancel={() => { setCustomerFormOpen(false); setEditingCustomer(undefined); }}
        />
      )}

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
