import { collection, addDoc, getDocs, updateDoc, doc, query, where, orderBy } from 'firebase/firestore';
import { db } from './firebase';
import { Envelope, Customer, Template } from '../types';

export const saveEnvelope = async (envelope: Envelope) => {
  try {
    const docRef = await addDoc(collection(db, 'envelopes'), envelope);
    return docRef.id;
  } catch (error) {
    console.error('Error saving envelope:', error);
    throw error;
  }
};

export const updateEnvelope = async (id: string, envelope: Partial<Envelope>) => {
  try {
    const docRef = doc(db, 'envelopes', id);
    await updateDoc(docRef, envelope);
  } catch (error) {
    console.error('Error updating envelope:', error);
    throw error;
  }
};

export const getEnvelopes = async () => {
  try {
    const q = query(collection(db, 'envelopes'), orderBy('updatedAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Envelope));
  } catch (error) {
    console.error('Error getting envelopes:', error);
    throw error;
  }
};

export const saveCustomer = async (customer: Customer) => {
  try {
    const docRef = await addDoc(collection(db, 'customers'), customer);
    return docRef.id;
  } catch (error) {
    console.error('Error saving customer:', error);
    throw error;
  }
};

export const updateCustomer = async (id: string, customer: Partial<Customer>) => {
  try {
    const docRef = doc(db, 'customers', id);
    await updateDoc(docRef, customer);
  } catch (error) {
    console.error('Error updating customer:', error);
    throw error;
  }
};

export const getCustomers = async () => {
  try {
    const q = query(collection(db, 'customers'), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Customer));
  } catch (error) {
    console.error('Error getting customers:', error);
    throw error;
  }
};

export const saveTemplate = async (template: Template) => {
  try {
    const docRef = await addDoc(collection(db, 'templates'), template);
    return docRef.id;
  } catch (error) {
    console.error('Error saving template:', error);
    throw error;
  }
};

export const getTemplates = async () => {
  try {
    const q = query(collection(db, 'templates'), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Template));
  } catch (error) {
    console.error('Error getting templates:', error);
    throw error;
  }
};