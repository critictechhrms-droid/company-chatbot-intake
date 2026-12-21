import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app-check.js';
import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-functions.js';
import { firebaseConfig, appCheckSiteKey } from './firebase-config.js';

const form = document.getElementById('intake');
const button = form.querySelector('.submit');
const result = document.getElementById('result');
const status = document.getElementById('recordStatus');
let submitProject;
try {
  if (Object.values(firebaseConfig).some(value => value.includes('REPLACE_WITH')) || appCheckSiteKey.includes('REPLACE_WITH')) throw new Error('Firebase and App Check are not configured yet.');
  const app = initializeApp(firebaseConfig);
  initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(appCheckSiteKey), isTokenAutoRefreshEnabled: true });
  submitProject = httpsCallable(getFunctions(app, 'us-central1'), 'submitProject', { timeout: 20000 });
} catch {
  button.disabled = true;
  status.textContent = 'Online intake is not configured yet. The owner must finish Firebase project and App Check setup.';
}

const preview = { contact: 'previewName', role: 'previewRole', company: 'previewCompany', email: 'previewEmail', website: 'previewLink' };
for (const [field, target] of Object.entries(preview)) {
  const input = form.elements.namedItem(field);
  input?.addEventListener('input', () => {
    const fallback = { contact: 'Alex Morgan', role: 'Designer & maker', company: 'COMMON GROUND STUDIO', email: 'hello@example.com', website: 'yourwebsite.com' }[field];
    document.getElementById(target).textContent = input.value.trim() || fallback;
  });
}
form.elements.namedItem('card_style').addEventListener('change', event => {
  document.body.classList.toggle('card-theme', /elegant|warm/i.test(event.target.value));
  document.body.classList.toggle('card-bold', /bold|colorful/i.test(event.target.value));
  document.getElementById('cardStatus').textContent = event.target.value ? `PREVIEW · ${event.target.value.toUpperCase()}` : 'READY TO PERSONALIZE';
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!submitProject || !form.reportValidity()) return;
  const data = Object.fromEntries(new FormData(form).entries());
  if (!form.elements.namedItem('contact_consent').checked) return;
  data.contact_consent = 'yes';
  button.disabled = true;
  button.textContent = 'Sending securely…';
  try {
    const { data: saved } = await submitProject(data);
    const receipt = { title: 'Digital visiting card design brief', created_at: saved.created_at, project_type: saved.project_type, status: saved.status, record_reference: saved.id, notice: 'Your request was saved for private project review. Do not share this reference publicly.' };
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(receipt, null, 2)], { type: 'application/json' }));
    link.download = 'digital-card-brief-reference.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    result.style.display = 'block';
    result.replaceChildren();
    const heading = document.createElement('strong'); heading.textContent = 'Your card brief was received securely.';
    const line = document.createElement('div'); line.textContent = 'The design team can review it in the private project dashboard. We also downloaded a reference receipt.';
    result.append(heading, line);
    status.textContent = 'Submitted securely. Your receipt contains no design brief details.';
  } catch {
    result.style.display = 'block'; result.replaceChildren();
    const heading = document.createElement('strong'); heading.textContent = 'We couldn’t submit your request.';
    const line = document.createElement('div'); line.textContent = 'Please try again later or use the verified contact details provided by the design team.';
    result.append(heading, line);
    status.textContent = 'Secure submission is unavailable.';
  } finally {
    button.disabled = false;
    button.innerHTML = 'Prepare my card brief <span>↗</span>';
  }
});
