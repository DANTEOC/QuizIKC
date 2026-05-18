# Build QuizIKC Project

Step-by-step workflow to install dependencies, compile, and build the project.

## Prerequisites

- Node.js >= v20 installed and available in PATH
- Working directory: project root (`QuizIKC/`)

## Steps

### 1. Install Dependencies
// turbo
```bash
npm install
```

### 2. TypeScript Typecheck
// turbo
```bash
npm run typecheck
```
*Fallback: If script is missing, use `npx -y tsc --noEmit`*

### 3. Build Production Bundle
// turbo
```bash
npm run build
```

## Notes

- The build may show Firebase warnings about `app/no-options` during static pre-rendering. This is expected and harmless — Firebase initializes correctly at runtime using the config fallback in `src/firebase/config.ts`.
- The `@react-email/components` package is required but was not in the original `package.json`. It has been added.
