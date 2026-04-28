# ⚡ NEXUS — Executive Intelligence System
## Production-Ready Backend

> A JARVIS-grade AI backend powering real-time voice intelligence, streaming AI responses, and cognitive memory.

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                      FRONTEND                           │
│         (Voice UI / Chat / Dashboard / Settings)        │
└──────────────┬──────────────────────────┬───────────────┘
               │ REST API                 │ WebSocket
               ▼                          ▼
┌─────────────────────────────────────────────────────────┐
│               EXPRESS + SOCKET.IO SERVER                │
├───────────┬───────────┬───────────┬─────────┬──────────┤
│   AUTH    │   VOICE   │    AI     │ HISTORY │ SETTINGS │
│  MODULE   │  MODULE   │  ENGINE   │  (REPO) │  MODULE  │
└───────────┴─────┬─────┴─────┬─────┴────┬────┴──────────┘
                  │           │           │
                  ▼           ▼           ▼
          ┌──────────┐ ┌──────────┐ ┌──────────┐
          │  Whisper │ │  GPT-4o  │ │ MongoDB  │
          │   API    │ │(OpenAI)  │ │ Database │
          └──────────┘ └──────────┘ └──────────┘
```

---

## 📁 Project Structure

```
/nexus-backend
├── server.js                    # Entry point
├── render.yaml                  # Render deployment config
├── .env.example                 # Environment template
│
├── /config
│   └── database.js              # MongoDB connection
│
├── /models
│   ├── User.js                  # User schema + bcrypt
│   ├── Conversation.js          # Cognitive repository schema
│   └── Settings.js              # User preferences schema
│
├── /controllers
│   ├── authController.js        # Registration, login, JWT
│   ├── voiceController.js       # Audio upload + Whisper
│   ├── chatController.js        # AI engine + streaming
│   ├── historyController.js     # Cognitive repository CRUD
│   ├── summaryController.js     # Intelligence synthesis
│   └── settingsController.js    # User preferences CRUD
│
├── /routes
│   ├── auth.js
│   ├── voice.js
│   ├── chat.js
│   ├── history.js
│   ├── summary.js
│   └── settings.js
│
├── /services
│   ├── aiService.js             # LLM integration (streaming + Whisper)
│   └── socketService.js        # Real-time WebSocket engine
│
├── /middlewares
│   ├── auth.js                  # JWT verification
│   ├── rateLimiter.js           # Rate limiting (3 tiers)
│   └── validators.js            # Input validation
│
└── /utils
    ├── logger.js                # Colorized logging
    └── errorHandler.js          # Error creation utility
```

---

## ⚡ Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your credentials
```

Required variables:
| Variable | Description |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret key (min 32 chars) |
| `OPENAI_API_KEY` | OpenAI API key (GPT-4o + Whisper) |
| `FRONTEND_URL` | Your frontend URL for CORS |

### 3. Run
```bash
# Development (with hot reload)
npm run dev

# Production
npm start
```

Server starts at: `http://localhost:5000`
Health check: `http://localhost:5000/health`

---

## 🔌 API Reference

### Authentication

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | Register new user |
| POST | `/api/auth/login` | ❌ | Login, receive JWT |
| GET | `/api/auth/me` | ✅ | Get current user |
| PUT | `/api/auth/change-password` | ✅ | Update password |

**Login Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiJ9...",
  "user": { "id": "...", "email": "...", "name": "..." }
}
```

---

### Voice Module

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/voice/transcribe` | ✅ | Upload audio → transcript |

**Request:** `multipart/form-data`
- `audio` — audio file (webm, wav, mp4, ogg)
- `language` — (optional) e.g. `"en"`
- `conversationId` — (optional) link to conversation

**Response:**
```json
{
  "success": true,
  "transcript": "Hello, what's our Q3 revenue looking like?",
  "language": "en",
  "duration": 3.2
}
```

*Also emits via WebSocket:* `voice:transcript`

---

### Chat / AI Engine

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/chat/message` | ✅ | Send message, get AI response |
| POST | `/api/chat/conversation` | ✅ | Create new conversation |
| GET | `/api/chat/conversation/:id` | ✅ | Get conversation + messages |

**Message Request:**
```json
{
  "message": "Summarize our product roadmap risks",
  "conversationId": "64abc..." // optional, creates new if omitted
}
```

**Response:** REST returns full response; **WebSocket streams tokens in real-time**

---

### Cognitive Repository (History)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/history` | ✅ | List conversations (paginated) |
| GET | `/api/history/stats` | ✅ | Usage analytics |
| GET | `/api/history/:id` | ✅ | Get single conversation |
| DELETE | `/api/history/:id` | ✅ | Delete conversation |
| PUT | `/api/history/:id/archive` | ✅ | Archive conversation |
| PUT | `/api/history/:id/tags` | ✅ | Update tags |

