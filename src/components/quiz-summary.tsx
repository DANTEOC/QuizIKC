
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Loader2 } from "lucide-react";
import type { UserInfo } from "@/lib/types";

type QuizSummaryProps = {
  totalScore: number;
  isLoading: boolean;
  userInfo: UserInfo | null;
};

export function QuizSummary({ totalScore, isLoading, userInfo }: QuizSummaryProps) {

  const handleRedirect = () => {
    const baseUrl = 'https://www.javierdelagarza.online/diagnosticorecibido';
    const params = new URLSearchParams();
    if (userInfo) {
      params.append('nombre', userInfo.nombre);
      params.append('email', userInfo.email);
      params.append('ciudad', userInfo.ciudad);
      params.append('pais', userInfo.pais);
      params.append('genero', userInfo.genero);
      params.append('rangoEdad', userInfo.rangoEdad);
    }
    
    const finalUrl = `${baseUrl}?${params.toString()}`;
    window.location.href = finalUrl;
  };

  if (isLoading) {
    return (
        <div className="flex flex-col items-center justify-center min-h-screen text-center gap-4">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
            <p className="font-headline text-xl">Estamos guardando tus resultados y preparando tu reporte...</p>
            <p>Gracias por tu paciencia.</p>
        </div>
    );
  }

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
              <Button size="lg" className="scale-110" onClick={handleRedirect}>
                <Calendar className="mr-2 h-5 w-5" />
                Finalizar y Ver Siguiente Paso
              </Button>
          </div>
          <p className="text-center text-xs text-muted-foreground mt-4">
            Estas instrucciones también llegarán a tu email para que puedas agendar más adelante.
          </p>
        </div>

      </CardContent>
    </Card>
  );
}
