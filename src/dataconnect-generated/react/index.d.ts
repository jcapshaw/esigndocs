import { CreateUserData, ListDocumentsData, UpdateSignatureRequestStatusData, UpdateSignatureRequestStatusVariables, GetDocumentDetailsData, GetDocumentDetailsVariables } from '../';
import { UseDataConnectQueryResult, useDataConnectQueryOptions, UseDataConnectMutationResult, useDataConnectMutationOptions} from '@tanstack-query-firebase/react/data-connect';
import { UseQueryResult, UseMutationResult} from '@tanstack/react-query';
import { DataConnect } from 'firebase/data-connect';
import { FirebaseError } from 'firebase/app';


export function useCreateUser(options?: useDataConnectMutationOptions<CreateUserData, FirebaseError, void>): UseDataConnectMutationResult<CreateUserData, undefined>;
export function useCreateUser(dc: DataConnect, options?: useDataConnectMutationOptions<CreateUserData, FirebaseError, void>): UseDataConnectMutationResult<CreateUserData, undefined>;

export function useListDocuments(options?: useDataConnectQueryOptions<ListDocumentsData>): UseDataConnectQueryResult<ListDocumentsData, undefined>;
export function useListDocuments(dc: DataConnect, options?: useDataConnectQueryOptions<ListDocumentsData>): UseDataConnectQueryResult<ListDocumentsData, undefined>;

export function useUpdateSignatureRequestStatus(options?: useDataConnectMutationOptions<UpdateSignatureRequestStatusData, FirebaseError, UpdateSignatureRequestStatusVariables>): UseDataConnectMutationResult<UpdateSignatureRequestStatusData, UpdateSignatureRequestStatusVariables>;
export function useUpdateSignatureRequestStatus(dc: DataConnect, options?: useDataConnectMutationOptions<UpdateSignatureRequestStatusData, FirebaseError, UpdateSignatureRequestStatusVariables>): UseDataConnectMutationResult<UpdateSignatureRequestStatusData, UpdateSignatureRequestStatusVariables>;

export function useGetDocumentDetails(vars: GetDocumentDetailsVariables, options?: useDataConnectQueryOptions<GetDocumentDetailsData>): UseDataConnectQueryResult<GetDocumentDetailsData, GetDocumentDetailsVariables>;
export function useGetDocumentDetails(dc: DataConnect, vars: GetDocumentDetailsVariables, options?: useDataConnectQueryOptions<GetDocumentDetailsData>): UseDataConnectQueryResult<GetDocumentDetailsData, GetDocumentDetailsVariables>;
