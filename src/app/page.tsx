'use client';
import { Suspense } from 'react';
import { QuizContainer } from '@/components/quiz-container';

// This new component will contain the logic that depends on useSearchParams
function QuizPageContent() {
  return <QuizContainer />;
}

export default function QuizPage() {
  return (
    <main className="min-h-screen w-full bg-background text-foreground flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
      <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Cargando...</div>}>
        <QuizPageContent />
      </Suspense>
    </main>
  );
}
