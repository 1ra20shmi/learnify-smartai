# Learnify AI

Build a complete full-stack web application called "Learnify AI" — an AI-powered personalized learning platform for students.

The main goal is to help students learn a topic according to their individual understanding level. The system should analyze quiz performance, identify weak areas, generate personalized explanations and generate AI-based educational videos focused specifically on the student's weak topics.

IMPORTANT:

Build this as a real working application, not just a UI prototype. Create the frontend, backend, database structure, API integrations, authentication, error handling and responsive UI.

TECH STACK:

- Frontend: React + TypeScript

- Styling: Tailwind CSS

- Backend: Node.js + Express.js

- Database: MongoDB with Mongoose

- Authentication: JWT-based authentication

- AI: Use an LLM API for generating explanations, quizzes, flashcards, recommendations and video scripts.

- AI video generation: Integrate a video-generation API such as HeyGen through a secure backend API. Keep API keys in environment variables and NEVER expose API keys in frontend code.

- Use REST APIs between frontend and backend.

==================================================

1. LANDING PAGE

==================================================

Create a modern, attractive landing page for Learnify AI.

Include:

- Learnify AI logo/name

- Hero section:

  "Learn Smarter. Learn Your Way."

- Description explaining personalized AI learning

- Get Started button

- Login button

- Features section

- How It Works section

- AI personalized learning section

- AI video learning section

- Progress tracking section

- Footer

Use a clean modern education/AI design.

==================================================

2. AUTHENTICATION

==================================================

Create:

- Sign up

- Login

- Logout

- JWT authentication

- Password validation

- Protected dashboard routes

- User profile

During signup collect:

- Name

- Email

- Password

- Education level

- Preferred learning style

Do not store passwords as plain text.

==================================================

3. STUDENT DASHBOARD

==================================================

After login, show a personalized dashboard.

Display:

- Welcome message

- Current learning topics

- Overall learning progress

- Quiz performance

- Strong topics

- Weak topics

- Recommended topics

- Recently generated videos

- Flashcards

- Learning streak

- Progress chart

Dashboard should be responsive and easy for students to understand.

==================================================

4. STUDY MATERIAL INPUT

==================================================

Allow students to provide learning material.

Support:

- Enter topic manually

- Paste text

- Upload PDF/document if supported

- Select an existing topic

Example:

"Python Functions"

The AI should analyze the learning material and create a learning plan.

==================================================

5. AI LEARNING LEVEL ANALYSIS

==================================================

The system should determine the student's understanding level.

Use quiz results, answers and previous learning activity.

Classify understanding into:

- Beginner

- Basic

- Intermediate

- Advanced

Also identify specific weak concepts.

Example:

Topic: Python Functions

Quiz result: 2/5

AI analysis:

- Understands what a function is

- Weak in parameters

- Weak in return values

- Needs simple examples

Store this analysis in MongoDB.

==================================================

6. AI EXPLANATION

==================================================

Generate personalized explanations based on the student's understanding.

If the student is a beginner:

- Use very simple language

- Use small examples

- Avoid unnecessary technical terms

If intermediate:

- Give deeper explanations

- Give practical examples

If advanced:

- Give detailed concepts

- Give challenging examples

The AI explanation should focus mainly on weak areas.

==================================================

7. AI QUIZ GENERATOR

==================================================

Create an AI quiz generator.

The AI should generate:

- Multiple-choice questions

- Easy questions

- Medium questions

- Hard questions

Allow the student to select:

- Number of questions

- Difficulty

- Topic

After submission:

- Calculate score

- Show correct/incorrect answers

- Explain wrong answers

- Identify weak concepts

- Store the result

Example:

Score: 2/5

Understanding: Basic

Weak areas:

1. Parameters

2. Return values

==================================================

8. ADAPTIVE QUIZ SYSTEM

==================================================

The next quiz should adapt according to the student's performance.

If the student performs poorly:

- Generate easier questions

- Focus on weak concepts

- Give more explanations

If the student performs well:

- Increase difficulty

- Introduce advanced questions

Track improvement over multiple quizzes.

==================================================

9. AI FLASHCARD GENERATOR

==================================================

Create an AI flashcard system.

Generate flashcards from:

- Topic

- Study material

- Weak concepts

Each flashcard should contain:

- Question/front

- Answer/back

- Difficulty

- Topic

Features:

- Flip card

- Next/previous

- Mark as known

- Mark as difficult

- Review difficult cards later

==================================================

10. PERSONALIZED AI VIDEO GENERATOR

==================================================

THIS IS A CORE FEATURE OF LEARNIFY AI.

After analyzing the student's quiz performance, automatically identify weak concepts and generate a personalized educational video.

Example:

Student studies:

"Python Functions"

Student gets:

2/5

AI identifies:

- Parameters are weak

- Return values are weak

The system should create a personalized video script such as:

"Let's understand Python function parameters using a very simple example..."

Then send the generated script to the AI video generation API.

The generated video should:

- Explain only the student's weak concepts

- Match the student's understanding level

- Use simple language for beginners

- Include examples

- Include visual/animated educational elements when supported

- Have voice narration

- Be short and focused

- End with a small practice question

