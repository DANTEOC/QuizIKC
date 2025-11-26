
'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { QuizContainer } from '@/components/quiz-container';

function QuizPageContent() {
  const searchParams = useSearchParams();
  const nombre = searchParams.get('nombre');
  const email = searchParams.get('email');

  return (
    <main className="min-h-screen w-full bg-background text-foreground flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
      <QuizContainer initialUserInfo={{ nombre, email }} />
    </main>
  );
}

export default function QuizPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Cargando...</div>}>
      <QuizPageContent />
    </Suspense>
  );
}
