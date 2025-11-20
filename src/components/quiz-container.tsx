"use client";

import { useState, useMemo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { questions } from '@/lib/questions';
import type { Answers, UserInfo, QuizResult, UserProfile } from '@/lib/types';
import { QuizProgress } from './quiz-progress';
import { QuestionCard } from './question-card';
import { QuizNavigation } from './quiz-navigation';
import { QuizSummary } from './quiz-summary';
import { useToast } from "@/hooks/use-toast";
import { sendResults } from '@/ai/flows/send-results-flow';
import { useFirebase } from '@/firebase';
import { collection, query, where, getDocs, doc, writeBatch, DocumentReference, serverTimestamp } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export function QuizContainer() {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [isFinished, setIsFinished] = useState(false);
  const { toast } = useToast();
  const { firestore } = useFirebase();
  const searchParams = useSearchParams();

  const [isLoading, setIsLoading] = useState(false);

  const userInfo: UserInfo = useMemo(() => ({
    nombre: searchParams.get('nombre') || 'Participante de Prueba',
    email: searchParams.get('email') || 'test@example.com',
  }), [searchParams]);

  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const progress = useMemo(() => ((currentQuestionIndex + 1) / questions.length) * 100, [currentQuestionIndex]);
  const allAnswered = useMemo(() => answeredCount === questions.length, [answeredCount]);

  const handleNext = useCallback(() => {
    if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex(prev => prev + 1);
    }
  }, [currentQuestionIndex]);

  const handleAnswerSelect = (questionId: number, answer: number) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
    setTimeout(() => {
      // Only auto-advance if it's not the last question
      if (currentQuestionIndex < questions.length - 1) {
        handleNext();
      }
    }, 150);
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };
  
  const handleFinish = useCallback(async () => {
    if (!allAnswered) {
      toast({
        title: "Cuestionario incompleto",
        description: "Debes responder a todas las preguntas para finalizar.",
        variant: "destructive",
      });
      return;
    }
    
    if (!userInfo.email) {
       toast({
        title: "Información de usuario incompleta",
        description: "No se encontró el email del usuario. No se puede guardar el resultado.",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);

    try {
      const totalScore = Object.values(answers).reduce((sum, answer) => sum + answer, 0);

      // 1. Find or create user profile
      const usersRef = collection(firestore, 'users');
      const q = query(usersRef, where('email', '==', userInfo.email));
      const querySnapshot = await getDocs(q);
      
      let userDocRef: DocumentReference;
      const batch = writeBatch(firestore);

      if (querySnapshot.empty) {
        // Create new user
        userDocRef = doc(usersRef); // Create a new doc with a random ID
        const newUserProfile: UserProfile = {
          email: userInfo.email,
          nombre: userInfo.nombre,
          quizAttempts: 1,
        };
        batch.set(userDocRef, newUserProfile);
      } else {
        // Update existing user
        userDocRef = querySnapshot.docs[0].ref;
        const userData = querySnapshot.docs[0].data() as UserProfile;
        const newAttemptCount = (userData.quizAttempts || 0) + 1;
        batch.update(userDocRef, { quizAttempts: newAttemptCount });
      }

      // 2. Create quiz result
      const resultsCollection = collection(firestore, 'quizResults');
      const newResultRef = doc(resultsCollection); // Create a new doc with a random ID
      
      const quizResult = {
        userId: userDocRef.id,
        userInfo,
        answers,
        totalScore,
        createdAt: serverTimestamp(),
      };
      batch.set(newResultRef, quizResult);

      // 3. Commit batch
      await batch.commit();

      setIsFinished(true); // Move UI state change after successful DB write

      // 4. Send email
      await sendResults({
        userInfo,
        answers,
        questions,
        totalScore
      });

      toast({
        title: "Resultados guardados y enviados",
        description: "Hemos guardado tus resultados y te los hemos enviado por correo electrónico.",
      });

    } catch (error) {
      console.error("Failed to save or send results:", error);
      toast({
        title: "Error",
        description: "No se pudieron guardar o enviar los resultados. Inténtalo de nuevo.",
        variant: "destructive",
      });
      // Rollback UI state if something fails
      setIsFinished(false);
    } finally {
      setIsLoading(false);
    }
  }, [allAnswered, answers, userInfo, toast, firestore, questions]);
  
  if (!userInfo.email) {
    // This case should not be reached if default values are in place
    return (
      <div className="flex items-center justify-center min-h-screen text-center">
        <Card className="w-full max-w-md mx-auto">
            <CardHeader>
                <CardTitle className="font-headline text-2xl" style={{color: '#C9A15F'}}>Error: Email no encontrado</CardTitle>
                <CardDescription className="font-body text-primary">
                    No pudimos encontrar tu dirección de correo electrónico. Por favor, regresa a la página anterior e inténtalo de nuevo.
                </CardDescription>
            </CardHeader>
        </Card>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  if (isFinished) {
    const totalScore = Object.values(answers).reduce((sum, answer) => sum + answer, 0);
    return <QuizSummary totalScore={totalScore} isLoading={isLoading} />;
  }

  return (
    <div className="w-full max-w-2xl flex flex-col gap-8">
      <div className="text-center">
        <h1 className="font-headline text-4xl font-semibold tracking-tight italic" style={{color: '#C9A15F', fontSize: '36px'}}>Índice Kairológico de Coherencia</h1>
        <p className="mt-2 text-lg text-primary italic font-headline">Responde cada pregunta con un valor del 1 al 10.</p>
        <p className="mt-1 text-sm text-primary italic font-headline">1 = Totalmente en desacuerdo y 10 = Totalmente de acuerdo</p>
      </div>

      <QuizProgress
        currentQuestionNumber={currentQuestionIndex + 1}
        totalQuestions={questions.length}
      />

      <QuestionCard
        key={currentQuestion.id} // This forces the component to remount
        question={currentQuestion}
        currentAnswer={answers[currentQuestion.id]}
        onAnswerSelect={handleAnswerSelect}
        totalQuestions={questions.length}
      />

      <QuizNavigation
        onPrevious={handlePrevious}
        onFinish={handleFinish}
        currentIndex={currentQuestionIndex}
        totalQuestions={questions.length}
        allAnswered={allAnswered}
        isLoading={isLoading}
      />
    </div>
  );
}
