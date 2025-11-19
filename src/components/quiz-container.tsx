
"use client";

import { useState, useMemo, useCallback, useEffect } from 'react';
import { questions } from '@/lib/questions';
import type { Answers, UserInfo, QuizResult, UserProfile } from '@/lib/types';
import { QuizProgress } from './quiz-progress';
import { QuestionCard } from './question-card';
import { QuizNavigation } from './quiz-navigation';
import { QuizSummary } from './quiz-summary';
import { useToast } from "@/hooks/use-toast";
import { sendResults } from '@/ai/flows/send-results-flow';
import { useFirebase, useUser, addDocumentNonBlocking } from '@/firebase';
import { collection, doc, getDoc, updateDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { Button } from './ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from './ui/card';

export function QuizContainer() {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [isFinished, setIsFinished] = useState(false);
  const { toast } = useToast();
  const { firestore, auth } = useFirebase();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isUpgrading, setIsUpgrading] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState(true);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  useEffect(() => {
    const fetchUserProfile = async () => {
      if (user && firestore) {
        setIsProfileLoading(true);
        const userDocRef = doc(firestore, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          setUserProfile(userDoc.data() as UserProfile);
        } else {
          // This case might happen if the doc creation failed after registration
          setUserProfile({ email: user.email!, role: 'user' });
        }
        setIsProfileLoading(false);
      } else if (!isUserLoading) {
        setIsProfileLoading(false);
      }
    };
    fetchUserProfile();
  }, [user, firestore, isUserLoading]);

  const handleSimulatePayment = async () => {
    if (!user || !firestore) return;
    setIsUpgrading(true);
    const userDocRef = doc(firestore, 'users', user.uid);
    try {
        await updateDoc(userDocRef, { role: 'paid' });
        // Optimistically update the local state
        setUserProfile(prev => prev ? { ...prev, role: 'paid' } : null);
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

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const progress = useMemo(() => ((currentQuestionIndex + 1) / questions.length) * 100, [currentQuestionIndex, questions.length]);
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
    const isSameAnswer = answers[questionId] === answer;
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
    
    // Only advance if it's not the same answer being re-selected,
    // or to keep the flow moving, we can always advance.
    // Let's always advance for a better UX.
    setTimeout(() => {
      handleNext();
    }, 500); // Reduced delay for a snappier feel
  }, [handleNext, answers]);
  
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
    if (allAnswered && userProfile && user && firestore) {
      setIsFinished(true);

      const userInfo: UserInfo = {
        firstName: userProfile.firstName || '',
        lastName: userProfile.lastName || '',
        whatsapp: userProfile.whatsapp || '',
        email: userProfile.email,
      };
      
      const totalScore = Object.values(answers).reduce((sum, answer) => sum + answer, 0);
      
      const quizResult: Omit<QuizResult, 'id'> = {
        userId: user.uid,
        userInfo,
        answers,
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
          totalScore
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
  }, [allAnswered, answers, userProfile, toast, firestore, user]);
  
  const handleRetake = () => {
    setAnswers({});
    setCurrentQuestionIndex(0);
    setIsFinished(false);
  };

  if (isUserLoading || isProfileLoading) {
    return <div className="flex items-center justify-center min-h-screen">Cargando...</div>;
  }

  if (userProfile?.role !== 'paid') {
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
                    <Button onClick={handleSimulatePayment} disabled={isUpgrading} className="bg-[#0070BA] hover:bg-[#005ea6] text-white font-bold py-2 px-4 rounded-lg shadow-md w-full">
                      {isUpgrading ? 'Procesando Pago...' : 'Pagar con PayPal (Simulación)'}
                    </Button>
                    <Button variant="outline" onClick={() => auth.signOut()}>Cerrar Sesión</Button>
                </CardContent>
            </Card>
        </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  if (isFinished) {
    const totalScore = Object.values(answers).reduce((sum, answer) => sum + answer, 0);
    return <QuizSummary totalScore={totalScore} onRetake={handleRetake} />;
  }

  return (
    <div className="w-full max-w-2xl flex flex-col gap-8">
      <div className="text-center">
        <h1 className="font-headline text-4xl font-semibold tracking-tight italic" style={{color: '#C9A15F', fontSize: '36px'}}>Índice Kairológico de Coherencia</h1>
        <p className="mt-2 text-lg text-primary italic font-headline">Responde cada pregunta con un valor del 1 al 10.</p>
        <p className="mt-1 text-sm text-primary italic font-headline">1 = Totalmente en desacuerdo y 10 = Totalmente de acuerdo</p>
      </div>

      <QuizProgress
        progress={progress}
        answeredCount={answeredCount}
        totalQuestions={questions.length}
        currentQuestionNumber={currentQuestionIndex + 1}
      />

      <QuestionCard
        key={currentQuestion.id}
        question={currentQuestion}
        currentAnswer={answers[currentQuestion.id]}
        onAnswer={(answer) => handleAnswer(currentQuestion.id, answer)}
        totalQuestions={questions.length}
      />

      <QuizNavigation
        onPrevious={handlePrevious}
        onFinish={handleFinish}
        currentIndex={currentQuestionIndex}
        totalQuestions={questions.length}
        allAnswered={allAnswered}
      />
    </div>
  );
}
