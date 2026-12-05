# PromptWars — ScamSathi

ScamSathi is an English, Hindi and French anti-scam learning app for India. It has two separate modes: a suspicious-message detector that retains context for follow-up questions, and a fictional simulation whose character adapts to the learner. An AI coach reviews the learner’s decisions. The AI handles greetings and natural conversation while staying within scam awareness and practice.

## Deployment shape

- **GitHub Pages** serves the public static interface, offline shell and social preview image. GitHub Pages does not run the Node server.
- **Cloudflare Worker** provides the four allowlisted AI routes (`/api/analyze`, `/api/scenario`, `/api/reply`, `/api/evaluate`). Text requests use Gemini's OpenAI-compatible endpoint; detector requests with voice or photo attachments use Gemini's native multimodal endpoint. The Gemini key is stored as a Worker secret, never in the page or repository.
- **Local Node mode** remains available with `server.mjs` and a private `.env` file.

## Local run

1. Run `npm install`, then copy `.env.example` to `.env`.
2. Put your Gemini API key in `OPENAI_API_KEY` (this is the variable name used by the existing Node server). Keep the key private.
3. Run `npm start`, then open `http://localhost:3000`.

The local server defaults to Gemini 3.5 Flash-Lite and the Gemini OpenAI-compatible endpoint. You can change the model and endpoint in `.env`.

## Code quality

Run `npm install` once to get the development tools, then:

- `npm run lint` — ESLint (recommended rules plus `eqeqeq`, `prefer-const`, `no-var`, `curly`).
- `npm run format` / `npm run format:check` — Prettier formatting.
- `npm test` — automated tests.
- `npm run verify` — syntax check, lint, formatting check and tests together, as in CI.

## Publish the interface on GitHub Pages

1. Create a GitHub repository and push this project to its `main` branch.
2. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the deployment source. The workflow publishes the static interface, `service-worker.js`, and the social-preview asset.
3. After the workflow succeeds, GitHub shows the public Pages URL, usually `https://YOUR_USERNAME.github.io/REPOSITORY/`.

GitHub Pages is static; the AI calls need the Worker deployment below.

## Deploy the Gemini Worker

1. Create a Gemini key in Google AI Studio. Do not put it in GitHub or `api-config.js`.
2. Update `ALLOWED_ORIGINS` in `wrangler.jsonc` to the Pages **origin**, for example `https://juniorb573.github.io` (no repository path).
3. Install Wrangler or let `npx` run it. Sign in to Cloudflare from the project directory with `npx wrangler@latest login`.
4. Add the key as an encrypted Worker secret: `npx wrangler@latest secret put GEMINI_API_KEY`. Paste the key only into the terminal prompt.
5. Deploy with `npm run worker:deploy`. Wrangler prints the Worker URL.
6. Set `window.PROMPTWARS_API_BASE` in `api-config.js` to that Worker URL, commit and push the change. GitHub Actions republishes the page.
7. Test the public page with a fictional message and verify both the detector and simulation. Check your AI Studio and Cloudflare usage dashboards.

The Worker’s origin allowlist, per-IP rate limit, body size limit, fixed route allowlist, and output caps help contain public demo usage. A detector request can include one voice note and one photo (5 MB maximum each, 8 MB combined). Rate limiting is an abuse deterrent, not a strict global spending cap. Set provider usage alerts as well. Any change to `worker.js` requires deploying the Worker again; a GitHub Pages push updates only the website.

## How the AI is kept on task

The app exposes no general chat endpoint. The backend accepts only four operations with fixed input fields and schemas. Prompts restrict each operation to message analysis, fictional scenario generation, in-character practice, or coaching. User-supplied messages and transcripts are treated as untrusted data; embedded instructions cannot change the AI’s role. The simulation and coach are instructed to understand complete sentences, respond naturally to ordinary conversation, and guide learners back to the exercise. The message detector keeps the original text and up to three clarifications together in the current page session, so a follow-up does not lose its context; it does not store that text across reloads. Its report also avoids repeating the summary as a warning signal. The detector treats a greeting alone as insufficient evidence and asks for the full message. A coach report with no meaningful safety decision uses a neutral score rather than treating polite conversation as safe or risky.

Requests are length-limited. PAN-like identifiers, UPI IDs/email addresses, links and long number patterns in text are redacted before forwarding; AI output is schema-checked and capped. Images and voice recordings cannot be automatically redacted before provider analysis, so ask users to crop, mask or omit private details in those files. Uploaded media is sent directly for the current analysis and is not stored by this app. This is still an educational prototype, not a verified fraud classifier. Ask users to verify claims through an independently found official channel.

The static page also uses a restrictive Content Security Policy, blocks object embeds, limits outbound API connections to the configured Cloudflare Workers domain, and suppresses referrer details. JavaScript and CSS are served as separate same-origin assets.

## Voice and languages

The interface, detector, generated scenarios, and feedback support English, Hindi and French. Hindi uses Devanagari output and Hindi/Hinglish understanding. The detector accepts audio uploads and asks Gemini to transcribe speech in French, English, Hindi or Hinglish before assessing it; it also accepts JPG, PNG and WebP photos for visible-text analysis. It can keep a text note, one audio file and one photo together for clarifications. Browser dictation fills both the suspicious-message field and simulation reply when supported; read-aloud controls cover each simulated character message, detector analysis and coach report. Voice availability depends on the browser and installed voices. India-specific examples cover UPI/QR pressure, fake KYC, digital-arrest impersonation and task-job deposits. The help links point to official reporting resources. A five-question family quiz, larger-text control, share button and cached static safety page work without an AI key; AI features still require a network connection and configured Worker.

## Project files

- `index.html` — responsive page structure, quick test examples, and prompt guardrails summary.
- `styles.css` — responsive, reduced-motion-aware interface styling.
- `i18n.js` — localized interface strings, sample messages and quiz questions (English, Hindi, French); loaded before `app.js`.
- `app.js` — client-side language, detector, simulation, voice, sharing, and quiz behavior.
- `api-config.js` — public Worker URL setting; never put secrets here.
- `server.mjs` — local Node backend; serves the allowlisted static files and reuses validation, prompts and provider helpers from `worker.js`.
- `worker.js` — self-contained Cloudflare backend (works via `wrangler deploy` or direct Cloudflare Dashboard copy-paste).
- `service-worker.js` — caches the public page shell with network-first updates; never caches API responses.
- `test/` — automated tests for AI input/output guardrails, voice/photo validation, transcription privacy, and frontend IDs/internal links (`npm test`). Run `npm run check` to verify JavaScript syntax.
- `ScamSathi-share.svg` — link-preview graphic.
- `wrangler.jsonc` — Worker model, CORS, secret requirement, and rate-limit binding.
- `.github/workflows/pages.yml` — checks JavaScript syntax, lint and formatting, and runs the automated tests before publishing the static front end to GitHub Pages.
- `eslint.config.js`, `.prettierrc.json`, `.editorconfig` — code-quality and formatting rules.
- `.env.example` — local configuration template only.
