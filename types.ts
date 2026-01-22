
export type FieldType = 'signature' | 'initial' | 'date' | 'name';
export type EnvelopeStatus = 'draft' | 'pending' | 'completed' | 'declined';

export interface Signer {
  id: string;
  name: string;
  email: string;
  color: string;
}

export interface SignatureField {
  id: string;
  type: FieldType;
  x: number;
  y: number;
  page: number;
  width: number;
  height: number;
  signerId: string;
}

export interface EnvelopeDocument {
  id: string;
  name: string;
  numPages: number;
  fields: SignatureField[];
  url: string; // PDF URL from Firebase Storage
}

export interface ActivityEntry {
  id: string;
  timestamp: string;
  action: string;
  signerName: string;
  details: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  dob?: string; // Date of birth
  driverLicense?: {
    number: string;
    state: string;
    expiration: string;
  };
  createdAt: string;
  // For additional signers under a customer
  additionalSigners?: Signer[];
}

export interface Template {
  id: string;
  name: string;
  documents: EnvelopeDocument[];
  signers: Signer[]; // Default signers for the template
}

export interface Envelope {
  id: string;
  name: string;
  status: EnvelopeStatus;
  createdAt: string;
  updatedAt: string;
  customerId: string; // Linked to a customer
  signers: Signer[];
  documents: EnvelopeDocument[];
  activities: ActivityEntry[];
}
