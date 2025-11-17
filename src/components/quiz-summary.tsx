import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Question, Answers } from "@/lib/types";
import { RefreshCw } from "lucide-react";

type QuizSummaryProps = {
  questions: Question[];
  answers: Answers;
  onRetake: () => void;
};

export function QuizSummary({ questions, answers, onRetake }: QuizSummaryProps) {
  return (
    <Card className="w-full max-w-2xl animate-in fade-in-50 duration-500">
      <CardHeader className="text-center">
        <CardTitle className="font-headline text-3xl">¡Quiz Completado!</CardTitle>
        <CardDescription>Aquí está el resumen de tus respuestas.</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[50vh] border rounded-md p-4 bg-background/50">
          <div className="space-y-4">
            {questions.map((question) => (
              <div key={question.id} className="flex justify-between items-center p-3 bg-card rounded-lg shadow-sm">
                <p className="text-sm text-foreground/80 flex-1 pr-4">{question.id}. {question.text}</p>
                <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-lg">
                  {answers[question.id] ?? '–'}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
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
