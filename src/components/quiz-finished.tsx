
'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function QuizFinished() {
  return (
    <Card className="w-full max-w-3xl animate-in fade-in-50 duration-500 mx-auto">
      <CardHeader className="text-center pb-2">
        <CardTitle className="font-headline text-3xl font-semibold italic" style={{color: '#C9A15F', fontSize: '32px'}}>
          Gracias por completar el cuestionario del Índice Kairológico de Coherencia.
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 pt-6 px-8 pb-8 text-center text-primary font-headline text-lg">
        <p>
          Apreciamos el tiempo, la apertura y la atención que dedicaste a responder cada uno de los reactivos. La información compartida será procesada cuidadosamente para elaborar tu reporte correspondiente, con el propósito de ofrecerte una lectura clara, útil y profesional de tu momento actual.
        </p>
        <p>
          Tu reporte será preparado y enviado a la brevedad por el equipo responsable.
        </p>
        <p>
          Gracias nuevamente por participar en este proceso de reflexión, autoconocimiento y desarrollo consciente.
        </p>
      </CardContent>
    </Card>
  );
}
