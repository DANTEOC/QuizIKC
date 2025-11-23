import { QuizContainer } from '@/components/quiz-container';

// Esta página ahora es un Server Component.
// Recibe los searchParams directamente del servidor.
export default function QuizPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | string[] | undefined };
}) {
  // Extraemos nombre y email de los searchParams
  const nombre = searchParams?.nombre as string | undefined;
  const email = searchParams?.email as string | undefined;

  return (
    <main className="min-h-screen w-full bg-background text-foreground flex flex-col items-center justify-center p-4 sm:p-6 md:p-8">
      {/* Pasamos nombre y email como props al QuizContainer */}
      <QuizContainer nombre={nombre} email={email} />
    </main>
  );
}
