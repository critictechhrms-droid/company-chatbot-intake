import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app-check.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-functions.js';
import { firebaseConfig, appCheckSiteKey } from './firebase-config.js';

const login = document.getElementById('adminLogin'), form = document.getElementById('loginForm');
const errorBox = document.getElementById('loginError'), dashboard = document.getElementById('dashboard');
let auth, listProjects, updateStatus, deleteProject, addSampleProject;
function errorMessage(error) { return error?.code === 'functions/permission-denied' ? 'This verified account is not on the private project-owner allowlist.' : 'Sign-in or dashboard access failed. Check your account, email verification, and Firebase setup.'; }
function esc(value) { return String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function dateLabel(value) { const d=new Date(value); return Number.isNaN(d.valueOf())?'—':d.toLocaleString(); }
function field(label,value) { return value?`<div class="item"><span>${esc(label)}</span><p>${esc(value)}</p></div>`:''; }
async function render() {
  try {
    const {data}=await listProjects();
    document.getElementById('total').textContent=data.records.length;
    document.getElementById('new').textContent=data.records.filter(x=>x.status==='New').length;
    document.getElementById('progress').textContent=data.records.filter(x=>x.status==='In progress').length;
    document.getElementById('updated').textContent='Updated '+new Date().toLocaleTimeString();
    const host=document.getElementById('records');
    host.innerHTML=data.records.map(r=>`<article class="record"><div class="record-top"><div><div class="record-name">${esc(r.company||r.api_provider||r.project_type||'Project inquiry')}${r.sample?' <span class="sample">Fictional sample</span>':''}</div><div class="record-sub">${esc(r.project_type)} · ${esc(r.industry||r.integration_context||'API request')} · ${esc(r.contact)} · ${esc(r.email)}</div></div><div class="record-right"><time class="record-time">${esc(dateLabel(r.created_at))}</time><label class="sr-only" for="st-${esc(r.id)}">Project progress</label><select class="status" id="st-${esc(r.id)}" data-id="${esc(r.id)}">${data.statuses.map(s=>`<option${r.status===s?' selected':''}>${esc(s)}</option>`).join('')}</select></div></div><div class="record-body">${field('Use case',r.use_case||r.api_requirements)}${field('Brand and chatbot design',r.brand_design)}${field('Organization context',r.organization_context)}${field('Industry workflow',r.industry_workflow)}${field('Data access',r.data_access)}${field('Data sources',r.data_sources||r.data_description)}${field('Preferred hosting',r.storage_preference)}${field('Data retention',r.data_retention)}${field('Connected systems',r.systems)}${field('Other requirements',r.needs)}</div><div class="record-actions"><button type="button" data-record="${esc(r.id)}">Show full stored record</button><button class="delete-button" type="button" data-delete="${esc(r.id)}">Delete project data</button><span class="record-time">Updated ${esc(dateLabel(r.updated_at))}</span></div><div class="json-wrap" id="j-${esc(r.id)}"><pre>${esc(JSON.stringify(r,null,2))}</pre></div></article>`).join('')||'<div class="panel state">No project briefs have been submitted yet.</div>';
    host.querySelectorAll('[data-id]').forEach(select=>select.addEventListener('change',async()=>{select.disabled=true;try{await updateStatus({id:select.dataset.id,status:select.value});await render()}catch(e){select.disabled=false;errorBox.textContent=errorMessage(e)}}));
    host.querySelectorAll('[data-record]').forEach(button=>button.addEventListener('click',()=>{const box=document.getElementById('j-'+button.dataset.record);box.classList.toggle('visible');button.textContent=box.classList.contains('visible')?'Hide full stored record':'Show full stored record'}));
    host.querySelectorAll('[data-delete]').forEach(button=>button.addEventListener('click',async()=>{if(!confirm('Permanently delete this project brief from Firestore?'))return;button.disabled=true;try{await deleteProject({id:button.dataset.delete});await render()}catch(e){button.disabled=false;errorBox.textContent=errorMessage(e)}}));
  } catch(e) { errorBox.textContent=errorMessage(e); }
}
try {
  if(Object.values(firebaseConfig).some(v=>v.includes('REPLACE_WITH'))||appCheckSiteKey.includes('REPLACE_WITH'))throw Error('Firebase and App Check are not configured yet.');
  const app=initializeApp(firebaseConfig);
  initializeAppCheck(app,{provider:new ReCaptchaEnterpriseProvider(appCheckSiteKey),isTokenAutoRefreshEnabled:true});
  auth=getAuth(app);const functions=getFunctions(app,'us-central1');
  listProjects=httpsCallable(functions,'listProjects');updateStatus=httpsCallable(functions,'updateProjectStatus');deleteProject=httpsCallable(functions,'deleteProject');addSampleProject=httpsCallable(functions,'addSampleProject');
  onAuthStateChanged(auth,user=>{login.hidden=!!user;dashboard.hidden=!user;if(user)render()});
} catch(e) { login.hidden=false;errorBox.textContent='Owner setup is incomplete. Firebase Web App config and App Check must be configured before dashboard sign-in.'; }
form.addEventListener('submit',async event=>{event.preventDefault();errorBox.textContent='';const data=new FormData(form);const email=String(data.get('email')||''),password=String(data.get('password')||'');try{await signInWithEmailAndPassword(auth,email,password);form.reset()}catch(e){errorBox.textContent=errorMessage(e)}});
document.getElementById('resetPassword').addEventListener('click',async()=>{errorBox.textContent='';const email=form.elements.email.value;if(!email){errorBox.textContent='Enter your verified owner email first.';return}try{await sendPasswordResetEmail(auth,email);errorBox.textContent='If this owner account exists, a reset email is on its way.'}catch(e){errorBox.textContent=errorMessage(e)}});
document.getElementById('refresh').addEventListener('click',render);
document.getElementById('addSample').addEventListener('click',async event=>{event.currentTarget.disabled=true;try{await addSampleProject({});await render()}catch(e){errorBox.textContent=errorMessage(e)}finally{event.currentTarget.disabled=false}});
document.getElementById('signOut').addEventListener('click',()=>signOut(auth));
