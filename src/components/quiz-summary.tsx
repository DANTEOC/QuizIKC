import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Answers } from "@/lib/types";
import { RefreshCw } from "lucide-react";

type QuizSummaryProps = {
  answers: Answers;
  onRetake: () => void;
};

export function QuizSummary({ answers, onRetake }: QuizSummaryProps) {
  const totalScore = Object.values(answers).reduce((sum, answer) => sum + answer, 0);

  return (
    <Card className="w-full max-w-2xl animate-in fade-in-50 duration-500">
      <CardHeader className="text-center">
        <CardTitle className="font-headline text-3xl font-semibold" style={{color: '#C9A15F', fontSize: '36px'}}>Gracias</CardTitle>
        <CardDescription>Este es el total de la suma de tus selecciones.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex justify-center items-center my-8">
          <div className="flex h-32 w-32 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-5xl">
            {totalScore}
          </div>
        </div>
        <div className="mt-6 flex justify-center">
          <Button size="lg" onClick={onRetake}>
            <RefreshCw className="mr-2 h-5 w-5" />
            Volver a empezar
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
