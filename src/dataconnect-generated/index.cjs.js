const { queryRef, executeQuery, mutationRef, executeMutation, validateArgs } = require('firebase/data-connect');

const connectorConfig = {
  connector: 'example',
  service: 'esigndocs',
  location: 'us-east4'
};
exports.connectorConfig = connectorConfig;

const createUserRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateUser');
}
createUserRef.operationName = 'CreateUser';
exports.createUserRef = createUserRef;

exports.createUser = function createUser(dc) {
  return executeMutation(createUserRef(dc));
};

const listDocumentsRef = (dc) => {
  const { dc: dcInstance} = validateArgs(connectorConfig, dc, undefined);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListDocuments');
}
listDocumentsRef.operationName = 'ListDocuments';
exports.listDocumentsRef = listDocumentsRef;

exports.listDocuments = function listDocuments(dc) {
  return executeQuery(listDocumentsRef(dc));
};

const updateSignatureRequestStatusRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'UpdateSignatureRequestStatus', inputVars);
}
updateSignatureRequestStatusRef.operationName = 'UpdateSignatureRequestStatus';
exports.updateSignatureRequestStatusRef = updateSignatureRequestStatusRef;

exports.updateSignatureRequestStatus = function updateSignatureRequestStatus(dcOrVars, vars) {
  return executeMutation(updateSignatureRequestStatusRef(dcOrVars, vars));
};

const getDocumentDetailsRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetDocumentDetails', inputVars);
}
getDocumentDetailsRef.operationName = 'GetDocumentDetails';
exports.getDocumentDetailsRef = getDocumentDetailsRef;

exports.getDocumentDetails = function getDocumentDetails(dcOrVars, vars) {
  return executeQuery(getDocumentDetailsRef(dcOrVars, vars));
};
