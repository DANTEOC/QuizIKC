import { ArrowLeft, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type QuizNavigationProps = {
  onPrevious: () => void;
  onFinish: () => void;
  currentIndex: number;
  totalQuestions: number;
  allAnswered: boolean;
};

export function QuizNavigation({
  onPrevious,
  onFinish,
  currentIndex,
  totalQuestions,
  allAnswered,
}: QuizNavigationProps) {
  const isLastQuestion = currentIndex === totalQuestions - 1;

  return (
    <div className="w-full flex items-center justify-between gap-2 mt-6">
      <Button
        variant="outline"
        size="lg"
        onClick={onPrevious}
        disabled={currentIndex === 0}
        aria-label="Pregunta anterior"
      >
        <ArrowLeft className="mr-2 h-5 w-5" />
        Anterior
      </Button>

      <div className={cn("flex", { "opacity-0 invisible": !isLastQuestion })}>
        <TooltipProvider>
          <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                  <div tabIndex={0}>
                      <Button
                          size="lg"
                          onClick={onFinish}
                          disabled={!allAnswered}
                          aria-label="Finalizar"
                          >
                          Finalizar
                          <CheckCircle className="ml-2 h-5 w-5" />
                      </Button>
                  </div>
              </TooltipTrigger>
              { isLastQuestion && !allAnswered &&
              <TooltipContent>
                  <p>Debes responder a todas las preguntas para finalizar.</p>
              </TooltipContent>
              }
          </Tooltip>
      </TooltipProvider>
      </div>

    </div>
  );
}
