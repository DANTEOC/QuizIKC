
"use client";

import { useState, useMemo, useCallback, useEffect } from 'react';
import { questions } from '@/lib/questions';
import type { Answers, UserInfo, QuizResult, CategoryScore } from '@/lib/types';
import { QuizProgress } from './quiz-progress';
import { QuestionCard } from './question-card';
import { QuizNavigation } from './quiz-navigation';
import { QuizSummary } from './quiz-summary';
import { UserInfoForm } from './user-info-form';
import { useToast } from "@/hooks/use-toast";
import { sendResults } from '@/ai/flows/send-results-flow';
import { categories } from '@/lib/categories';
import { useFirebase, useUser, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, doc, getDoc, updateDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { Button } from './ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/card';

export function QuizContainer() {
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [isFinished, setIsFinished] = useState(false);
  const { toast } = useToast();
  const { firestore, auth } = useFirebase();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isUpgrading, setIsUpgrading] = useState(false);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    const checkUserRole = async () => {
      if (user && firestore) {
        const userDocRef = doc(firestore, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          setUserRole(userDoc.data().role);
        } else {
          setUserRole('user'); // Default role if doc doesn't exist
        }
      }
    };
    checkUserRole();
  }, [user, firestore]);

  const handleSimulatePayment = async () => {
    if (!user || !firestore) return;
    setIsUpgrading(true);
    const userDocRef = doc(firestore, 'users', user.uid);
    try {
        await updateDoc(userDocRef, { role: 'paid' });
        setUserRole('paid');
        toast({
            title: '¡Pago Exitoso!',
            description: 'Tu cuenta ha sido actualizada. Ahora tienes acceso al diagnóstico.',
        });
    } catch (error) {
        console.error("Error updating role:", error);
        toast({
            title: 'Error en el Pago',
            description: 'No se pudo actualizar tu cuenta. Por favor, intenta de nuevo.',
            variant: 'destructive',
        });
    } finally {
        setIsUpgrading(false);
    }
  };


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

  const handleNext = useCallback(() => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  }, [currentQuestionIndex]);

  const handleAnswer = useCallback((questionId: number, answer: number) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
    
    setTimeout(() => {
      handleNext();
    }, 1000);
  }, [handleNext]);
  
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
    if (allAnswered && userInfo && user && firestore) {
      setIsFinished(true);

      const categoryScores: CategoryScore[] = categories.map(category => {
        const score = category.questions.reduce((sum, qId) => {
          return sum + (answers[qId] || 0);
        }, 0);
        return { name: category.name, score };
      });
      const totalScore = categoryScores.reduce((sum, item) => sum + item.score, 0);
      
      const quizResult: Omit<QuizResult, 'id'> = {
        userId: user.uid,
        userInfo,
        answers,
        categoryScores,
        totalScore,
        createdAt: new Date(),
      };

      try {
        const resultsCollection = collection(firestore, 'quizResults');
        addDocumentNonBlocking(resultsCollection, quizResult);

        await sendResults({
          userInfo,
          answers,
          questions,
          categories
        });

        toast({
          title: "Resultados guardados y enviados",
          description: "Hemos guardado y enviado tus resultados por correo electrónico.",
        });

      } catch (error) {
        console.error("Failed to save or send results:", error);
        toast({
          title: "Error",
          description: "No se pudieron guardar o enviar los resultados. Inténtalo de nuevo.",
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
  }, [allAnswered, answers, userInfo, toast, firestore, user]);
  
  const handleRetake = () => {
    setAnswers({});
    setCurrentQuestionIndex(0);
    setIsFinished(false);
    setUserInfo(null);
  };

  if (isUserLoading || userRole === null) {
    return <div className="flex items-center justify-center min-h-screen">Cargando...</div>;
  }

  if (userRole !== 'paid') {
    return (
        <div className="text-center p-8">
            <Card className="w-full max-w-md mx-auto">
                <CardHeader>
                    <CardTitle className="font-headline text-2xl" style={{color: '#C9A15F'}}>Acceso al Diagnóstico</CardTitle>
                    <CardDescription className="font-body text-primary">
                        Realiza el pago para obtener acceso inmediato al diagnóstico.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="font-body">Al completar el pago, tu cuenta se actualizará automáticamente y podrás comenzar.</p>
                    <Button onClick={handleSimulatePayment} disabled={isUpgrading}>
                      {isUpgrading ? 'Procesando Pago...' : 'Realizar Pago (Simulación)'}
                    </Button>
                    <Button variant="outline" onClick={() => auth.signOut()}>Cerrar Sesión</Button>
                </CardContent>
            </Card>
        </div>
    );
  }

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
        onNext={() => {}}
        onJumpTo={handleJumpTo}
        onFinish={handleFinish}
        currentIndex={currentQuestionIndex}
        totalQuestions={questions.length}
        answeredQuestions={answeredQuestionsMap}
        allAnswered={allAnswered}
        showNext={false}
      />
    </div>
  );
}
