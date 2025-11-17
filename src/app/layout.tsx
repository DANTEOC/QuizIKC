import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { FirebaseClientProvider } from '@/firebase';

export const metadata: Metadata = {
  title: 'Diagnóstico de Coherencia',
  description: 'Un quiz para responder con números del 1 al 10.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;1,600&family=Lato:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased flex flex-col min-h-screen">
        <FirebaseClientProvider>
          <main className="flex-grow">
            {children}
          </main>
          <Toaster />
          <footer className="text-center p-4 mt-auto text-xs text-muted-foreground">
            © 2025 Brújula Kairológica. Todos los derechos reservados.
          </footer>
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
