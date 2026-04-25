# ⚡ SmartJob AI — SaaS Platform v2.0

A full-stack AI-powered career platform with sidebar navigation, GPT-4o assistant, drag-and-drop application tracker, INR salary display, and animated analytics dashboard.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Tailwind CSS, React Router 6, Lucide React |
| Drag & Drop | @hello-pangea/dnd (Kanban tracker) |
| Backend | Node.js, Express 4 |
| Database | MongoDB Atlas (Mongoose) |
| Auth | Firebase Authentication (Google OAuth) |
| AI | OpenAI GPT-4o-mini (assistant), keyword fallback |
| Job APIs | Adzuna API + JSearch (RapidAPI) |
| Email | Nodemailer (Gmail SMTP) |
| Scheduling | node-cron |
| Font | Manrope (Google Fonts) |

---

## Pages

| Route | Page | Description |
|---|---|---|
| `/login` | Login | Google OAuth sign-in |
| `/dashboard` | Dashboard | Analytics tiles + recommendations |
| `/search` | Search | Job search with INR salary + AI ranking |
| `/tracker` | Tracker | Drag-and-drop Kanban board |
| `/assistant` | AI Assistant | GPT-4o chat with structured responses |
| `/settings` | Settings | Language, theme, preferences, resume |

---

## Quick Start

```bash
# 1. Install dependencies
cd backend && npm install
cd ../frontend && npm install

# 2. Configure environment variables
cp backend/.env.example backend/.env      # fill in all values
cp frontend/.env.example frontend/.env   # fill in Firebase config

# 3. Start servers (two terminals)
cd backend && npm run dev      # → http://localhost:5000
cd frontend && npm start       # → http://localhost:3000
```

---

## Environment Variables

### backend/.env

```env
PORT=5000
FRONTEND_URL=http://localhost:3000
MONGODB_URI=mongodb+srv://...
ADZUNA_APP_ID=...
ADZUNA_API_KEY=...
RAPIDAPI_KEY=...
FIREBASE_PROJECT_ID=...
FIREBASE_CLIENT_EMAIL=...
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
OPENAI_API_KEY=sk-...
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your@gmail.com
EMAIL_PASS=your_app_password
USD_TO_INR=83.5
EUR_TO_INR=90.2
GBP_TO_INR=105.8
AED_TO_INR=22.7
```

### frontend/.env

```env
REACT_APP_FIREBASE_API_KEY=...
REACT_APP_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
REACT_APP_FIREBASE_PROJECT_ID=...
REACT_APP_FIREBASE_STORAGE_BUCKET=...
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=...
REACT_APP_FIREBASE_APP_ID=...
REACT_APP_API_URL=http://localhost:5000/api
```

---

## Features

- **Sidebar navigation** — hover-expand (68px → 220px), active route highlighting
- **Analytics Dashboard** — 6 scroll-triggered tiles: Jobs Saved, Applied, Match Score, Profile Strength, Remote Jobs, Market Demand
- **Job Search** — Adzuna + JSearch parallel fetch, AI ranking, INR salary display
- **Advanced Filters** — Sort, Job Type, Posted Date, Min Salary (INR), Remote/Salary toggles
- **Smart Query Parsing** — "python fresher remote" auto-maps to role + experience + remote filter
- **Drag-and-drop Tracker** — Kanban board: Applied → Accepted → Rejected, persisted to MongoDB
- **AI Assistant** — GPT-4o-mini chat with structured JSON responses (skills, salary, resume tips)
- **OpenAI Fallback** — keyword-matching engine if API unavailable
- **INR Salary** — USD/EUR/GBP/AED → INR conversion with configurable exchange rates
- **Resume Upload** — PDF parsing, keyword extraction, boosts AI ranking
- **Settings** — Language selector, dark mode toggle, notification preferences, preferred roles/locations

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/login` | Google sign-in sync |
| GET | `/api/jobs` | Search + rank + filter jobs |
| GET/POST/DELETE | `/api/saved` | Saved jobs |
| GET/POST/PATCH/DELETE | `/api/tracker` | Application tracker |
| POST | `/api/resume/upload` | Upload + parse resume PDF |
| GET/POST/DELETE/PATCH | `/api/alerts` | Job alerts |
| GET | `/api/history` | Search history |
| GET | `/api/dashboard` | Full dashboard data |
| GET/POST/DELETE | `/api/assistant` | AI assistant chat |
| GET/PATCH | `/api/settings` | User preferences |
