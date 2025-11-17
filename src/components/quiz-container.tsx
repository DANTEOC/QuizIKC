"use client";

import { useState, useMemo, useCallback } from 'react';
import { questions } from '@/lib/questions';
import type { Answers, UserInfo, Question } from '@/lib/types';
import { QuizProgress } from './quiz-progress';
import { QuestionCard } from './question-card';
import { QuizNavigation } from './quiz-navigation';
import { QuizSummary } from './quiz-summary';
import { UserInfoForm } from './user-info-form';
import { useToast } from "@/hooks/use-toast";
import { sendResults } from '@/ai/flows/send-results-flow';
import { categories } from '@/lib/categories';

export function QuizContainer() {
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [isFinished, setIsFinished] = useState(false);
  const { toast } = useToast();

  const handleUserInfoSubmit = (data: UserInfo) => {
    setUserInfo(data);
  };

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const progress = useMemo(() => (answeredCount / questions.length) * 100, [answeredCount, questions.length]);
  const allAnswered = useMemo(() => answeredCount === questions.length, [answeredCount, questions.length]);

  const answeredQuestionsMap = useMemo(() => {
    return Object.keys(answers).reduce((acc, qId) => {
      acc[Number(qId)] = true;
      return acc;
    }, {} as {[key: number]: boolean});
  }, [answers]);

  const handleAnswer = (questionId: number, answer: number) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };
  
  const handleNext = () => {
    const currentQuestion = questions[currentQuestionIndex];
    if (answers[currentQuestion.id] === undefined) {
      toast({
        title: "Respuesta requerida",
        description: "Por favor, selecciona una respuesta antes de continuar.",
        variant: "destructive",
      });
      return;
    }
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };
  
  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleJumpTo = (index: number) => {
    if(index >= 0 && index < questions.length) {
      setCurrentQuestionIndex(index);
    }
  };
  
  const handleFinish = useCallback(async () => {
    if (allAnswered && userInfo) {
      setIsFinished(true);
      try {
        await sendResults({
          userInfo,
          answers,
          questions,
          categories
        });
        toast({
          title: "Resultados enviados",
          description: "Hemos enviado tus resultados por correo electrónico.",
        });
      } catch (error) {
        console.error("Failed to send results:", error);
        toast({
          title: "Error",
          description: "No se pudieron enviar los resultados. Inténtalo de nuevo.",
          variant: "destructive",
        });
      }
    } else {
         toast({
            title: "Cuestionario incompleto",
            description: "Debes responder a todas las preguntas para finalizar.",
            variant: "destructive",
        });
    }
  }, [allAnswered, answers, userInfo, questions, categories, toast]);
  
  const handleRetake = () => {
    setAnswers({});
    setCurrentQuestionIndex(0);
    setIsFinished(false);
    setUserInfo(null);
  };

  if (!userInfo) {
    return <UserInfoForm onSubmit={handleUserInfoSubmit} />;
  }

  const currentQuestion = questions[currentQuestionIndex];

  if (isFinished) {
    return <QuizSummary answers={answers} onRetake={handleRetake} categories={categories} />;
  }

  return (
    <div className="w-full max-w-2xl flex flex-col gap-8">
      <div className="text-center">
        <h1 className="font-headline text-4xl font-semibold tracking-tight italic" style={{color: '#C9A15F', fontSize: '36px'}}>Diagnóstico de Coherencia</h1>
        <p className="mt-2 text-lg text-primary italic font-headline">Responde cada pregunta con un valor del 1 al 10.</p>
        <p className="mt-1 text-sm text-primary italic font-headline">1 = Totalmente en desacuerdo y 10 = Totalmente de acuerdo</p>
      </div>

      <QuizProgress
        progress={progress}
        answeredCount={answeredCount}
        totalQuestions={questions.length}
      />

      <QuestionCard
        key={currentQuestion.id}
        question={currentQuestion}
        currentAnswer={answers[currentQuestion.id]}
        onAnswer={(answer) => handleAnswer(currentQuestion.id, answer)}
      />

      <QuizNavigation
        onPrevious={handlePrevious}
        onNext={handleNext}
        onJumpTo={handleJumpTo}
        onFinish={handleFinish}
        currentIndex={currentQuestionIndex}
        totalQuestions={questions.length}
        answeredQuestions={answeredQuestionsMap}
        allAnswered={allAnswered}
      />
    </div>
  );
}