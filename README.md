# PromptWars — ScamSathi

ScamSathi is an English, Hindi and French anti-scam learning app for India. It has two separate modes: a suspicious-message detector that retains context for follow-up questions, and a fictional simulation whose character adapts to the learner. An AI coach reviews the learner’s decisions. The AI handles greetings and natural conversation while staying within scam awareness and practice.

## Deployment shape

- **GitHub Pages** serves the public static interface, offline shell and social preview image. GitHub Pages does not run the Node server.
- **Cloudflare Worker** provides the four allowlisted AI routes (`/api/analyze`, `/api/scenario`, `/api/reply`, `/api/evaluate`) and calls Gemini through its OpenAI-compatible endpoint. The Gemini key is stored as a Worker secret, never in the page or repository.
- **Local Node mode** remains available with `server.mjs` and a private `.env` file.

## Local run

1. Copy `.env.example` to `.env`.
2. Put your Gemini API key in `OPENAI_API_KEY` (this is the variable name used by the existing Node server). Keep the key private.
3. Run `npm start`, then open `http://localhost:3000`.

The local server defaults to Gemini 3.5 Flash-Lite and the Gemini OpenAI-compatible endpoint. You can change the model and endpoint in `.env`.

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

The Worker’s origin allowlist, per-IP rate limit, body size limit, fixed route allowlist, and output caps help contain public demo usage. Rate limiting is an abuse deterrent, not a strict global spending cap. Set provider usage alerts as well. Any change to `worker.js` requires deploying the Worker again; a GitHub Pages push updates only the website.

## How the AI is kept on task

The app exposes no general chat endpoint. The backend accepts only four operations with fixed input fields and schemas. Prompts restrict each operation to message analysis, fictional scenario generation, in-character practice, or coaching. User-supplied messages and transcripts are treated as untrusted data; embedded instructions cannot change the AI’s role. The simulation and coach are instructed to understand complete sentences, respond naturally to ordinary conversation, and guide learners back to the exercise. The message detector keeps the original text and up to three clarifications together in the current page session, so a follow-up does not lose its context; it does not store that text across reloads. Its report also avoids repeating the summary as a warning signal. The detector treats a greeting alone as insufficient evidence and asks for the full message. A coach report with no meaningful safety decision uses a neutral score rather than treating polite conversation as safe or risky.

Requests are length-limited. PAN-like identifiers, UPI IDs/email addresses, links and long number patterns are redacted before forwarding; AI output is schema-checked and capped. This is still an educational prototype, not a verified fraud classifier. Ask users to remove personal information and verify claims through an independently found official channel.

## Voice and languages

The interface, detector, generated scenarios, and feedback support English, Hindi and French. Hindi uses Devanagari output and Hindi/Hinglish understanding. Browser speech recognition fills both the suspicious-message field and simulation reply when supported; read-aloud controls cover each simulated character message, detector analysis and the coach report. Voice availability depends on the browser and installed voices. India-specific examples cover UPI/QR pressure, fake KYC, digital-arrest impersonation and task-job deposits. The help links point to official reporting resources. A five-question family quiz, larger-text control, share button and cached static safety page work without an AI key; AI features still require a network connection and configured Worker.

## Project files

- `index.html` — responsive interface, quick test examples, prompt guardrails summary, and client logic.
- `api-config.js` — public Worker URL setting; never put secrets here.
- `server.mjs` — local Node backend (reuses validation and prompts from `worker.js`).
- `worker.js` — self-contained Cloudflare backend (works via `wrangler deploy` or direct Cloudflare Dashboard copy-paste).
- `service-worker.js` — caches the public page shell with network-first updates; never caches API responses.
- `test/guardrails.test.mjs` — unit tests for redaction, turn validation, and prompt formatting (`npm test`).
- `ScamSathi-share.svg` — link-preview graphic.
- `wrangler.jsonc` — Worker model, CORS, secret requirement, and rate-limit binding.
- `.github/workflows/pages.yml` — publishes the static front end.
- `.env.example` — local configuration template only.
