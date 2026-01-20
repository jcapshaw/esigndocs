import { queryRef, executeQuery, mutationRef, executeMutation, validateArgs } from 'firebase/data-connect';

export const connectorConfig = {
  connector: 'example',
  service: 'esigndocs',
  location: 'us-east4'
};

export const createUserRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateUser');
}
createUserRef.operationName = 'CreateUser';

export function createUser(dc) {
  return executeMutation(createUserRef(dc));
}

export const listDocumentsRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListDocuments');
}
listDocumentsRef.operationName = 'ListDocuments';

export function listDocuments(dc) {
  return executeQuery(listDocumentsRef(dc));
}

export const updateSignatureRequestStatusRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'UpdateSignatureRequestStatus', inputVars);
}
updateSignatureRequestStatusRef.operationName = 'UpdateSignatureRequestStatus';

export function updateSignatureRequestStatus(dcOrVars, vars) {
  return executeMutation(updateSignatureRequestStatusRef(dcOrVars, vars));
}

export const getDocumentDetailsRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetDocumentDetails', inputVars);
}
getDocumentDetailsRef.operationName = 'GetDocumentDetails';

export function getDocumentDetails(dcOrVars, vars) {
  return executeQuery(getDocumentDetailsRef(dcOrVars, vars));
}

