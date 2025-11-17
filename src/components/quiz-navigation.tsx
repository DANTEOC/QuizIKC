import { ArrowLeft, ArrowRight, CheckCircle, Grip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type QuizNavigationProps = {
  onPrevious: () => void;
  onNext: () => void;
  onJumpTo: (index: number) => void;
  onFinish: () => void;
  currentIndex: number;
  totalQuestions: number;
  answeredQuestions: { [key: number]: boolean };
  allAnswered: boolean;
  showNext?: boolean;
};

export function QuizNavigation({
  onPrevious,
  onNext,
  onJumpTo,
  onFinish,
  currentIndex,
  totalQuestions,
  answeredQuestions,
  allAnswered,
  showNext = true,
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

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="secondary" size="icon" className="h-12 w-12" aria-label="Saltar a pregunta">
            <Grip className="h-6 w-6" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80">
          <p className="text-sm font-medium mb-4 text-center">Saltar a una pregunta</p>
          <ScrollArea className="h-64">
            <div className="grid grid-cols-6 gap-2 p-1">
              {Array.from({ length: totalQuestions }, (_, i) => (
                <Button
                  key={i}
                  variant={currentIndex === i ? "default" : "outline"}
                  size="icon"
                  className="relative"
                  onClick={() => onJumpTo(i)}
                >
                  {i + 1}
                  {answeredQuestions[i + 1] && (
                     <div className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-background flex items-center justify-center">
                        <CheckCircle className="h-3.5 w-3.5 text-primary" />
                    </div>
                  )}
                </Button>
              ))}
            </div>
          </ScrollArea>
        </PopoverContent>
      </Popover>

      
      <div className={cn("flex", { "opacity-0": !isLastQuestion })}>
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
