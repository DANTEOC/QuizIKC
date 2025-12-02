
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Send } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import { Label } from "./ui/label";

type QuizFinalStepProps = {
  totalScore: number;
  isLoading: boolean;
  onSubmit: (inquietudes: string) => void;
};

export function QuizFinalStep({ totalScore, isLoading, onSubmit }: QuizFinalStepProps) {
  const [inquietudes, setInquietudes] = useState('');

  const handleSubmit = () => {
    onSubmit(inquietudes);
  };

  return (
    <Card className="w-full max-w-2xl animate-in fade-in-50 duration-500">
      <CardHeader className="text-center">
        <CardTitle className="font-headline text-3xl font-semibold italic" style={{color: '#C9A15F', fontSize: '36px'}}>¡Casi terminamos!</CardTitle>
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
        
        <div className="space-y-4">
          <Label htmlFor="inquietudes" className="text-lg text-primary font-headline text-center block">¿Hay algo más que te gustaría compartir?</Label>
          <Textarea
            id="inquietudes"
            placeholder="Escribe aquí tus pensamientos, inquietudes o cualquier detalle adicional que consideres importante (opcional)..."
            value={inquietudes}
            onChange={(e) => setInquietudes(e.target.value)}
            className="min-h-[120px]"
            disabled={isLoading}
          />
        </div>

        <div className="mt-8 flex flex-col items-center gap-4">
          <Button size="lg" className="scale-110" onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Enviando...
              </>
            ) : (
              <>
                <Send className="mr-2 h-5 w-5" />
                Finalizar y Enviar
              </>
            )}
          </Button>
          <p className="text-center text-xs text-muted-foreground mt-2">
            Al hacer clic, tus resultados y comentarios serán enviados.
          </p>
        </div>

      </CardContent>
    </Card>
  );
}
