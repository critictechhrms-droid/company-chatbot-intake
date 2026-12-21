# Company Chatbot Intake

An open-source project intake portal for company chatbots designed around an organization, tailored industry solutions, and API integrations. It also includes a separate digital visiting card design brief with a live style preview.

## Public preview

The public interface is deployed to GitHub Pages. GitHub Pages is static hosting: it can display the site but cannot securely receive or store form submissions. The form is disabled until you configure the Firebase backend. Never collect real company data through an unconfigured form.

GitHub Pages must use **GitHub Actions** as its publishing source (`Settings → Pages → Source`). The workflow `.github/workflows/pages.yml` publishes the `public/` directory. If Pages is set to publish the repository root, GitHub renders this README instead of the site. Deployment runs automatically from `main`; after it succeeds, the site is available at:

`https://critictechhrms-droid.github.io/company-chatbot-intake/`

The card design brief is available at `https://critictechhrms-droid.github.io/company-chatbot-intake/card.html`.

## Secure form backend

The Firebase package is included in this repository. It uses Firebase Cloud Functions, App Check, server-side validation, Firestore deny-by-default rules, and an authenticated owner dashboard. The card design brief uses the same protected inquiry collection and records its own `Digital visiting card` project type. Follow [firebase/README.md](firebase/README.md) to configure Firebase before collecting submissions. This setup requires a Firebase project, public web app configuration, reCAPTCHA Enterprise site key, verified owner account, published privacy details and retention policy. Cloud Functions deployment requires the Blaze billing plan; review costs and approve billing in Firebase before deploying.

No service account keys, owner credentials, or customer submissions belong in this public repository.
