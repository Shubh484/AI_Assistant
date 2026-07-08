# NexusAI — Full Project Walkthrough

## 1. What Is This Project?

**NexusAI** is a **full-stack, AI-powered customer support platform** — think of it as a self-hosted Intercom clone with a RAG (Retrieval-Augmented Generation) chatbot built in. It allows organizations to:

1. **Upload company knowledge** (PDFs) that get chunked, embedded, and stored as vectors.
2. **Deploy an AI chatbot** that answers customer questions by retrieving relevant chunks from those documents and generating answers via Google Gemini.
3. **Manage human escalation** — when the bot can't help, the conversation auto-escalates to a human agent and a support ticket is created.
4. **Track everything** — tickets, teams, analytics dashboard, real-time updates via WebSockets.

---

## 2. High-Level Architecture

```mermaid
graph TB
    subgraph "Docker Compose Stack"
        subgraph "Frontend (Next.js 16 — Port 3000)"
            A["React App<br/>App Router + Redux + Tailwind"]
        end

        subgraph "Backend (Express.js — Port 5000)"
            B["REST API<br/>7 Feature Modules"]
            C["Socket.IO Server<br/>Real-time Events"]
        end

        subgraph "AI Service (Local NPM Package)"
            D["RAG Pipeline<br/>Chunking → Embedding → Search → LLM"]
        end

        subgraph "MongoDB 7 (Port 27017)"
            E["Users, Orgs, Teams,<br/>Conversations, Tickets,<br/>Documents, DocumentChunks"]
        end

        subgraph "External APIs"
            F["Google Gemini API<br/>gemini-embedding-2 + gemini-2.5-flash"]
            G["Resend (Email)"]
        end
    end

    A -->|"HTTP + WebSocket"| B
    A -->|"Socket.IO Client"| C
    B -->|"Mongoose ODM"| E
    B -->|"Import (local pkg)"| D
    D -->|"embedText / generateResponse"| F
    B -->|"Ticket emails"| G
```

| Layer | Technology | Role |
|-------|-----------|------|
| Frontend | Next.js 16, React 19, Redux Toolkit, Tailwind v4, Socket.IO Client | SPA with server-side routing shell |
| Backend | Express.js 4, Mongoose 8, Socket.IO 4, Zod, JWT | REST API + real-time event bus |
| AI Service | `ai-assistant-ai` (local package) | RAG pipeline: chunking, embeddings, vector search, LLM |
| Database | MongoDB 7 (Docker) | Document store + vector store (with fallback cosine similarity) |
| External | Google Gemini API, Resend | Embeddings + LLM generation, transactional email |
| Infra | Docker Compose | 3-container orchestration (mongo, backend, frontend) |

---

## 3. Project Structure

```
AI-Assistant/
├── ai/                          ← RAG pipeline (standalone npm package)
│   └── src/
│       ├── index.ts             ← RAGService class + re-exports
│       ├── chunking/index.ts    ← Recursive text chunker
│       ├── embeddings/gemini.ts ← Gemini embedding provider (with retry)
│       ├── llm/provider.ts      ← LLMProvider interface
│       └── llm/gemini.ts        ← Gemini LLM provider
│
├── backend/                     ← Express API server
│   └── src/
│       ├── server.ts            ← App entrypoint
│       ├── config/              ← DB, env (Zod-validated), Socket.IO init
│       ├── middleware/          ← JWT auth, RBAC, error handler, Zod validate
│       ├── features/           ← 7 domain modules (see §5)
│       │   ├── auth/
│       │   ├── organizations/
│       │   ├── teams/
│       │   ├── documents/
│       │   ├── chat/
│       │   ├── tickets/
│       │   └── analytics/
│       └── utils/email.ts       ← Resend email integration
│
├── frontend/                    ← Next.js App Router SPA
│   └── src/
│       ├── app/
│       │   ├── (auth)/login/    ← Login page
│       │   ├── (auth)/register/ ← Register page
│       │   └── dashboard/       ← Protected dashboard (layout + 5 sub-pages)
│       ├── components/          ← Sidebar, ChatWidget, ProtectedRoute, ReduxProvider
│       ├── store/               ← Redux Toolkit (authSlice)
│       ├── lib/                 ← Axios client (with auto-refresh), Socket.IO client
│       └── types/               ← Shared TypeScript interfaces
│
├── test-scripts/                ← E2E test script + sample PDF
├── docs/                        ← AGENTS.md
└── docker-compose.yml           ← 3-service stack definition
```

