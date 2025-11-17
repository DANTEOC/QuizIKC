"use client";

import { useState, useMemo } from 'react';
import { questions } from '@/lib/questions';
import type { Answers } from '@/lib/types';
import { QuizProgress } from './quiz-progress';
import { QuestionCard } from './question-card';
import { QuizNavigation } from './quiz-navigation';
import { QuizSummary } from './quiz-summary';

export function QuizContainer() {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [isFinished, setIsFinished] = useState(false);

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const progress = useMemo(() => (answeredCount / questions.length) * 100, [answeredCount]);
  const allAnswered = useMemo(() => answeredCount === questions.length, [answeredCount]);

  const answeredQuestionsMap = useMemo(() => {
    return Object.keys(answers).reduce((acc, qId) => {
      acc[Number(qId)] = true;
      return acc;
    }, {} as {[key: number]: boolean});
  }, [answers]);

  const handleAnswer = (questionId: number, answer: number) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
    if (currentQuestionIndex < questions.length - 1) {
        setTimeout(() => {
            setCurrentQuestionIndex(prev => prev + 1);
        }, 300);
    }
  };

  const handleNext = () => {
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
  
  const handleFinish = () => {
    if (allAnswered) {
      setIsFinished(true);
    }
  };
  
  const handleRetake = () => {
    setAnswers({});
    setCurrentQuestionIndex(0);
    setIsFinished(false);
  };

  const currentQuestion = questions[currentQuestionIndex];

  if (isFinished) {
    return <QuizSummary answers={answers} onRetake={handleRetake} />;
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
