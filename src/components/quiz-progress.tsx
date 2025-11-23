import { Progress } from "@/components/ui/progress";

type QuizProgressProps = {
  currentQuestionNumber: number;
  totalQuestions: number;
  value: number;
};

export function QuizProgress({ currentQuestionNumber, totalQuestions, value }: QuizProgressProps) {
    return (
      <div className="w-full space-y-2">
        <div className="flex justify-between items-center text-sm font-medium text-primary">
          <p>Pregunta {currentQuestionNumber} de {totalQuestions}</p>
        </div>
        <Progress value={value} className="w-full h-3 bg-primary/20" />
        <p className="text-right text-lg font-bold text-primary font-body">{Math.round(value)}%</p>
      </div>
    );
  }
