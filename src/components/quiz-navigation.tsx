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

      <div className={cn("flex", { "opacity-0 invisible": !showFinishButton })}>
          <TooltipProvider>
              <Tooltip delayDuration={0}>
                  <TooltipTrigger asChild>
                      {/* The wrapping div is necessary for the tooltip to work when the button is disabled */}
                      <div tabIndex={0}> 
                          <Button
                              size="lg"
                              onClick={onFinish}
                              disabled={!allAnswered || isLoading}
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
                  {isLastQuestion && !allAnswered && (
                      <TooltipContent>
                          <p>Debes responder a todas las preguntas para finalizar.</p>
                      </TooltipContent>
                  )}
              </Tooltip>
          </TooltipProvider>
      </div>
    </div>
  );
}
