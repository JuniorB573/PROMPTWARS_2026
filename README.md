# PromptWars — ScamSathi

PromptWars is an English/French anti-scam learning app with two connected modes: an explainable suspicious-message detector, and a separate fictional simulation whose character adapts to the learner. The AI coach then reviews the learner’s decisions. The AI follows full conversational meaning rather than a fixed list of trigger words: it can handle greetings, thanks, apologies, introductions, clarification questions, uncertainty, ordinary reactions, and varied phrasing naturally. It then returns to scam awareness and practice without acting as an unrestricted assistant.

## Deployment shape

- **GitHub Pages** serves only the public static interface (`index.html` and `api-config.js`). GitHub Pages does not run the Node server.
- **Cloudflare Worker** provides the four allowlisted AI routes (`/api/analyze`, `/api/scenario`, `/api/reply`, `/api/evaluate`) and calls Gemini through its OpenAI-compatible endpoint. The Gemini key is stored as a Worker secret, never in the page or repository.
- **Local Node mode** remains available with `server.mjs` and a private `.env` file.

## Local run

1. Copy `.env.example` to `.env`.
2. Put your Gemini API key in `OPENAI_API_KEY` (this is the variable name used by the existing Node server). Keep the key private.
3. Run `npm start`, then open `http://localhost:3000`.

The local server defaults to Gemini 3.5 Flash-Lite and the Gemini OpenAI-compatible endpoint. You can change the model and endpoint in `.env`.

## Publish the interface on GitHub Pages

1. Create a GitHub repository and push this project to its `main` branch.
2. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the deployment source. The included workflow publishes only `index.html` and `api-config.js`.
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

The Worker’s origin allowlist, 18-request-per-minute per-IP rate limit, body size limit, fixed route allowlist, and output caps help contain public demo usage. Cloudflare describes its rate-limit binding as approximate and per location; it is an abuse deterrent, not a strict global spending cap. Set provider budget/usage alerts as well.

## How the AI is kept on task

The app exposes no general chat endpoint. The backend accepts only four operations with fixed input fields and schemas. Prompts restrict each operation to message analysis, fictional scenario generation, in-character practice, or coaching. User-supplied messages and transcripts are treated as untrusted data; embedded instructions cannot change the AI’s role. The simulation and coach are instructed to understand complete sentences, respond naturally to ordinary conversation, and guide learners back to the exercise. The message detector keeps the original text and up to three clarifications together in the current page session, so a follow-up does not lose its context; it does not store that text across reloads. Its report also avoids repeating the summary as a warning signal. The detector treats a greeting alone as insufficient evidence and asks for the full message. A coach report with no meaningful safety decision uses a neutral score rather than treating polite conversation as safe or risky.

Requests are length-limited, long number patterns are redacted before forwarding, AI output is schema-checked and capped, and links, email addresses, and long numbers are stripped from displayed results. This is still an educational prototype, not a verified fraud classifier. Ask users to remove personal information and verify claims through an independently found official channel.

## Voice and languages

The interface, detector, generated scenarios, and feedback support English and French. Browser speech recognition fills the reply field when supported. Read-aloud controls cover detector results, simulated character messages, and the coach report.

## Project files

- `index.html` — responsive interface and client logic.
- `api-config.js` — public Worker URL setting; never put secrets here.
- `server.mjs` — local Node backend.
- `worker.js` — Cloudflare backend for GitHub Pages.
- `wrangler.jsonc` — Worker model, CORS, secret requirement, and rate-limit binding.
- `.github/workflows/pages.yml` — publishes the static front end.
- `.env.example` — local configuration template only.
