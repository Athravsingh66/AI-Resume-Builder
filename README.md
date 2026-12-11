# 🚀 ReadyBuild Resume – AI-Powered Resume Builder

<p align="center">
  <strong>Build Smarter. Optimize Better. Get Career Ready.</strong>
</p>

<p align="center">
  An AI-powered resume builder designed to help job seekers create professional, ATS-friendly resumes with intelligent suggestions, resume analysis, and career assistance.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.x-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python">
  <img src="https://img.shields.io/badge/Flask-Backend-000000?style=for-the-badge&logo=flask&logoColor=white" alt="Flask">
  <img src="https://img.shields.io/badge/MySQL-Database-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL">
  <img src="https://img.shields.io/badge/AI-Gemini-8E75B2?style=for-the-badge" alt="AI">
</p>

---

## 📌 About The Project

Creating a professional resume that stands out to recruiters and passes Applicant Tracking Systems (ATS) can be challenging.

ReadyBuild Resume aims to simplify this process through an intuitive interface and AI-powered assistance.

It allows users to build resumes using professionally designed templates, improve their content with AI, analyze their resumes, and receive personalized career guidance.

The project combines full-stack web development, database management, authentication, API integration, and generative AI into one practical application.

## ✨ Key Features

### 📝 Professional Resume Builder
- Create resumes with a structured, guided form.
- Add personal information, education, skills, projects, and professional experience.
- Edit previously created resumes.
- Preview resumes before downloading.

### 🎨 Multiple Resume Templates
- Modern Template
- Classic Template
- Minimal Template
- Clean and professional layouts designed for readability.

### 🤖 AI-Powered Content Improvement
- Improve resume descriptions and professional summaries.
- Generate better-written content.
- Get suggestions to strengthen resume sections.
- Enhance professional presentation.

### 📊 ATS Resume Analysis
- Analyze resumes using an ATS-style scoring system.
- Evaluate keyword matching, structure, and readability.
- Receive an overall resume score.
- Get actionable AI-powered improvement suggestions.

### 💬 AI Career Assistant
- Interactive AI-powered chatbot.
- Get resume-building guidance.
- Ask career-related questions.
- Receive suggestions for skills and interview preparation.
- Get guidance tailored to your target job role.

### 🔐 User Authentication
- User registration and login.
- Email OTP verification during registration.
- Password recovery functionality.
- Session-based authentication.

### 📄 Resume Export & Preview
- Download resumes in PDF format.
- Export resumes as editable Word (.docx) documents.
- Preview generated resumes before downloading.

### 💾 My Resumes
- Access previously saved resumes.
- Load and edit existing resumes.
- Manage your resume information.

---

## 🖥️ Application Screenshots

Explore the application's interface and major features below.

### 1. Homepage

![ReadyBuild Resume Homepage](docs/images/home.png)

### 2. User Login

![Login Page](docs/images/login.png)

### 3. User Registration

![Registration Page](docs/images/register.png)

### 4. Resume Templates

![Resume Templates](docs/images/template.png)

### 5. Resume Builder

![Resume Builder](docs/images/resume-builder.png)

### 6. ATS Resume Analysis

![ATS Resume Analysis](docs/images/ats-analysis.png)

### 7. 🤖 AI Suggestions & Download Options

Get AI-powered recommendations to improve your resume's content, structure, readability, and ATS compatibility.

- AI-generated resume improvement suggestions.
- Recommendations to strengthen project descriptions and skills.
- Identify areas that need improvement.
- Download your generated resume in **PDF** format.
- Download your resume in **Microsoft Word (.docx)** format for further editing.

![AI Suggestions and Download Options](docs/images/ai-suggestions-and-resume-download.png)

### 8. Resume Preview

![Resume Preview](docs/images/resume-preview.png)

### 9. AI Career Assistant

![AI Career Assistant](docs/images/chatbot.png)

### 10. Contact Section

![Contact Section](docs/images/contact.png)

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Python, Flask |
| Database | MySQL |
| AI Integration | Google Gemini API |
| Email & OTP | Resend API |
| Authentication | Flask Sessions, Email OTP |
| PDF Export | jsPDF |
| Word Export | DOCX |
| Deployment | Render |
| Database Hosting | Railway |
| Version Control | Git & GitHub |

