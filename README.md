# Chatbot using Hugging Face API (Split Monorepo)

This is a premium, modern AI chatbot application. The codebase has been refactored into a professional monorepo setup:
1. **`backend/`**: A headless FastAPI API gateway that proxies chat completion streams from Hugging Face Inference.
2. **`frontend/`**: A modern Next.js 16 (App Router) client built with React 19, TypeScript, and Vanilla CSS (featuring dynamic backdrop glows, glassmorphism, responsive drawers, and syntax-highlighted code block rendering).

---

## Folder Structure

```
chatbot-using-hugging-face-api/
├── backend/
│   ├── main.py              # FastAPI app (routes /api/chat text/event-stream)
│   ├── requirements.txt     # Python backend dependencies
│   ├── .env                 # API keys (HF_TOKEN)
│   └── .env.example         # Template for environment keys
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── globals.css  # Premium glassmorphism dark-mode styles
│   │   │   ├── layout.tsx   # Font optimizers and metadata
│   │   │   └── page.tsx     # Chat state, streaming, and localStorage synchronization
│   │   ├── components/
│   │   │   ├── ChatArea.tsx # Chat viewport, suggestions, text streams
│   │   │   ├── Sidebar.tsx  # Conversation session history
│   │   │   └── SettingsDrawer.tsx # Options for models, tokens, and temperature
│   │   ├── types/
│   │   │   └── index.ts     # TypeScript type interfaces
│   │   └── utils/
│   │       └── markdown.ts  # Configured marked.js & highlight.js parser
│   ├── next.config.ts       # Next.js configurations & API proxy rewrites
│   ├── package.json         # Node.js frontend dependencies
│   └── tsconfig.json        # TypeScript compile targets
└── README.md                # General guidance
```

---

## Installation & Running

### Prerequisites
- **Python 3.8+**
- **Node.js 18+**
- A **Hugging Face API Token** (Get one from [huggingface.co](https://huggingface.co/))

---

### 1. Backend Setup (FastAPI)

1. Open your terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```

2. Create a virtual environment and activate it:
   ```bash
   python -m venv .venv
   source .venv/bin/activate  # On Windows, use `.venv\Scripts\activate`
   ```

3. Install the dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Create a `.env` file from the example:
   ```bash
   cp .env.example .env
   ```
   Add your Hugging Face Token to the `HF_TOKEN` key in `.env`.

5. Run the FastAPI development server:
   ```bash
   uvicorn main:app --reload --port 8000
   ```
   The backend will start at `http://127.0.0.1:8000`.

---

### 2. Frontend Setup (Next.js)

1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the Next.js development server:
   ```bash
   npm run dev
   ```
   The frontend will start at `http://localhost:3000`.

---

## Development Integration

During development, any calls to `/api/*` from the Next.js client are proxied to the FastAPI server at `http://127.0.0.1:8000/api/*` via Next.js `rewrites` configured in `next.config.ts`. This avoids CORS errors and matches production-grade setups.

- Settings (Hugging Face Tokens and active configurations) are stored locally in the user's browser via `localStorage` and never touch server-side storage.
- Markdown rendering, copy-to-clipboard code blocks, and event streaming are fully implemented and optimized.
