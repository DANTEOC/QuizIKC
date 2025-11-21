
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
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useAuth, useFirestore, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, query, where, getDocs, addDoc, doc, setDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { sendQuizResultsEmail } from '@/lib/email';

export function QuizContainer() {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [isFinished, setIsFinished] = useState(false);
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const auth = useAuth();
  const [isLoading, setIsLoading] = useState(false);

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

  const findOrCreateUser = async (userId: string, userInfo: UserInfo): Promise<string> => {
    if (!firestore) throw new Error("Firestore is not initialized");
    const usersRef = collection(firestore, 'users');
    const q = query(usersRef, where('email', '==', userInfo.email));
    
    // Using .catch for error handling to emit contextual errors
    const querySnapshot = await getDocs(q).catch(serverError => {
        const permissionError = new FirestorePermissionError({
            path: 'users',
            operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);
        throw new Error("Failed to query users due to permissions.");
    });

    if (querySnapshot.empty) {
      const newUserProfile: Omit<UserProfile, 'id'> = {
        email: userInfo.email,
        nombre: userInfo.nombre,
        quizAttempts: 1,
      };
      const userDocRef = doc(firestore, 'users', userId);
      
      // Use setDoc with the user's UID as the document ID
      await setDoc(userDocRef, newUserProfile).catch(serverError => {
          const permissionError = new FirestorePermissionError({
              path: `users/${userId}`,
              operation: 'create',
              requestResourceData: newUserProfile,
          });
          errorEmitter.emit('permission-error', permissionError);
          throw new Error("Failed to create user profile due to permissions.");
      });
      return userId;
    } else {
      const userDoc = querySnapshot.docs[0];
      const newAttemptCount = (userDoc.data().quizAttempts || 0) + 1;
      
      await updateDoc(userDoc.ref, { quizAttempts: newAttemptCount }).catch(serverError => {
        const permissionError = new FirestorePermissionError({
            path: userDoc.ref.path,
            operation: 'update',
            requestResourceData: { quizAttempts: newAttemptCount },
        });
        errorEmitter.emit('permission-error', permissionError);
        throw new Error("Failed to update user due to permissions.");
      });
      return userDoc.id;
    }
  };
  
  const handleFinish = async () => {
    if (!allAnswered || !firestore) {
      toast({
        title: "Cuestionario incompleto",
        description: "Debes responder a todas las preguntas para finalizar.",
        variant: "destructive",
      });
      return;
    }
    
    const user = auth.currentUser;
    if (!user || !user.email) {
       toast({
        title: "Usuario no autenticado",
        description: "Debes iniciar sesión para guardar tus resultados.",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);

    const currentUserInfo: UserInfo = {
      email: user.email,
      nombre: user.displayName || searchParams.get('nombre') || 'Participante Anónimo',
    };

    try {
        const userId = await findOrCreateUser(user.uid, currentUserInfo);
        const totalScore = Object.values(answers).reduce((sum, answer) => sum + answer, 0);

        const quizResult: Omit<QuizResult, 'id'> = {
            userId,
            userInfo: currentUserInfo,
            answers,
            totalScore,
            createdAt: serverTimestamp(),
        };
        
        const resultsCollection = collection(firestore, 'quizResults');
        
        await addDoc(resultsCollection, quizResult).catch(serverError => {
            const permissionError = new FirestorePermissionError({
                path: 'quizResults',
                operation: 'create',
                requestResourceData: quizResult,
            });
            errorEmitter.emit('permission-error', permissionError);
            throw new Error("Failed to save quiz results due to permissions.");
        });

        // After successfully saving, send the emails
        await sendQuizResultsEmail({
          userInfo: currentUserInfo,
          totalScore: totalScore,
          answers: answers,
        });
        
        setIsFinished(true);

        toast({
            title: "Resultados guardados",
            description: "Hemos guardado tus resultados. ¡Gracias por participar!",
        });

    } catch (error: any) {
        console.error("Error finishing quiz:", error);
        toast({
            title: "Error al Guardar",
            description: error.message || "No se pudieron guardar los resultados. Revisa los permisos e inténtalo de nuevo.",
            variant: "destructive",
        });
        setIsFinished(false);
    } finally {
        setIsLoading(false);
    }
  };
  
  const userInfoFromParams = useMemo(() => ({
    nombre: searchParams.get('nombre') || 'Participante de Prueba',
    email: searchParams.get('email') || 'test@example.com',
  }), [searchParams]);

  if (!userInfoFromParams.email && !auth.currentUser) {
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