---

## 🏗️ Project Architecture

ReadyBuild Resume follows a modular Flask backend architecture using separate route modules for different application functionalities.

```text
AI-Resume-Builder/
│
├── backend/
│   ├── routes/
│   │   ├── test_route.py
│   │   ├── resume_routes.py
│   │   ├── auth_routes.py
│   │   └── ai_routes.py
│   │
│   ├── utils/
│   │   └── email_utils.py
│   │
│   ├── app.py
│   ├── config.py
│   ├── database.py
│   ├── requirements.txt
│   └── .env
│
├── Frontend/
│   ├── assets/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── script.js
│   └── index.html
│
├── docs/
│   └── images/
│
├── .gitignore
├── LICENSE
└── README.md
```

---

## ⚙️ Installation & Setup

Follow these steps to run the project locally.

### 1. Clone the Repository

```bash
git clone https://github.com/Durgesh9604/AI-Resume-Builder.git
```

### 2. Navigate to the Project

```bash
cd AI-Resume-Builder
```

### 3. Create a Virtual Environment

```bash
cd backend

python -m venv venv
```

### 4. Activate the Virtual Environment

**Windows:**

```bash
venv\Scripts\activate
```

**Linux / macOS:**

```bash
source venv/bin/activate
```

### 5. Install Dependencies

```bash
pip install -r requirements.txt
```

### 6. Configure Environment Variables

Create a `.env` file inside the `backend` directory.

Add your required configuration values:

```env
SECRET_KEY=your_secret_key
GEMINI_API_KEY=your_gemini_api_key
RESEND_API_KEY=your_resend_api_key
```

Also configure your MySQL database credentials using the variable names expected by `database.py` and `config.py`.

**Important:**
- Never upload your actual API keys or database passwords to GitHub.
- Keep `.env` inside `.gitignore`.
- Obtain your own API credentials before running the application.
- Configure your own Resend account and verified sending domain for email OTP delivery.

### 7. Run the Application

Make sure you are inside the `backend` directory.

```bash
python app.py
```

Open your browser and visit:

```text
http://127.0.0.1:5000/
```

---

## 🔑 External Services & APIs

The application integrates external services to provide its functionality.

| Service | Purpose |
|---|---|
| Google Gemini API | AI resume improvement, analysis, and chatbot assistance |
| Resend API | Email delivery and OTP verification |
| MySQL | Persistent application data storage |
| Render | Backend application hosting |
| Railway | Cloud database hosting |

API keys and credentials must be configured independently by anyone setting up their own instance.

---

## 👨‍💻 Contributors

This project was developed collaboratively by:

### Durgesh Singh

**Project Developer**

- GitHub: [Durgesh9604](https://github.com/Durgesh9604)
- LinkedIn: [Durgesh Singh](https://www.linkedin.com/in/durgeshsingh9604/)

### Athrav Singh

**Project Contributor**

- GitHub: [Athravsingh66](https://github.com/Athravsingh66)
- LinkedIn: [Athrav Singh](https://www.linkedin.com/in/athrav-singh/)

---

## 🎯 Project Objectives

- Simplify the resume creation process.
- Make professional resume templates accessible.
- Use generative AI to improve resume content.
- Help users understand ATS-style resume evaluation.
- Provide an integrated career assistance experience.
- Apply practical full-stack development concepts to solve a real-world problem.

---

## 🔮 Future Improvements

Potential enhancements for future versions include:

- Advanced job-description matching.
- More resume templates and customization options.
- Improved resume analytics.
- Additional AI-powered career tools.
- Enhanced mobile responsiveness.
- More personalized job preparation assistance.

---

## 📜 License

This project is licensed under the MIT License.

See the [LICENSE](LICENSE) file for more information.

---

<p align="center">
  <strong>ReadyBuild Resume</strong>
  <br>
  Build a better resume. Build a better future.
  <br><br>
  ⭐ If you find this project interesting, consider giving it a star on GitHub!
</p>