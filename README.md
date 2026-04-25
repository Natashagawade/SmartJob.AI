# ⚡ SmartJob AI — AI-Powered Job Fetcher & Application Tracker (SaaS)

SmartJob AI is a full-stack AI-driven career platform that aggregates jobs from multiple APIs, ranks them intelligently, and provides a Kanban-based application tracker with analytics insights and GPT-powered career assistance.

Live Demo:
https://smart-job-ai-eta.vercel.app

Backend API:
https://smartjob-ai-backend-bn3l.onrender.com


## 🚀 Features

### 🔐 Authentication
- Google OAuth login via Firebase Authentication
- Secure token-based backend authorization
- User-specific dashboard and tracker data

### 📊 Analytics Dashboard
Displays personalized career insights:
- Jobs Saved
- Applications Submitted
- Match Score
- Profile Strength
- Remote Opportunities
- Market Demand Trends

### 🔎 AI Job Search Engine
- Aggregates jobs from Adzuna API + RapidAPI JSearch
- Smart keyword parsing (example: "python fresher remote")
- INR salary conversion support
- AI-powered ranking of job relevance

### 📌 Application Tracker (Kanban Board)
Drag-and-drop workflow:

Applied → Accepted → Rejected

Features:
- MongoDB persistence
- Status updates
- Organized tracking system

### 🤖 AI Career Assistant
Powered by GPT integration:
- Resume suggestions
- Skill recommendations
- Salary insights
- Career roadmap guidance

Fallback keyword engine included if AI API unavailable.

### 📄 Resume Upload
- PDF parsing support
- Keyword extraction
- Improvised job ranking relevance

### ⚙️ Settings Panel
User customization options:
- Theme toggle
- Language preferences
- Notification controls
- Preferred job roles & locations


## 🧠 Tech Stack

### Frontend
- React 18
- Tailwind CSS
- React Router v6
- Lucide Icons

### Backend
- Node.js
- Express.js

### Database
- MongoDB Atlas
- Mongoose ODM

### Authentication
- Firebase Google OAuth

### AI Integration
- OpenAI GPT assistant engine

### Job Data Sources
- Adzuna API
- RapidAPI JSearch

### Email Services
- Nodemailer (Gmail SMTP)

### Scheduling
- node-cron

### Deployment
- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas
- Authentication: Firebase


## 🏗️ Project Architecture

smartjob-ai/
│
├── backend/
│   ├── routes/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   └── server.js
│
├── frontend/
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   └── App.js


Designed using modular REST API architecture for scalability.


## 🔌 API Endpoints

| Method | Endpoint | Description |
|-------|----------|-------------|
| POST | /api/auth/login | Google login sync |
| GET | /api/jobs | Job search + ranking |
| GET/POST | /api/saved | Save jobs |
| GET/POST/PATCH | /api/tracker | Application tracker |
| POST | /api/resume/upload | Resume parsing |
| GET | /api/dashboard | Dashboard analytics |
| GET/POST | /api/assistant | AI assistant |
| GET/PATCH | /api/settings | User preferences |


## ⚙️ Environment Variables

Backend `.env`

PORT=5000
MONGODB_URI=
OPENAI_API_KEY=
ADZUNA_APP_ID=
ADZUNA_API_KEY=
RAPIDAPI_KEY=
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
EMAIL_USER=
EMAIL_PASS=
USD_TO_INR=83.5
EUR_TO_INR=90.2
GBP_TO_INR=105.8
AED_TO_INR=22.7


Frontend `.env`

REACT_APP_FIREBASE_API_KEY=
REACT_APP_FIREBASE_AUTH_DOMAIN=
REACT_APP_FIREBASE_PROJECT_ID=
REACT_APP_FIREBASE_STORAGE_BUCKET=
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=
REACT_APP_FIREBASE_APP_ID=
REACT_APP_API_URL=


## ▶️ Local Setup

Clone repository:

git clone https://github.com/YOUR_USERNAME/smartjob-ai.git
cd smartjob-ai


Install dependencies:

cd backend
npm install

cd ../frontend
npm install


Run project:

cd backend
npm run dev

cd ../frontend
npm start


Backend runs on:

http://localhost:5000


Frontend runs on:

http://localhost:3000


## 🌍 Production Deployment

Frontend deployed on:

Vercel

Backend deployed on:

Render

Database hosted on:

MongoDB Atlas

Authentication handled via:

Firebase OAuth


## 📈 Future Improvements

Planned enhancements:

- Resume-to-job match scoring engine
- Chrome extension for quick job saving
- Email-based job alerts dashboard
- Recruiter analytics insights
- Internship recommendation engine


## 👩‍💻 Author

Natasha Amrut Gawade

B.Tech Computer Science Engineering (SAP Industry Embedded Program)

Skills:
Java • SAP UI5 • ABAP • React • Node.js • MongoDB • Firebase • REST APIs • Data-Driven Systems


## ⭐ Contribution

Contributions, feature requests, and suggestions are welcome!
Feel free to fork the repository and submit a pull request.
