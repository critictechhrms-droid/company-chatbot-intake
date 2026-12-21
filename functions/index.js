'use strict';
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { setGlobalOptions } = require('firebase-functions/v2');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineString } = require('firebase-functions/params');
initializeApp();
setGlobalOptions({ region: 'us-central1', maxInstances: 3 });
const db = getFirestore();
const adminEmail = defineString('ADMIN_EMAIL', { description: 'Verified Firebase Auth email allowed to use the private project dashboard.' });
const PROJECTS = 'projectInquiries';
const STATUSES = ['New', 'In progress', 'Waiting on company', 'Complete'];
const limits = { company:120, industry:120, contact:120, email:254, use_case:1800, organization_context:1000, brand_design:1200, industry_workflow:1200, audience:500, api_provider:500, api_requirements:1500, integration_context:500, systems:600, data_description:1200, data_access:100, data_sources:1200, storage_preference:100, data_retention:100, team_size:50, open_source:100, timeline:100, needs:1200, contact_consent:5, role:120, phone:50, website:300, card_intro:500, linkedin:300, social:300, card_style:100, brand_colors:220, design_notes:1000, card_features:100, card_format:100 };
const fields = {
  'Company chatbot': ['company','industry','contact','email','use_case','organization_context','brand_design','team_size','systems','data_description','data_access','data_sources','storage_preference','data_retention','open_source','timeline','needs','contact_consent'],
  'Industry solution': ['company','industry','contact','email','use_case','organization_context','industry_workflow','audience','systems','data_description','data_access','data_sources','storage_preference','data_retention','open_source','timeline','needs'],
  'API integration': ['contact','email','api_provider','api_requirements','integration_context','systems','storage_preference','data_retention','timeline','needs','contact_consent'],
  'Digital visiting card': ['contact','role','company','email','phone','website','card_intro','linkedin','social','card_style','brand_colors','design_notes','card_features','card_format','audience','needs','timeline','contact_consent']
};
function requireAdmin(request) {
  const email = request.auth?.token?.email;
  if (!request.auth || request.auth.token.email_verified !== true || !email || email.toLowerCase() !== adminEmail.value().toLowerCase()) throw new HttpsError('permission-denied', 'A verified project-owner account is required.');
}
exports.submitProject = onCall({ enforceAppCheck: true }, async request => {
  if (!request.app) throw new HttpsError('failed-precondition', 'App verification is required.');
  const data = request.data;
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.website_url) throw new HttpsError('invalid-argument', 'Invalid project brief.');
  const type = data.project_type, allowed = fields[type];
  if (!allowed) throw new HttpsError('invalid-argument', 'Choose one project type.');
  const input = {};
  for (const key of allowed) {
    if (data[key] === undefined) continue;
    if (typeof data[key] !== 'string' || data[key].length > limits[key]) throw new HttpsError('invalid-argument', `Please check the ${key.replaceAll('_',' ')} field.`);
    input[key] = data[key].trim();
  }
  if (!input.contact || !input.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) throw new HttpsError('invalid-argument', 'Provide a name and valid work email.');
  if (input.contact_consent !== 'yes') throw new HttpsError('failed-precondition', 'Consent to the project-data notice is required.');
  if (type === 'API integration') {
    if (!input.api_requirements) throw new HttpsError('invalid-argument', 'Describe what you need from the API.');
  } else if (type === 'Digital visiting card') {
    if (!input.role) throw new HttpsError('invalid-argument', 'Provide the role or title for your card.');
  } else if (!input.company || !input.industry || !input.use_case) throw new HttpsError('invalid-argument', 'Provide the organization, industry, and chatbot use case.');
  const now = new Date().toISOString();
  const record = { ...input, project_type: type, status: 'New', created_at: now, updated_at: now };
  const ref = await db.collection(PROJECTS).add({ ...record, created_at: FieldValue.serverTimestamp(), updated_at: FieldValue.serverTimestamp() });
  return { id: ref.id, project_type: type, status: 'New', created_at: now };
});
exports.listProjects = onCall({ enforceAppCheck: true }, async request => {
  requireAdmin(request);
  const snapshot = await db.collection(PROJECTS).orderBy('created_at','desc').limit(100).get();
  return { records: snapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), created_at: doc.data().created_at?.toDate?.().toISOString() || null, updated_at: doc.data().updated_at?.toDate?.().toISOString() || null })), statuses: STATUSES };
});
exports.addSampleProject = onCall({ enforceAppCheck: true }, async request => {
  requireAdmin(request);
  const existing = await db.collection(PROJECTS).where('sample', '==', true).limit(1).get();
  if (!existing.empty) return { id: existing.docs[0].id, exists: true };
  const now = new Date().toISOString();
  const record = {
    sample: true, project_type: 'Company chatbot', company: 'Maple & Co. (fictional example)',
    industry: 'Independent retail', contact: 'Fictional sample contact', email: 'sample@example.invalid',
    organization_context: 'A small retail team that wants consistent, friendly product support.',
    brand_design: 'Warm forest-green and cream palette. Helpful, plain-spoken tone.',
    use_case: 'Answer common product and store-policy questions using approved company information.',
    data_access: 'Approved files shared securely', data_sources: 'Approved FAQ and product guides',
    storage_preference: 'Discuss options with me', data_retention: 'Discuss options with me',
    notice: 'Fictional sample, not a real company or inquiry.', status: 'In progress', created_at: now, updated_at: now
  };
  const ref = await db.collection(PROJECTS).add({ ...record, created_at: FieldValue.serverTimestamp(), updated_at: FieldValue.serverTimestamp() });
  return { id: ref.id, exists: false };
});
exports.updateProjectStatus = onCall({ enforceAppCheck: true }, async request => {
  requireAdmin(request);
  const { id, status } = request.data || {};
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{10,80}$/.test(id) || !STATUSES.includes(status)) throw new HttpsError('invalid-argument', 'Project ID or progress status is invalid.');
  await db.collection(PROJECTS).doc(id).update({ status, updated_at: FieldValue.serverTimestamp() });
  return { ok: true };
});
exports.deleteProject = onCall({ enforceAppCheck: true }, async request => {
  requireAdmin(request);
  const id = request.data?.id;
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{10,80}$/.test(id)) throw new HttpsError('invalid-argument', 'Project ID is invalid.');
  await db.collection(PROJECTS).doc(id).delete();
  return { ok: true };
});