**Query params for GET /api/history:**
- `page` (default: 1)
- `limit` (default: 20)
- `tag` — filter by tag
- `search` — full-text search
- `archived` — `"true"` for archived

---

### Summary Engine

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/summary` | ✅ | Generate summary for conversation |
| GET | `/api/summary/:conversationId` | ✅ | Get existing summary |

**Request:**
```json
{ "conversationId": "64abc..." }
```

**Response:**
```json
{
  "summary": {
    "short": "Discussion covered Q3 revenue risks...",
    "keyInsights": ["Revenue down 12%", "Supply chain delays"],
    "actionItems": ["Schedule CFO review", "Update forecast model"],
    "sentiment": "negative"
  }
}
```

*Also emits via WebSocket:* `summary:complete`

---

### Settings

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/settings` | ✅ | Get user settings |
| PUT | `/api/settings` | ✅ | Update settings (deep merge) |
| DELETE | `/api/settings/reset` | ✅ | Reset to defaults |

**Partial update example:**
```json
{
  "ai": { "model": "gpt-4o", "temperature": 0.5 },
  "ui": { "theme": "dark" }
}
```

---

## ⚡ WebSocket Events

Connect with JWT:
```javascript
const socket = io("http://localhost:5000", {
  auth: { token: "your-jwt-token" }
});
```

### Events from Server → Client

| Event | Payload | Description |
|-------|---------|-------------|
| `system:connected` | `{ socketId, message }` | Connection confirmed |
| `status:update` | `{ status, message }` | System status changes |
| `voice:transcript` | `{ text, isFinal }` | Real-time transcript |
| `ai:response_chunk` | `{ chunk, conversationId }` | Token-by-token AI response |
| `ai:complete` | `{ fullResponse, tokenCount }` | AI finished responding |
| `summary:complete` | `{ summary }` | Summary generated |

### Events from Client → Server

| Event | Payload | Description |
|-------|---------|-------------|
| `voice:start` | `{}` | User started recording |
| `voice:stop` | `{}` | User stopped recording |

### Status values
`idle` → `listening` → `processing` → `responding` → `summarizing` → `idle`

---

## 🔄 Full Request Flow

```
1. User taps mic
   → socket.emit("voice:start")
   → status: "listening"

2. User stops recording
   → POST /api/voice/transcribe (audio blob)
   → Whisper processes audio
   → socket.emit("voice:transcript", { text, isFinal: true })
   → status: "processing"

3. Frontend sends transcript to AI
   → POST /api/chat/message { message: transcript }
   → socket emits "ai:response_chunk" for each token
   → status: "responding"
   → REST returns full response when done
   → socket.emit("ai:complete")

4. Conversation ends
   → POST /api/summary { conversationId }
   → socket.emit("summary:complete", summary)
   → Stored in MongoDB

5. History preserved
   → GET /api/history (paginated list)
   → GET /api/history/:id (full conversation)
```

---

## 🚀 Deploy to Render

1. Push to GitHub
2. Create new **Web Service** on [render.com](https://render.com)
3. Connect your GitHub repo
4. Render auto-detects `render.yaml`
5. Set environment variables in Render dashboard:
   - `MONGODB_URI`
   - `OPENAI_API_KEY`
   - `JWT_SECRET`
   - `FRONTEND_URL`
6. Deploy → your backend is live!

**WebSocket note:** Render supports WebSockets on all plans. Socket.io auto-upgrades from polling → websocket.

---

## 🔐 Security Features

- **bcrypt** password hashing (cost factor 12)
- **JWT** with configurable expiry
- **3-tier rate limiting**: global (100/15min), auth (10/15min), AI (20/min)
- **Input validation** on all endpoints
- **Helmet** security headers
- **API keys** in environment variables only
- **CORS** restricted to frontend origin

---

## 📊 Database Indexes

```javascript
// Conversations — optimized for common queries
{ userId: 1, createdAt: -1 }   // List history
{ userId: 1, isArchived: 1 }   // Archive filter
{ userId: 1, tags: 1 }         // Tag filter
{ sessionId: 1 }                // Session lookup
```

---

## 🧠 Supported AI Models

| Model | Provider | Use Case |
|-------|----------|----------|
| `gpt-4o` | OpenAI | Default — fast + smart |
| `gpt-4o-mini` | OpenAI | Cost-efficient |
| `gpt-4-turbo` | OpenAI | Long context |
| `claude-3-5-sonnet-20241022` | Anthropic | Alternative LLM |
| `claude-opus-4-5` | Anthropic | High capability |

Switch models per-user in Settings.

---

## 🔮 Advanced Extensions

### Pinecone Vector Memory
Add to `aiService.js` for semantic memory recall across conversations:
```bash
npm install @pinecone-database/pinecone
```

### Sentiment Analysis
Built into summary generation — `sentiment` field on every conversation.

### Analytics
`GET /api/history/stats` provides usage metrics per user.

### Multi-session tracking
Each conversation tracks `sessionId` for multi-tab/device continuity.
