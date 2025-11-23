import { Progress } from "@/components/ui/progress";

type QuizProgressProps = {
  currentQuestionNumber: number;
  totalQuestions: number;
};

export function QuizProgress({ currentQuestionNumber, totalQuestions }: QuizProgressProps) {
    const progress = (currentQuestionNumber / totalQuestions) * 100;
  
    return (
      <div className="w-full space-y-2">
        <div className="flex justify-between items-center text-sm font-medium text-primary">
          <p>Pregunta {currentQuestionNumber} de {totalQuestions}</p>
        </div>
        {/* Se restaura el color de fondo para asegurar la visibilidad en todos los navegadores */}
        <Progress value={progress} className="w-full h-3 bg-primary/20" />
        <p className="text-right text-lg font-bold text-primary font-body">{Math.round(progress)}%</p>
      </div>
    );
  }
