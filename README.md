# VocalFlow Windows Port (React + Node.js)

This repository now includes a Windows-compatible rebuild of the original macOS-only Swift app.

The new implementation runs on Windows with Node.js and a browser.

## Project Objective

- Recreate the core dictation workflow from the original app
- Port Deepgram + Groq business logic out of macOS-only Swift UI
- Add dashboard balances for Deepgram and Grok
- Keep code modular with a clean full-stack structure

## What Was Ported From Swift

Business and API behavior extracted from the Swift codebase:

- Hold-to-record dictation flow
- Deepgram model fetch + transcription
- Groq post-processing options:
  - Spelling correction
  - Grammar correction
  - Code-mix transliteration
  - Target-language conversion
- Transcript insertion intent (implemented as in-app cursor insertion in dashboard textarea)

Ignored intentionally:

- macOS UI/AppKit/SwiftUI specifics
- macOS-only global hotkey and system-wide paste injection implementation details

## Added Features

- Required endpoint: `GET /api/deepgram-balance`
- Grok balance endpoint with fallback behavior:
  - Live xAI Management API lookup when credentials are present
  - Mock placeholder response when credentials/endpoint are unavailable
- Dashboard cards for both balances

## Tech Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Config: `.env` via `config/env.js`

## Project Structure

```text
/client                React frontend
/server                Express runtime + server tests
/config                Shared environment config loader
/routes                API route modules
/controllers           API logic handlers
/services              External API service integrations
/Sources/VocalFlow     Original Swift source (reference only)
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env`:

```bash
copy .env.example .env
```

3. Add keys in `.env`:

```env
DEEPGRAM_API_KEY=your_deepgram_key_here
GROQ_API_KEY=your_groq_key_here
XAI_MANAGEMENT_API_KEY=
XAI_TEAM_ID=
DEEPGRAM_PROJECT_ID=
PORT=8080
CLIENT_ORIGIN=http://localhost:5173
```

4. Run frontend and backend together:

```bash
npm run dev
```

5. Open:

- [http://localhost:5173](http://localhost:5173)

## API Endpoints

- `GET /api/health`
- `GET /api/deepgram/models`
- `POST /api/deepgram/transcribe`
- `GET /api/deepgram/balance`
- `GET /api/deepgram-balance` (required explicit route)
- `GET /api/groq/models`
- `POST /api/groq/process`
- `GET /api/groq/balance`
- `GET /api/grok-balance`

## UI Features

- Deepgram balance card
- Grok balance card
- Hold-to-record button and Space key hold-to-record
- Deepgram model/language selection
- Groq model selection
- Correction/transformation toggles
- Raw transcript + final transcript output
- In-app text injection target area

## Testing

Run backend tests:

```bash
npm run test
```

Current tests validate formatter/parsing helpers used by API integrations.

## Submission Checklist

- Clean source layout in `client/`, `server/`, `config/`, `routes/`, `controllers/`
- `node_modules` excluded by `.gitignore`
- README includes setup, env vars, endpoints, features
- Add dashboard screenshots before final GitHub submission

