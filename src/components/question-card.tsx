import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { Question } from "@/lib/types";
import { cn } from "@/lib/utils";

type QuestionCardProps = {
  question: Question;
  currentAnswer?: number;
  onAnswerSelect: (answer: number) => void;
  totalQuestions: number;
};

export function QuestionCard({ question, currentAnswer, onAnswerSelect, totalQuestions }: QuestionCardProps) {
  const answerOptions = Array.from({ length: 10 }, (_, i) => i + 1);

  const handleSelect = (value: string) => {
    const answer = parseInt(value);
    onAnswerSelect(answer);
  };

  return (
    <Card className="w-full animate-in fade-in-50 duration-500">
      <CardHeader>
        <CardDescription className="font-headline italic text-primary">Pregunta {question.id} de {totalQuestions}</CardDescription>
        <CardTitle className="font-headline text-12pt leading-snug">{question.text}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-center gap-2 sm:gap-4 py-4">
          <span className="text-xs text-muted-foreground text-center flex-shrink-0">Totalmente en<br/>desacuerdo</span>
          <RadioGroup
            key={question.id} // This forces the component to remount when the question changes.
            value={currentAnswer?.toString()}
            onValueChange={handleSelect}
            className="flex flex-nowrap justify-center gap-1 sm:gap-2"
            aria-label={`Puntuación para la pregunta ${question.id}`}
          >
            {answerOptions.map((option) => (
              <div key={option} className="flex flex-col items-center space-y-2">
                <RadioGroupItem
                  value={option.toString()}
                  id={`q${question.id}-o${option}`}
                  className="sr-only"
                />
                <Label
                  htmlFor={`q${question.id}-o${option}`}
                  className={cn(
                    "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-2 border-border text-base font-bold transition-all",
                    "hover:bg-accent/80",
                    currentAnswer === option
                      ? "bg-accent text-accent-foreground border-accent"
                      : "bg-card"
                  )}
                >
                  {option}
                </Label>
              </div>
            ))}
          </RadioGroup>
          <span className="text-xs text-muted-foreground text-center flex-shrink-0">Totalmente de<br/>acuerdo</span>
        </div>
        <p className="text-center text-sm text-muted-foreground mt-4">Selecciona un número del 1 al 10.</p>
      </CardContent>
    </Card>
  );
}
