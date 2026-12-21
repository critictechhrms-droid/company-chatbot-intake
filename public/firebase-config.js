// Firebase Web App configuration is public browser configuration, not a service-account key.
// Replace every PLACEHOLDER from Firebase Console > Project settings > Your apps.
export const firebaseConfig = {
  apiKey: 'REPLACE_WITH_FIREBASE_WEB_API_KEY',
  authDomain: 'REPLACE_WITH_PROJECT_ID.firebaseapp.com',
  projectId: 'REPLACE_WITH_PROJECT_ID',
  appId: 'REPLACE_WITH_FIREBASE_WEB_APP_ID'
};
// Register this site in Firebase App Check with reCAPTCHA Enterprise before deployment.
export const appCheckSiteKey = 'REPLACE_WITH_RECAPTCHA_ENTERPRISE_SITE_KEY';
