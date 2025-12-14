
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle } from "lucide-react";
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
    }
    
    const finalUrl = `${baseUrl}?${params.toString()}`;
    window.location.href = finalUrl;
  };

  return (
    <Card className="w-full max-w-2xl animate-in fade-in-50 duration-500">
      <CardHeader className="text-center">
        <CardTitle className="font-headline text-3xl font-semibold italic" style={{color: '#C9A15F', fontSize: '36px'}}>¡Gracias por completar el diagnóstico!</CardTitle>
        <CardDescription className="text-primary font-headline italic">Hemos recibido tus respuestas y te contactaremos pronto.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="text-center">
          <p className="text-lg text-primary font-headline">Hemos enviado a tu correo los siguientes pasos.</p>
           <p className="text-sm text-muted-foreground mt-2">Si no lo encuentras, revisa tu carpeta de spam.</p>
        </div>
        
        <div className="mt-8 flex flex-col items-center gap-4">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" className="scale-110" onClick={handleRedirect}>
                <CheckCircle className="mr-2 h-5 w-5" />
                Ver Siguiente Paso
              </Button>
          </div>
        </div>

      </CardContent>
    </Card>
  );
}
