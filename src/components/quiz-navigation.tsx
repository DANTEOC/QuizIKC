import { ArrowLeft, CheckCircle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type QuizNavigationProps = {
  onPrevious: () => void;
  onFinish: () => void;
  currentIndex: number;
  totalQuestions: number;
  allAnswered: boolean;
  isLoading: boolean;
};

export function QuizNavigation({
  onPrevious,
  onFinish,
  currentIndex,
  totalQuestions,
  allAnswered,
  isLoading,
}: QuizNavigationProps) {
  const isLastQuestion = currentIndex === totalQuestions - 1;

  // The finish button is only visible when on the last question AND all questions have been answered.
  const showFinishButton = isLastQuestion && allAnswered;

  return (
    <div className="w-full flex items-center justify-between gap-2 mt-6">
      <Button
        variant="outline"
        size="lg"
        onClick={onPrevious}
        disabled={currentIndex === 0 || isLoading}
        aria-label="Pregunta anterior"
      >
        <ArrowLeft className="mr-2 h-5 w-5" />
        Anterior
      </Button>

      {/* This div and its content will only be rendered if showFinishButton is true */}
      <div className={cn("flex", { "opacity-0 invisible": !showFinishButton })}>
        <TooltipProvider>
          <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                  <div tabIndex={0}>
                      <Button
                          size="lg"
                          onClick={onFinish}
                          disabled={!allAnswered || isLoading} // This check is now slightly redundant but safe
                          aria-label="Finalizar"
                          >
                          {isLoading ? (
                            <>
                              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                              Finalizando...
                            </>
                          ) : (
                            <>
                              Finalizar
                              <CheckCircle className="ml-2 h-5 w-5" />
                            </>
                          )}
                      </Button>
                  </div>
              </TooltipTrigger>
              {/* This tooltip is now less likely to show, but kept for edge cases */}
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
