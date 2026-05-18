# Preview QuizIKC Project

Step-by-step workflow to start the development preview server and test the project.

## Prerequisites

- Node.js >= v20 installed and available in PATH
- Dependencies installed (`npm install`)
- Working directory: project root (`QuizIKC/`)

## Steps

### 1. Start Development Server
```bash
npm run dev
```
This starts the Next.js dev server on **port 9002** (`http://localhost:9002`).

### 2. Test the App

The app requires `nombre` and `email` query parameters. Open:
```
http://localhost:9002/?nombre=Test&email=test@example.com
```

### 3. Verify

1. The welcome form should display with fields for Ciudad, País, Género, and Rango de edad.
2. After filling the form and clicking "Comenzar Quiz", the quiz should load with 80 questions.
3. Each question shows a 1-to-10 scale with radio buttons.
4. Progress bar should update as questions are answered.

## Notes

- Without query parameters (`nombre`, `email`), the app shows a validation error page.
- The dev server runs on port 9002 as configured in `package.json`.
- Firebase Firestore is used as the backend — ensure the Firebase project `studio-8252597378-40218` is accessible.
