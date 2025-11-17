import { Progress } from "@/components/ui/progress";

type QuizProgressProps = {
  progress: number;
  answeredCount: number;
  totalQuestions: number;
};

export function QuizProgress({ progress, answeredCount, totalQuestions }: QuizProgressProps) {
  return (
    <div className="w-full space-y-2">
      <div className="flex justify-between items-center text-sm font-medium text-primary">
        <p>Progreso</p>
        <p className="font-headline">{answeredCount} de {totalQuestions} respondidas</p>
      </div>
      <Progress value={progress} className="w-full h-3 bg-primary/20" />
      <p className="text-right text-lg font-bold text-primary font-headline">{Math.round(progress)}%</p>
    </div>
  );
}
