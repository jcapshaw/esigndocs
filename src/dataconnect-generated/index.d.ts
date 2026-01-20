import { ConnectorConfig, DataConnect, QueryRef, QueryPromise, MutationRef, MutationPromise } from 'firebase/data-connect';

export const connectorConfig: ConnectorConfig;

export type TimestampString = string;
export type UUIDString = string;
export type Int64String = string;
export type DateString = string;




export interface AuditEntry_Key {
  id: UUIDString;
  __typename?: 'AuditEntry_Key';
}

export interface Certificate_Key {
  id: UUIDString;
  __typename?: 'Certificate_Key';
}

export interface CreateUserData {
  user_insert: User_Key;
}

export interface Document_Key {
  id: UUIDString;
  __typename?: 'Document_Key';
}

export interface GetDocumentDetailsData {
  document?: {
    id: UUIDString;
    title: string;
    description?: string | null;
    documentUrl: string;
    uploader?: {
      id: UUIDString;
      displayName: string;
      email: string;
    } & User_Key;
  } & Document_Key;
}

export interface GetDocumentDetailsVariables {
  id: UUIDString;
}

export interface ListDocumentsData {
  documents: ({
    id: UUIDString;
    title: string;
    description?: string | null;
  } & Document_Key)[];
}

export interface SignatureRequest_Key {
  id: UUIDString;
  __typename?: 'SignatureRequest_Key';
}

export interface UpdateSignatureRequestStatusData {
  signatureRequest_update?: SignatureRequest_Key | null;
}

export interface UpdateSignatureRequestStatusVariables {
  id: UUIDString;
  status: string;
}

export interface User_Key {
  id: UUIDString;
  __typename?: 'User_Key';
}

interface CreateUserRef {
  /* Allow users to create refs without passing in DataConnect */
  (): MutationRef<CreateUserData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): MutationRef<CreateUserData, undefined>;
  operationName: string;
}
export const createUserRef: CreateUserRef;

export function createUser(): MutationPromise<CreateUserData, undefined>;
export function createUser(dc: DataConnect): MutationPromise<CreateUserData, undefined>;

interface ListDocumentsRef {
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListDocumentsData, undefined>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect): QueryRef<ListDocumentsData, undefined>;
  operationName: string;
}
export const listDocumentsRef: ListDocumentsRef;

export function listDocuments(): QueryPromise<ListDocumentsData, undefined>;
export function listDocuments(dc: DataConnect): QueryPromise<ListDocumentsData, undefined>;

interface UpdateSignatureRequestStatusRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateSignatureRequestStatusVariables): MutationRef<UpdateSignatureRequestStatusData, UpdateSignatureRequestStatusVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: UpdateSignatureRequestStatusVariables): MutationRef<UpdateSignatureRequestStatusData, UpdateSignatureRequestStatusVariables>;
  operationName: string;
}
export const updateSignatureRequestStatusRef: UpdateSignatureRequestStatusRef;

export function updateSignatureRequestStatus(vars: UpdateSignatureRequestStatusVariables): MutationPromise<UpdateSignatureRequestStatusData, UpdateSignatureRequestStatusVariables>;
export function updateSignatureRequestStatus(dc: DataConnect, vars: UpdateSignatureRequestStatusVariables): MutationPromise<UpdateSignatureRequestStatusData, UpdateSignatureRequestStatusVariables>;

interface GetDocumentDetailsRef {
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetDocumentDetailsVariables): QueryRef<GetDocumentDetailsData, GetDocumentDetailsVariables>;
  /* Allow users to pass in custom DataConnect instances */
  (dc: DataConnect, vars: GetDocumentDetailsVariables): QueryRef<GetDocumentDetailsData, GetDocumentDetailsVariables>;
  operationName: string;
}
export const getDocumentDetailsRef: GetDocumentDetailsRef;

export function getDocumentDetails(vars: GetDocumentDetailsVariables): QueryPromise<GetDocumentDetailsData, GetDocumentDetailsVariables>;
export function getDocumentDetails(dc: DataConnect, vars: GetDocumentDetailsVariables): QueryPromise<GetDocumentDetailsData, GetDocumentDetailsVariables>;