Video length should preferably be around 2–5 minutes.

Create a "Personalized Videos" page where students can:

- View generated videos

- See video title

- See the topic

- See why the video was generated

- Watch the video

- See their weak concepts

- Generate another explanation/video

Store:

- Student ID

- Topic

- Weak concepts

- Understanding level

- Generated script

- Video URL

- Date created

IMPORTANT:

The video API key must remain on the backend in an environment variable.

If the video API is unavailable or the API key is not configured, create a graceful fallback:

- Generate the personalized script

- Display it as an educational lesson

- Show a clear "Video generation is not configured" message

- Do not crash the application.

==================================================

11. AI LEARNING RECOMMENDATIONS

==================================================

Based on:

- Quiz scores

- Weak topics

- Strong topics

- Previous videos

- Flashcard performance

- Learning history

Generate personalized recommendations.

Example:

"Revise Python parameters first."

"Watch your personalized video."

"Practice 5 beginner questions."

"Then try an intermediate quiz."

Display recommendations on the dashboard.

==================================================

12. PROGRESS TRACKING

==================================================

Create a progress page.

Show:

- Quiz scores over time

- Topic-wise progress

- Strong topics

- Weak topics

- Videos watched

- Flashcards reviewed

- Learning streak

- Overall improvement

Use clean charts and progress indicators.

==================================================

13. LEARNING FLOW

==================================================

The complete learning flow should be:

Student selects topic

        ↓

Study material

        ↓

AI explanation

        ↓

Initial quiz

        ↓

Analyze performance

        ↓

Identify weak concepts

        ↓

Generate personalized explanation

        ↓

Generate personalized AI video

        ↓

Student watches video

        ↓

Adaptive quiz

        ↓

Analyze improvement

        ↓

Update progress

        ↓

Recommend next learning activity

==================================================

14. DATABASE

==================================================

Create appropriate MongoDB/Mongoose models for:

User

StudyMaterial

Topic

Quiz

QuizAttempt

Question

Flashcard

LearningProgress

WeakConcept

Video

Recommendation

Use proper relationships/references.

Do not store unnecessary duplicate data.

==================================================

15. API ENDPOINTS

==================================================

Create REST APIs for:

Authentication:

POST /api/auth/register

POST /api/auth/login

GET /api/auth/me

Topics:

GET /api/topics

POST /api/topics

Study material:

POST /api/materials

GET /api/materials

Quiz:

POST /api/quizzes/generate

GET /api/quizzes/:id

POST /api/quizzes/:id/submit

Flashcards:

POST /api/flashcards/generate

GET /api/flashcards

AI:

POST /api/ai/explanation

POST /api/ai/analyze-performance

POST /api/ai/recommendations

Videos:

POST /api/videos/generate

GET /api/videos

GET /api/videos/:id

Progress:

GET /api/progress

GET /api/progress/:topicId

==================================================

16. UI PAGES

==================================================

Create these pages:

/

Landing page

/login

Login

/register

Register

/dashboard

Student dashboard

/topics

Topics

/study

Study material

/quiz

Quiz

/results

Quiz results

/flashcards

Flashcards

/videos

Personalized AI videos

/progress

Progress tracking

/recommendations

AI recommendations

/profile

Student profile

==================================================

17. DESIGN

==================================================

Make the UI:

- Modern

- Professional

- Student-friendly

- Responsive

- Mobile-friendly

- Clean navigation

- Easy to understand

- Suitable for a college final-year project demonstration

Use cards, progress bars, charts, icons and clear typography.

Include:

- Sidebar navigation on desktop

- Mobile navigation on smaller screens

- Loading states

- Empty states

- Error messages

- Success messages

- Skeleton loaders where appropriate

==================================================

18. SECURITY

==================================================

Important:

- Never expose API keys in frontend

- Use .env for secrets

- Validate user input

- Protect authenticated APIs

- Hash passwords

- Add proper error handling

- Do not expose database credentials

- Create .env.example with required variables

Example environment variables:

MONGODB_URI=

JWT_SECRET=

AI_API_KEY=

HEYGEN_API_KEY=

==================================================

19. DEMO DATA

==================================================

Create optional sample/demo data so that the application can be demonstrated easily.

Example topic:

Python Functions

Example quiz:

5 questions

Example result:

2/5

Example weak concepts:

Parameters

Return values

Example personalized recommendation:

"Review function parameters and watch your personalized explanation."

==================================================

20. IMPORTANT IMPLEMENTATION REQUIREMENT

==================================================

Build the application in a modular way so that I can later replace the AI provider or video provider without rewriting the entire application.

Create reusable components and services.

Create a clear README explaining:

- Project overview

- Features

- Tech stack

- Installation

- Environment variables

- MongoDB setup

- AI API setup

- AI video API setup

- How to run frontend

- How to run backend

After building, check the application for:

- Broken routes

- TypeScript errors

- API errors

- Authentication issues

- Database errors

- Missing environment variables

- Responsive design problems

Fix obvious errors before finishing.

The final application should feel like a real personalized AI learning platform rather than a simple CRUD project.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://ai-learner-buddy.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3b65e8e5-e171-4083-a0b3-e6b4711d92a2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
