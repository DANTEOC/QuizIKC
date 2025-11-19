import { Progress } from "@/components/ui/progress";

type QuizProgressProps = {
  progress: number;
  answeredCount: number;
  totalQuestions: number;
  currentQuestionNumber: number;
};

export function QuizProgress({ progress, answeredCount, totalQuestions, currentQuestionNumber }: QuizProgressProps) {
  const displayAnsweredCount = Math.min(answeredCount, currentQuestionNumber);

  return (
    <div className="w-full space-y-2">
      <div className="flex justify-between items-center text-sm font-medium text-primary">
        <p>Pregunta {currentQuestionNumber} de {totalQuestions}</p>
        <p className="font-body">{displayAnsweredCount} de {totalQuestions} respondidas</p>
      </div>
      <Progress value={progress} className="w-full h-3 bg-primary/20" />
      <p className="text-right text-lg font-bold text-primary font-body">{Math.round(progress)}%</p>
    </div>
  );
}
