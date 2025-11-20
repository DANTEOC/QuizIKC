'use client';

import { Suspense } from 'react';
import { WelcomeContent } from '@/components/welcome-content';

export default function WelcomePage() {
  return (
    <main className="min-h-screen w-full bg-background text-foreground flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
      <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Cargando...</div>}>
        <WelcomeContent />
      </Suspense>
    </main>
  );
}
