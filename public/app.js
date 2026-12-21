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
} catch (error) {
  button.disabled = true;
  status.textContent = 'Online intake is not configured yet. The owner must finish Firebase project and App Check setup.';
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!submitProject || !form.reportValidity()) return;
  const data = Object.fromEntries(new FormData(form).entries());
  const consent = document.getElementById('contact_consent');
  if (!consent.checked) { consent.focus(); return; }
  data.contact_consent = 'yes';
  const previous = button.innerHTML;
  button.disabled = true;
  button.textContent = 'Sending securely…';
  try {
    const { data: saved } = await submitProject(data);
    const brief = { title: 'AI project brief', created_at: saved.created_at, project_type: saved.project_type, status: saved.status, record_reference: saved.id, notice: 'Your request was saved securely for project review. Do not share this reference publicly.' };
    const blob = new Blob([JSON.stringify(brief, null, 2)], { type: 'application/json' });
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = 'ai-project-brief-reference.json'; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    result.style.display = 'block';
    result.replaceChildren();
    const message = document.createElement('strong'); message.textContent = 'Your request was received securely.';
    const line = document.createElement('div'); line.textContent = 'The project team can review its progress in the private dashboard. We also downloaded a reference receipt.';
    result.append(message, line);
    status.textContent = 'Submitted securely. This project receipt contains no company data or API credentials.';
    result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (error) {
    result.style.display = 'block'; result.replaceChildren();
    const message = document.createElement('strong'); message.textContent = 'We couldn’t submit your request.';
    const line = document.createElement('div'); line.textContent = 'Please try again later or contact the company using its verified contact details.';
    result.append(message, line); status.textContent = error?.message || 'Secure submission is unavailable.';
  } finally { button.disabled = false; button.innerHTML = previous; }
});
