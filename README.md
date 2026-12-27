<div align="center">

<img src="./frontend/public/favicon.svg" width="64" height="64" alt="Sync Engine editor icon" />

# Sync Engine

**A real-time plain-text editor with live cursors, automatic saving, and replayable document history.**

[Open the live editor](https://sync-engine-sigma.vercel.app) · [Features](#features) · [Architecture](#architecture) · [Run locally](#run-locally) · [Testing](#testing)

![Last commit](https://img.shields.io/github/last-commit/Mayankkvv/sync-engine?style=flat-square&color=2563eb)
![GitHub stars](https://img.shields.io/github/stars/Mayankkvv/sync-engine?style=flat-square&color=059669)

</div>

[![Animated illustration of two collaborators editing a launch checklist in Sync Engine](./.github/editor-preview.svg)](https://sync-engine-sigma.vercel.app)

## Try it with a teammate

1. [Create an account](https://sync-engine-sigma.vercel.app) and choose **Meeting Notes** to start with an agenda and action items.
2. Open **Share** and enter the email of another registered user. After refreshing their workspace, they’ll see the document marked **Shared**.
3. Edit the same paragraph from both browsers. Watch the named cursors move and the save indicator change from **Saving...** to **Saved**.
4. Open **History**, select a timestamp, and compare the snapshot with your current text. **Restore this version** applies the snapshot for everyone in the document.

## Features

| | What you can do |
| --- | --- |
| **Workspace** | Start with a blank document, Meeting Notes, or an API Spec. Switch between owned and shared documents, rename titles inline, and confirm deletion. |
| **Editor** | Use a full-height CodeMirror workspace with line numbers, active-line highlighting, and independent scrolling. On mobile, open the document drawer from the menu. |
| **Find and replace** | Navigate matches, select all, replace one or all, and filter by case, whole words, or regular expressions. |
| **Collaboration** | See who is online, follow color-coded cursors, and see who is typing. Edits travel over a WebSocket connection. |
| **Sync** | Track connection and save status. Keep typing through a temporary disconnect while the editor reconnects and replays queued edits. |
| **Version history** | Browse timestamps and change counts, preview earlier text, and restore a snapshot. Restores that change the text add a new entry to the history. |
| **Accounts** | Register, sign in, show or hide passwords, choose **Keep me signed in**, request a one-hour password reset link, and log out from the account menu. |

> [!IMPORTANT]
> Disconnected edits stay in memory in the open editor. Keep the document open until it reconnects and shows **Saved**. Switching documents, reloading, or closing the tab can discard pending edits.

### Document permissions

| Action | Owner | Collaborator |
| --- | :---: | :---: |
| Read, edit, and rename | ✓ | ✓ |
| View the access list | ✓ | ✓ |
| Preview and restore versions | ✓ | ✓ |
| Invite or remove collaborators | ✓ | — |
| Delete the document | ✓ | — |

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| <kbd>Ctrl</kbd> + <kbd>F</kbd> / <kbd>⌘</kbd> + <kbd>F</kbd> | Open Find and Replace in the active document |
| <kbd>Enter</kbd> | Save an inline rename |
| <kbd>Esc</kbd> | Cancel a rename or dismiss the active panel, menu, or drawer |

## Tech stack

<p align="center">
  <img src="https://skillicons.dev/icons?i=react,vite,tailwind,js,nodejs,express,mongodb,jest,vercel&amp;perline=9" alt="React, Vite, Tailwind CSS, JavaScript, Node.js, Express, MongoDB, Jest, and Vercel" />
</p>

| Layer | Technologies |
| --- | --- |
| Interface | React 19, Vite 8, Tailwind CSS 4, CodeMirror 6 |
| API and live sessions | Node.js, Express 5, ws, JSON Web Tokens, bcryptjs, express-rate-limit |
| Sync and storage | Custom character-based CRDT, per-document write queues, Mongoose, MongoDB Atlas |
| Password recovery | Brevo transactional email over HTTPS or Nodemailer with Gmail SMTP |
| Quality | Jest, Supertest, ESLint |
| Hosting | Vercel for the web client and Render for the Node.js server |

## Architecture

The browser uses REST for accounts, document management, sharing, and history. An open document also joins a WebSocket room for edits and presence. Express and the WebSocket server share one Node.js process.

```mermaid
flowchart TD
    UI["React + CodeMirror · Vercel"]
    subgraph server["Node.js · Render"]
        API["Express REST API"]
        WS["WebSocket rooms"]
        Q["Per-document write queue"]
        CRDT["Character CRDT"]
        Replay["History replay"]
    end
    DB[("MongoDB Atlas")]
    Mail["Brevo HTTPS or Gmail SMTP"]

    UI <-->|"HTTPS"| API
    UI <-->|"Edits, cursors and presence"| WS
    API -->|"Accounts, access and documents"| DB
    API -->|"Password reset"| Mail
    API -->|"Preview or restore"| Replay
    DB -->|"Operation log"| Replay
    Replay -->|"Restore changes"| Q
    WS -->|"Edit batches"| Q
    Q --> CRDT
    CRDT -->|"Document and operation log"| DB
    CRDT -->|"Broadcast and acknowledge"| WS

    classDef client fill:#1d4ed8,stroke:#60a5fa,color:#fff
    classDef engine fill:#1e293b,stroke:#94a3b8,color:#fff
    classDef storage fill:#065f46,stroke:#34d399,color:#fff
    class UI client
    class API,WS,Q,CRDT,Replay engine
    class DB,Mail storage
```

### How one edit travels

1. **Capture.** [The editor](./frontend/src/components/DocumentEditor.jsx) compares the new text with the current replica and translates the difference into character inserts and deletes.
2. **Merge.** Each character has a unique ID and an `afterId` anchor. The [CRDT](./backend/crdt/crdt.js) orders concurrent inserts at the same anchor by ID. A deletion hides a character while preserving its ID for later edits and restores.
3. **Persist.** The [WebSocket server](./backend/websocket/socketServer.js) queues writes per document, saves the updated document, and appends the operation batch. It broadcasts the batch to peers and acknowledges the sender.
4. **Replay.** [History reconstruction](./backend/services/reconstructDocument.js) replays batches up to a selected timestamp. Restoring a version changes character visibility and broadcasts those changes to connected editors.

Room membership and write queues live in memory on the server. Running multiple backend instances would require coordination across processes.

## Run locally

Use Git, npm, Node.js 22.12+ or a newer compatible LTS release, and a MongoDB database. Run the commands below from the repository root unless shown otherwise.

```sh
git clone https://github.com/Mayankkvv/sync-engine.git
cd sync-engine
```

### 1. Configure the environment

Copy the two example files. Skip this step if you already have local settings.

```sh
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit [the backend settings](./backend/.env.example) in your local `backend/.env`. For a local MongoDB installation, use these values and replace the JWT placeholder with a random secret.

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/sync_engine
JWT_SECRET=replace_with_a_long_random_secret
PORT=5000
FRONTEND_URL=http://localhost:5173
```

The [frontend defaults](./frontend/.env.example) point to the local server. Keep credentials in the backend environment only.

```dotenv
VITE_API_URL=http://localhost:5000/api/documents
VITE_WS_URL=ws://localhost:5000
```

### 2. Start both services

**Terminal 1 · Backend**

```sh
cd backend
npm ci
npm run dev
```

**Terminal 2 · Frontend**

```sh
cd frontend
npm ci
npm run dev
```

Open [localhost:5173](http://localhost:5173). The [backend health endpoint](http://localhost:5000/) returns a JSON message. If Vite uses another port, update `FRONTEND_URL` to match and restart the backend.

<details>
<summary><strong>Password reset email and deployment settings</strong></summary>

Email configuration is optional for editing. Clear unused placeholder credentials in the example file.

| Setting | Purpose |
| --- | --- |
| `BREVO_API_KEY` and `EMAIL_FROM` | Set both for Brevo HTTPS delivery. Use a transactional email API key and a verified sender address. |
| `EMAIL_USER` and `EMAIL_APP_PASSWORD` | Gmail SMTP fallback when the Brevo key is empty. Use a Gmail app password on a host that permits SMTP. |
| `FRONTEND_URL` | Browser origin used for CORS and reset links. Use the deployed HTTPS origin without a trailing slash in production. |
| `VITE_API_URL` and `VITE_WS_URL` | Set the deployed HTTPS URL ending in `/api/documents` and the corresponding `wss://` origin before building the frontend. |

**Vercel** uses the `frontend` directory, `npm run build`, and the `dist` output. **Render** uses the `backend` directory, `npm ci`, and `npm start`. Configure the MongoDB connection and JWT secret in the backend service environment.

On [Render Free](https://render.com/docs/free), use Brevo over HTTPS because outbound SMTP ports are blocked. The backend runs a [Brevo sandbox check](https://developers.brevo.com/docs/using-sandbox-mode) on Render startup. This validates a request without delivering mail. If the logs show `BREVO_IP_BLOCKED`, compare the [Render outbound addresses](https://render.com/docs/outbound-ip-addresses) with [Brevo's authorized IP settings](https://app.brevo.com/security/authorised_ips).

</details>

## Testing

Run the CRDT, template, and password reset tests without a database or email account.

```sh
cd backend
npm test -- --runInBand crdt/crdt.test.js routes/templates.test.js routes/authRoutes.test.js
```

Run frontend checks from a separate terminal at the repository root.

```sh
cd frontend
npm run lint
npm run build
```

<details>
<summary><strong>REST and two-client WebSocket integration tests</strong></summary>

> **Warning** — Both integration suites call `dropDatabase()` during teardown. Set `MONGO_TEST_URI` to a dedicated, disposable database with a distinct database name. Never use a development or production database.

Set `JWT_SECRET` and `MONGO_TEST_URI` in `backend/.env`, then run the suites serially from `backend`.

```sh
npm test -- --runInBand
```

The [WebSocket test helper](./backend/websocket/socketServer.test.js) currently calls `pcate(data)` instead of its `predicate` parameter. This prevents the message assertions from completing.

</details>

## Explore the code

| Area | Entry points |
| --- | --- |
| Workspace and navigation | [Workspace](./frontend/src/components/Workspace.jsx) · [Sidebar](./frontend/src/components/Sidebar.jsx) · [Templates](./frontend/src/components/Welcome.jsx) |
| Editing and presence | [Editor](./frontend/src/components/DocumentEditor.jsx) · [Cursor decorations](./frontend/src/utils/cursorExtension.js) · [Client CRDT](./frontend/src/utils/crdt.js) |
| Access and recovery | [Auth routes](./backend/routes/authRoutes.js) · [Sharing](./frontend/src/components/SharePanel.jsx) · [Email delivery](./backend/utils/sendEmail.js) |
| Documents and history | [Document routes](./backend/routes/documentRoutes.js) · [History panel](./frontend/src/components/HistoryPanel.jsx) · [Operation log](./backend/models/OperationLog.js) |

[Back to top](#sync-engine)

