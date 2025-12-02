
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "lucide-react";
import type { UserInfo } from "@/lib/types";

type QuizFinishedProps = {
  userInfo: UserInfo | null;
};

export function QuizFinished({ userInfo }: QuizFinishedProps) {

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

  return (
    <Card className="w-full max-w-2xl animate-in fade-in-50 duration-500">
      <CardHeader className="text-center">
        <CardTitle className="font-headline text-3xl font-semibold italic" style={{color: '#C9A15F', fontSize: '36px'}}>¡Gracias por completar el diagnóstico!</CardTitle>
        <CardDescription className="text-primary font-headline italic">Tus resultados han sido enviados.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="text-center">
          <p className="text-lg text-primary font-headline">Hemos enviado a tu correo los siguientes pasos.</p>
        </div>
        
        <div className="mt-8 flex flex-col items-center gap-4">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" className="scale-110" onClick={handleRedirect}>
                <Calendar className="mr-2 h-5 w-5" />
                Ver Siguiente Paso
              </Button>
          </div>
          <p className="text-center text-xs text-muted-foreground mt-4">
            Si no ves nuestro correo, revisa tu carpeta de spam o promociones.
          </p>
        </div>

      </CardContent>
    </Card>
  );
}
