# AI PDF Summarizer

An AI-powered, full-stack web application that extracts text from PDF documents and generates intelligent summaries using an OpenAI-compatible LLM API.

---

## ✨ Features

- **Drag & Drop Upload** — Drop any PDF or click to browse (max 20 MB)
- **4 Summary Modes** — Short, Detailed, Bullet Points, Key Highlights
- **Markdown Rendering** — Headings, bold, bullets all rendered correctly
- **Document Statistics** — Pages, words, characters, estimated reading time
- **Copy & Download** — Copy to clipboard or download as `.txt`
- **Recent History** — Last 5 summaries persisted in `localStorage`
- **Dark / Light Mode** — Toggle with persistence
- **Keyboard Shortcuts** — `Ctrl+Enter` generate · `Ctrl+Shift+C` copy · `Esc` clear
- **Scanned PDF Detection** — Friendly message when text cannot be extracted
- **Encrypted PDF Handling** — Graceful error message
- **Mobile-First Responsive** — Works on desktop, tablet, and mobile

---

## 📁 Folder Structure

```
ai-pdf-summarizer/
│
├── backend/
│   ├── app.py            # Flask entry point & app factory
│   ├── routes.py         # API Blueprint (health + summarize)
│   ├── pdf_handler.py    # PyPDF2 text extraction
│   ├── summarizer.py     # LLM API calls & prompt engineering
│   ├── utils.py          # Filename, stats, timing helpers
│   ├── config.py         # Environment-based configuration
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── index.html
│   ├── css/style.css
│   └── js/script.js
│
├── uploads/              # Temp directory (files processed in-memory)
├── .gitignore
└── README.md
```

---

## 🚀 Installation & Running Locally

### 1. Clone / enter the project directory

```bash
cd d:\AI-PDF-SUMMARIZER
```

### 2. Create a virtual environment (recommended)

```bash
python -m venv venv
venv\Scripts\activate   # Windows
```

### 3. Install dependencies

```bash
pip install -r backend/requirements.txt
```

### 4. Configure environment variables

```bash
copy backend\.env.example backend\.env
```

Edit `backend/.env` and set your API key:

```env
OPENAI_API_KEY=sk-...
OPENAI_BASE_URL=https://api.openai.com/v1
MODEL_NAME=gpt-3.5-turbo
FLASK_PORT=5000
```

> Works with any OpenAI-compatible provider (OpenAI, Groq, Together, Ollama, etc.)

### 5. Run the backend

```bash
cd backend
python app.py
```

You should see:
```
✅  AI PDF Summarizer API running on http://localhost:5000
```

### 6. Open the frontend

Open `frontend/index.html` in your browser, or serve it with any static server.

---

## 🔌 API Documentation

### `GET /api/health`

Health check.

**Response:**
```json
{ "status": "ok" }
```

---

### `POST /api/summarize`

Upload a PDF and generate a summary.

**Request:** `multipart/form-data`

| Field        | Type   | Required | Description                                      |
|-------------|--------|----------|--------------------------------------------------|
| `file`       | File   | ✅       | PDF file (max 20 MB)                            |
| `summaryType`| string | ✅       | `short` \| `detailed` \| `bullets` \| `highlights` |

**Success Response `200`:**
```json
{
  "filename":       "document.pdf",
  "pages":          12,
  "words":          4320,
  "characters":     24800,
  "readingTime":    "22 min read",
  "summary":        "## Summary\n\nThe document...",
  "summaryType":    "short",
  "processingTime": "4.32s"
}
```

**Error Responses:**

| Code | Meaning                  |
|------|--------------------------|
| 400  | Invalid file / bad input |
| 413  | File too large           |
| 429  | API rate limit           |
| 500  | Internal server error    |
| 502  | AI API unavailable       |

---

## 🌍 Environment Variables

| Variable          | Default                          | Description                    |
|-------------------|----------------------------------|--------------------------------|
| `OPENAI_API_KEY`  | —                                | **Required.** Your API key     |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1`      | OpenAI-compatible endpoint     |
| `MODEL_NAME`      | `gpt-3.5-turbo`                  | Model to use for summarization |
| `FLASK_PORT`      | `5000`                           | Port the backend listens on    |
| `FLASK_DEBUG`     | `false`                          | Enable Flask debug mode        |

---

## 🔮 Future Improvements

- [ ] OCR support for scanned PDFs (Tesseract integration)
- [ ] DOCX / TXT file support
- [ ] Export as PDF
- [ ] Keyword extraction & word cloud
- [ ] Multi-file batch processing
- [ ] User authentication & cloud history
- [ ] Streaming responses (SSE / WebSockets)
- [ ] Support for locally-hosted models (Ollama)