---

## 4. The AI Service (`ai/`) — The RAG Pipeline

This is the intellectual core of the project. It's structured as a **local npm package** (`ai-assistant-ai`) that the backend imports via `"file:../ai"`.

### 4.1 Text Chunking — [chunking/index.ts](file:///home/shubh-singh/AI-Assistant/ai/src/chunking/index.ts)

A recursive text splitter that:
1. Approximates tokens as `characters / 4` (default: 500 tokens ≈ 2000 chars).
2. Splits by **paragraphs** first (`\n\n`), then by **sentences** (`[.!?]`).
3. Maintains **overlap** between chunks (default: 50 tokens ≈ 200 chars) to preserve context across boundaries.

```
"Full document text" → ["chunk₁ (2000 chars)", "chunk₂ (overlap + new)", ...]
```

### 4.2 Embeddings — [embeddings/gemini.ts](file:///home/shubh-singh/AI-Assistant/ai/src/embeddings/gemini.ts)

- Uses **Gemini `gemini-embedding-2`** model.
- `embedText(text)` → single embedding vector.
- `embedBatch(texts)` → batch embedding with:
  - Batch limit of 100 texts per API call.
  - **Retry logic** (up to 5 retries with 3s backoff) specifically for 429 rate-limit errors.
  - 500ms delay between successful batches to stay under RPM limits.

### 4.3 LLM Provider — [llm/gemini.ts](file:///home/shubh-singh/AI-Assistant/ai/src/llm/gemini.ts)

