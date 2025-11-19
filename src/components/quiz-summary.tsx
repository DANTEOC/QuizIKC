import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCw, Calendar } from "lucide-react";
import Link from 'next/link';

type QuizSummaryProps = {
  totalScore: number;
  onRetake: () => void;
};

export function QuizSummary({ totalScore, onRetake }: QuizSummaryProps) {
  return (
    <Card className="w-full max-w-2xl animate-in fade-in-50 duration-500">
      <CardHeader className="text-center">
        <CardTitle className="font-headline text-3xl font-semibold italic" style={{color: '#C9A15F', fontSize: '36px'}}>Gracias</CardTitle>
        <CardDescription className="text-primary font-headline italic">Este es el resumen de tus resultados.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="text-center">
          <p className="text-lg text-primary font-headline">Puntuación Final</p>
          <div className="flex justify-center items-center my-4">
            <div className="flex h-32 w-32 items-center justify-center rounded-full bg-accent text-accent-foreground font-bold text-5xl">
              {totalScore}
            </div>
          </div>
        </div>
        
        <div className="mt-8 flex flex-col items-center gap-4">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" variant="outline" onClick={onRetake}>
                <RefreshCw className="mr-2 h-5 w-5" />
                Volver a empezar
              </Button>
              <Link href="https://tidycal.com/javierdelagarza/cita" target="_blank" rel="noopener noreferrer">
                <Button size="lg" className="scale-110">
                  <Calendar className="mr-2 h-5 w-5" />
                  Agendar mi cita con Javier de la Garza
                </Button>
              </Link>
          </div>
          <p className="text-center text-xs text-muted-foreground mt-4">
            Estas instrucciones te llegarán a tu email para que puedas Agendar más adelante.
          </p>
        </div>

      </CardContent>
    </Card>
  );
}
