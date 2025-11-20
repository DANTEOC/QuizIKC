'use client';
import { QuizContainer } from '@/components/quiz-container';

export default function QuizPage() {
  return (
    <main className="min-h-screen w-full bg-background text-foreground flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
      <QuizContainer />
    </main>
  );
}