- Uses **Gemini `gemini-2.5-flash`** for text generation.
- Accepts a `systemInstruction` (pulled from the org's settings).
- Simply wraps `model.generateContent(prompt)`.

### 4.4 RAGService — [index.ts](file:///home/shubh-singh/AI-Assistant/ai/src/index.ts)

The `RAGService` class orchestrates the full RAG pipeline:

```
Question → [1. Embed question] → [2. Vector search (top-5)] → [3. Build prompt with context] → [4. LLM generates answer]
```

The prompt template is:
```
Context information is below.
---------------------
[Source 1]: <chunk text>
[Source 2]: <chunk text>
...
---------------------
Given the context information and no prior knowledge, answer the user's question.
If the answer is not in the context, just say that you don't know.

Question: <user's question>
Answer:
```

> [!IMPORTANT]
> The RAGService is **dependency-injected** — it takes an `embeddingProvider`, `llmProvider`, and `vectorStore` as constructor args. This means the backend provides its own MongoDB-backed vector store adapter.

---

## 5. The Backend (`backend/`) — Express API

### 5.1 Server Bootstrap — [server.ts](file:///home/shubh-singh/AI-Assistant/backend/src/server.ts)

Startup sequence:
1. Create Express app + HTTP server
2. Initialize Socket.IO (`initSocket()`)
3. Apply global middleware (CORS, JSON parsing, cookie parser)
4. Mount 7 route groups under `/api/*`
5. Apply global error handler (must be last)
6. Connect to MongoDB, then start listening on port 5000

### 5.2 Configuration Layer

| File | Purpose |
|------|---------|
| [env.ts](file:///home/shubh-singh/AI-Assistant/backend/src/config/env.ts) | Zod-validated env vars (`MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, etc.). Exits process on invalid config. |
| [database.ts](file:///home/shubh-singh/AI-Assistant/backend/src/config/database.ts) | Mongoose connection with error/disconnect listeners |
| [socket.ts](file:///home/shubh-singh/AI-Assistant/backend/src/config/socket.ts) | Socket.IO server with rooms: `org_{id}` and `conv_{id}` |

### 5.3 Middleware

| Middleware | File | Purpose |
|-----------|------|---------|
| `authenticate` | [auth.ts](file:///home/shubh-singh/AI-Assistant/backend/src/middleware/auth.ts) | Verifies JWT from `Authorization: Bearer <token>`, attaches `req.user` |
| `authorize(...roles)` | Same file | Role-based access control (owner, admin, agent, customer) |
| `validate(schema)` | [validate.ts](file:///home/shubh-singh/AI-Assistant/backend/src/middleware/validate.ts) | Zod schema validation for request body |
| `errorHandler` | [errorHandler.ts](file:///home/shubh-singh/AI-Assistant/backend/src/middleware/errorHandler.ts) | Catches ZodError, Mongoose errors, and custom `ApiError` |

### 5.4 Feature Modules (7 Domains)

Each feature follows a consistent structure:
```
feature/
├── feature.model.ts       ← Mongoose schema + interface
├── feature.schema.ts      ← Zod validation schemas
├── feature.service.ts     ← Business logic (pure functions)
├── feature.controller.ts  ← Express handlers (thin, delegates to service)
└── feature.routes.ts      ← Express Router with middleware
```

---

#### 5.4.1 Auth — [auth/](file:///home/shubh-singh/AI-Assistant/backend/src/features/auth)

**Data Model** (`User`):
| Field | Type | Notes |
|-------|------|-------|
| `email` | String | Unique, indexed, lowercase |
| `password` | String | bcrypt hashed (12 rounds), `select: false` |
| `name` | String | Max 100 chars |
| `role` | Enum | `owner` · `admin` · `agent` · `customer` |
| `organizationId` | ObjectId → Organization | |
| `teamIds` | ObjectId[] → Team | |
| `isActive` | Boolean | Soft-delete/deactivation |
| `lastLoginAt` | Date | Updated on each login |

**Endpoints**:
| Method | Route | Auth | Description |
|--------|-------|------|-------------|
| POST | `/api/auth/register` | ❌ | Creates user + optional org (sets role=`owner`) |
| POST | `/api/auth/login` | ❌ | Returns access + refresh tokens |
| POST | `/api/auth/refresh` | ❌ | Token rotation |
| GET | `/api/auth/me` | ✅ | Returns current user profile |

**Token Strategy**: Dual JWT system — short-lived access token (15m) + long-lived refresh token (7d). The frontend's Axios interceptor auto-refreshes on 401.

---

#### 5.4.2 Organizations — [organizations/](file:///home/shubh-singh/AI-Assistant/backend/src/features/organizations)

**Data Model** (`Organization`):
| Field | Type | Notes |
|-------|------|-------|
| `name` | String | |
| `slug` | String | URL-safe, unique, auto-generated from name |
| `settings.aiSystemPrompt` | String | Default: "You are a helpful customer support assistant..." |
| `settings.maxDocuments` | Number | Default: 50 |
| `settings.chatGreeting` | String | Default: "Hi! How can I help you today?" |
| `plan` | Enum | `free` · `pro` · `enterprise` |

Created automatically during user registration when `organizationName` is provided.

---

#### 5.4.3 Teams — [teams/](file:///home/shubh-singh/AI-Assistant/backend/src/features/teams)

**Data Model** (`Team`):
- `name`, `description`, `organizationId`, `memberIds[]`, `leadId`, `isActive`

**Key Logic**: When adding/removing members, the service maintains **bidirectional references** — both `team.memberIds` and `user.teamIds` are kept in sync. Deletion is soft (sets `isActive = false`) and removes the team from all members' `teamIds`.

---

#### 5.4.4 Documents (Knowledge Base) — [documents/](file:///home/shubh-singh/AI-Assistant/backend/src/features/documents)

This is where the **RAG ingestion pipeline** lives.

**Data Models**:

`Document` — metadata about uploaded files:
| Field | Notes |
|-------|-------|
| `status` | `processing` → `ready` or `error` |
| `chunkCount` | Number of chunks created |
| `pageCount` | PDF page count |

`DocumentChunk` — individual text chunks with embeddings:
| Field | Notes |
|-------|-------|
| `text` | The chunk content |
| `embedding` | `number[]` — the vector (from Gemini) |
| `chunkIndex` | Position in the original document |
| `organizationId` | For tenant-scoped vector search |

**Ingestion Flow** — [document.service.ts](file:///home/shubh-singh/AI-Assistant/backend/src/features/documents/document.service.ts):

```mermaid
sequenceDiagram
    participant User
    participant API
    participant Worker as Async Worker
    participant Gemini as Gemini API
    participant DB as MongoDB

    User->>API: POST /documents/upload (PDF)
    API->>DB: Create Document (status=processing)
    API-->>User: 202 Accepted (doc ID)
    API->>Worker: processPDF() (async, fire-and-forget)
    Worker->>Worker: pdf-parse → extract text
    Worker->>Worker: chunkText() → split into ~500-token chunks
    Worker->>Gemini: embedBatch(chunks) [with retry + backoff]
    Gemini-->>Worker: embedding vectors
    Worker->>DB: DocumentChunk.insertMany(chunks + embeddings)
    Worker->>DB: Document.status = 'ready'
```

**Vector Search Adapter** (in [document.service.ts](file:///home/shubh-singh/AI-Assistant/backend/src/features/documents/document.service.ts#L14-L66)):

The vector store adapter is defined inline and has a **dual strategy**:
1. **Primary**: MongoDB Atlas `$vectorSearch` aggregation pipeline (requires an Atlas Vector Search index named `vector_index`).
2. **Fallback**: If Atlas isn't available (local Docker MongoDB), it falls back to **in-memory cosine similarity** — loads all chunks for the org, computes dot-product similarity, sorts, and returns top-K.

---

#### 5.4.5 Chat (Live Conversations) — [chat/](file:///home/shubh-singh/AI-Assistant/backend/src/features/chat)

This is the **real-time chat engine** that ties the RAG pipeline to end users.

**Data Models**:

`Conversation`:
| Field | Notes |
|-------|-------|
| `status` | `bot` (AI handling) → `human` (escalated) → `closed` |
| `customerId` | Guest fingerprint or email |
| `agentId` | Assigned human agent (if escalated) |

`Message`:
| Field | Notes |
|-------|-------|
| `senderType` | `customer` · `bot` · `agent` |
| `sources` | Retrieved chunk references (for bot messages) |

**Chat Flow** — [chat.service.ts](file:///home/shubh-singh/AI-Assistant/backend/src/features/chat/chat.service.ts):

```mermaid
sequenceDiagram
    participant Customer
    participant API
    participant RAG
    participant Socket as Socket.IO
    participant DB

    Customer->>API: POST /chat/init (orgId, customerId)
    API->>DB: Find or create Conversation (status=bot)
    API-->>Customer: Conversation object

    Customer->>API: POST /chat/:id/messages (content)
    API->>DB: Save customer message
    API->>Socket: emit('new_message') to conv room
    API-->>Customer: 200 OK (ACK)

    Note over API,RAG: Fire-and-forget (async)
    API->>RAG: askQuestion(orgId, userMessage)
    RAG->>RAG: Embed → Vector Search → LLM
    RAG-->>API: {answer, sources}
    API->>DB: Save bot message
    API->>Socket: emit('new_message') to conv room

    alt Bot fails
        API->>DB: Conversation.status = 'human'
        API->>Socket: emit('conversation_escalated')
    end
```

> [!TIP]
> The bot reply is **fire-and-forget** (`processBotReply().catch(console.error)`). The customer gets an immediate ACK for their message. The bot response arrives asynchronously via WebSocket. This is a great UX pattern.

**Escalation**: When a customer clicks "Talk to a human" or the bot fails, the conversation status changes to `human`, and a **Ticket is auto-created** with `priority: 'high'` and `source: 'chat'`.

---

#### 5.4.6 Tickets — [tickets/](file:///home/shubh-singh/AI-Assistant/backend/src/features/tickets)

**Data Model** (`Ticket`):
| Field | Notes |
|-------|-------|
| `status` | `open` → `in_progress` → `resolved` → `closed` |
| `priority` | `low` · `medium` · `high` · `urgent` |
| `source` | `chat` · `email` · `web` |
| `assignedTo` | ObjectId → User (agent) |
| `conversationId` | Links back to chat if created from escalation |

**Email Notifications** (via [Resend](file:///home/shubh-singh/AI-Assistant/backend/src/utils/email.ts)):
- `sendTicketCreatedEmail()` — sent to customer when a ticket is opened.
- `sendTicketResolvedEmail()` — sent to customer when a ticket is resolved.
- Both gracefully degrade to console logging if `RESEND_API_KEY` isn't set.

---

#### 5.4.7 Analytics — [analytics/](file:///home/shubh-singh/AI-Assistant/backend/src/features/analytics)

Returns org-scoped KPIs:
| Metric | Calculation |
|--------|-------------|
| `totalConversations` | Count of all conversations |
| `totalDocuments` | Count of uploaded documents |
| `openTickets` | Tickets with status `open` or `in_progress` |
| `aiResolutionRate` | `(total - human_escalated) / total × 100` |

---

## 6. The Frontend (`frontend/`) — Next.js App Router

### 6.1 Tech Stack
- **Next.js 16** with App Router
- **React 19**
- **Redux Toolkit** for global auth state
- **Tailwind CSS v4** for styling
- **Axios** with interceptors for API calls
- **Socket.IO Client** for real-time updates
- **Lucide React** for icons

### 6.2 State Management — [store/](file:///home/shubh-singh/AI-Assistant/frontend/src/store)

Single Redux slice: `authSlice`

| Async Thunk | Action |
|-------------|--------|
| `registerUser` | POST `/auth/register`, stores tokens in localStorage |
| `loginUser` | POST `/auth/login`, stores tokens in localStorage |
| `fetchCurrentUser` | GET `/auth/me`, rehydrates session |

### 6.3 API Client — [lib/api.ts](file:///home/shubh-singh/AI-Assistant/frontend/src/lib/api.ts)

Axios instance with two interceptors:
1. **Request**: Attaches `Authorization: Bearer <token>` from localStorage.
2. **Response**: On 401, attempts token refresh via `/auth/refresh`. If refresh fails, clears tokens and redirects to `/login`.

### 6.4 Real-Time — [lib/socket.ts](file:///home/shubh-singh/AI-Assistant/frontend/src/lib/socket.ts)

Lazy-initialized Socket.IO client. Auto-connect is disabled — the ChatWidget manually connects when opened and joins specific conversation rooms.

### 6.5 Pages & Routing

| Route | Component | Description |
|-------|-----------|-------------|
| `/` | Landing page | Marketing/hero page |
| `/login` | [LoginPage](file:///home/shubh-singh/AI-Assistant/frontend/src/app/(auth)/login/page.tsx) | Split-screen login (branding left, form right) |
| `/register` | RegisterPage | Registration with optional org creation |
| `/dashboard` | [DashboardPage](file:///home/shubh-singh/AI-Assistant/frontend/src/app/dashboard/page.tsx) | Stats cards + quick actions + activity feed |
| `/dashboard/documents` | Documents | Upload PDFs, view processing status |
| `/dashboard/chat` | Chat | Agent view of active conversations |
| `/dashboard/tickets` | Tickets | Ticket management (CRUD, assignment) |
| `/dashboard/teams` | Teams | Team management (create, add/remove members) |

### 6.6 Key Components

**[Sidebar](file:///home/shubh-singh/AI-Assistant/frontend/src/components/Sidebar.tsx)**: Collapsible nav with 7 items (Dashboard, Chat, Documents, Tickets, Analytics, Teams, Settings). Shows user info and logout.

**[ChatWidget](file:///home/shubh-singh/AI-Assistant/frontend/src/components/ChatWidget.tsx)**: A floating chat bubble (like Intercom) that:
1. Generates a persistent `customerId` via localStorage fingerprinting.
2. Initializes a conversation with the org's bot.
3. Sends messages via REST, receives replies via Socket.IO.
4. Shows an "escalate to human" banner.
5. Differentiates customer/bot/agent messages with distinct avatars and bubble styles.

**[ProtectedRoute](file:///home/shubh-singh/AI-Assistant/frontend/src/components/ProtectedRoute.tsx)**: Guards dashboard routes — redirects to `/login` if not authenticated.

### 6.7 Dashboard Layout — [layout.tsx](file:///home/shubh-singh/AI-Assistant/frontend/src/app/dashboard/layout.tsx)

Wraps all `/dashboard/*` routes with:
- `ProtectedRoute` (auth guard)
- `Sidebar` (persistent navigation)
- `ChatWidget` (floating bot, only if user has an orgId)

---

## 7. Data Flow — End to End

Here's the complete lifecycle of a customer question:

```
┌─ INGESTION (one-time setup) ──────────────────────────────────┐
│ Admin uploads PDF → pdf-parse → chunkText(500 tokens, 50     │
│ overlap) → Gemini embedBatch → Store chunks + vectors in     │
│ MongoDB DocumentChunk collection                             │
└──────────────────────────────────────────────────────────────┘

┌─ QUERY (per customer message) ───────────────────────────────┐
│ 1. Customer types in ChatWidget                              │
│ 2. REST POST to /chat/:id/messages                           │
│ 3. Message saved, customer gets ACK                          │
│ 4. Async: processBotReply fires                              │
│    4a. askQuestion(orgId, question) called                   │
│    4b. Question embedded via Gemini                          │
│    4c. Vector search: Atlas $vectorSearch OR fallback cosine │
│    4d. Top-5 chunks assembled into context prompt            │
│    4e. Gemini 2.5 Flash generates answer                     │
│ 5. Bot message saved + emitted via Socket.IO                 │
│ 6. ChatWidget receives via 'new_message' event               │
│ 7. If bot fails → auto-escalate + create Ticket              │
└──────────────────────────────────────────────────────────────┘
```

---

## 8. Authentication & Security

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant MongoDB

    Client->>API: POST /auth/login {email, password}
    API->>MongoDB: User.findOne({email}).select('+password')
    MongoDB-->>API: User document (with hashed password)
    API->>API: bcrypt.compare(password, hash)
    API->>API: jwt.sign({userId, email, role, orgId})
    API-->>Client: {accessToken (15m), refreshToken (7d), user}

    Note over Client: Stores tokens in localStorage

    Client->>API: GET /api/documents (Authorization: Bearer <access>)
    API->>API: jwt.verify(token) → req.user
    API->>API: authorize('owner','admin') check
    API-->>Client: 200 OK

    alt Token expired (401)
        Client->>API: POST /auth/refresh {refreshToken}
        API->>API: jwt.verify(refreshToken)
        API-->>Client: New {accessToken, refreshToken}
        Client->>API: Retry original request
    end
```

**Security measures**:
- Passwords hashed with bcrypt (12 salt rounds)
- Password field excluded from queries by default (`select: false`)
- Zod validation on all inputs
- Environment variables validated at startup
- CORS restricted to configured origin
- Role-based access control middleware

---

## 9. Deployment — Docker Compose

[docker-compose.yml](file:///home/shubh-singh/AI-Assistant/docker-compose.yml) defines 3 services:

| Service | Image | Port | Notes |
|---------|-------|------|-------|
| `mongodb` | `mongo:7` | 27017 | Persistent volume `mongo-data` |
| `backend` | Custom Dockerfile | 5000 | Hot-reload via mounted `src/` volume |
| `frontend` | Custom Dockerfile | 3000 | Hot-reload via mounted `src/` volume |

Environment variables are configured inline (JWT secrets, CORS origin, MongoDB URI, API URLs).

> [!WARNING]
> The `docker-compose.yml` uses hardcoded development secrets (`dev-jwt-secret-change-me`). For production, these must be externalized to `.env` files or a secrets manager.

---

## 10. Testing

[test-e2e.js](file:///home/shubh-singh/AI-Assistant/test-scripts/test-e2e.js) is a comprehensive E2E test that:

1. **Registers** a user with a random org name
2. **Logs in** and captures the auth token
3. **Generates a test PDF** (using pdfkit) with company knowledge ("headquarters in San Francisco", "CEO is Jane Doe", etc.)
4. **Uploads** the PDF and polls until processing completes
5. **Initializes a chat** and asks: *"Where is the company headquarters located?"*
6. **Polls** for the bot reply and validates it contains "San Francisco"
7. **Fetches analytics** to verify the dashboard works

---

## 11. Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **Local AI package** (`file:../ai`) | Keeps RAG logic isolated, testable, and potentially shareable across services |
| **Cosine similarity fallback** | Allows development on local Docker MongoDB without requiring Atlas Vector Search |
| **Fire-and-forget bot replies** | Avoids blocking the customer's message ACK; bot response arrives via WebSocket |
| **Auto-ticket on escalation** | Ensures no escalation falls through the cracks |
| **Dual JWT tokens** | Short access token limits attack window; long refresh token improves UX |
| **Zod validation everywhere** | Type-safe validation at both env config and API input layers |
| **Feature-based folder structure** | Scales better than layer-based (all auth files together vs. all models together) |
| **Bidirectional team-user refs** | Enables efficient queries from both directions (user's teams / team's members) |
