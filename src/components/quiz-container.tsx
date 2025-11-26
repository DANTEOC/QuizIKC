
"use client";

import { useState, useMemo, useCallback, useEffect } from 'react';
import { questions } from '@/lib/questions';
import type { Answers, UserInfo, QuizResult, UserProfile } from '@/lib/types';
import { QuizProgress } from './quiz-progress';
import { QuestionCard } from './question-card';
import { QuizNavigation } from './quiz-navigation';
import { QuizSummary } from './quiz-summary';
import { UserInfoForm } from './user-info-form';
import { useToast } from "@/hooks/use-toast";
import { useFirestore, errorEmitter, FirestorePermissionError } from '@/firebase';
import { collection, query, where, getDocs, addDoc, doc, setDoc, serverTimestamp, increment, updateDoc } from 'firebase/firestore';
import { sendEmailsAction } from '@/app/actions';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Terminal } from 'lucide-react';

const ADMIN_EMAIL = 'jdelagarza@aeter.academy';

interface QuizContainerProps {
    initialUserInfo: {
        nombre: string | null;
        email: string | null;
    };
}

export function QuizContainer({ initialUserInfo }: QuizContainerProps) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [isFinished, setIsFinished] = useState(false);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const { toast } = useToast();
  const firestore = useFirestore();
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [finalScore, setFinalScore] = useState<number | null>(null);

  useEffect(() => {
    if (initialUserInfo.nombre && initialUserInfo.email) {
      setUserInfo({
        ...initialUserInfo,
        nombre: initialUserInfo.nombre,
        email: initialUserInfo.email,
        ciudad: '',
        pais: '',
        genero: 'ND',
        rangoEdad: '18_24',
      });
      setIsReady(true);
    }
  }, [initialUserInfo]);


  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const allAnswered = useMemo(() => answeredCount === questions.length, [answeredCount]);

  const handleUserInfoSubmit = (data: Omit<UserInfo, 'nombre' | 'email'>) => {
    if (userInfo) {
      setUserInfo(prev => ({ ...prev!, ...data }));
    }
  };

  const handleNext = useCallback(() => {
    if (currentQuestionIndex < questions.length - 1) {
        setCurrentQuestionIndex(prev => prev + 1);
    }
  }, [currentQuestionIndex]);

  const handleAnswerSelect = (questionId: number, answer: number) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
      if (currentQuestionIndex < questions.length - 1) {
        handleNext();
      }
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
    
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      const newUserProfile: Omit<UserProfile, 'id'> = {
        email: userInfo.email,
        nombre: userInfo.nombre,
        quizAttempts: 1,
      };
      const userDocRef = doc(firestore, 'users', userId);
      
      setDoc(userDocRef, newUserProfile).catch(serverError => {
          const permissionError = new FirestorePermissionError({
              path: `users/${userId}`,
              operation: 'create',
              requestResourceData: newUserProfile,
          });
          errorEmitter.emit('permission-error', permissionError);
      });
      return userId;
    } else {
      const userDoc = querySnapshot.docs[0];
      
      updateDoc(userDoc.ref, { quizAttempts: increment(1) }).catch(serverError => {
        const permissionError = new FirestorePermissionError({
            path: userDoc.ref.path,
            operation: 'update',
            requestResourceData: { quizAttempts: 'increment(1)' },
        });
        errorEmitter.emit('permission-error', permissionError);
      });
      return userDoc.id;
    }
  };
  
  const handleFinish = async () => {
    if (!allAnswered) {
      toast({
        title: "Cuestionario incompleto",
        description: "Debes responder a todas las preguntas para finalizar.",
        variant: "destructive",
      });
      return;
    }
    
    if (!firestore || !userInfo) {
       toast({
        title: "Información de usuario incompleta",
        description: "No se encontró la información del usuario.",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);

    const effectiveUserId = userInfo.email.replace(/[^a-zA-Z0-9]/g, '_');

    try {
        const userId = await findOrCreateUser(effectiveUserId, userInfo);
        const totalScore = Object.values(answers).reduce((sum, answer) => sum + answer, 0);
        setFinalScore(totalScore);

        const quizResult: Omit<QuizResult, 'id'> = {
            userId,
            userInfo,
            answers,
            totalScore,
            createdAt: serverTimestamp(),
        };
        
        const resultsCollection = collection(firestore, 'quizResults');
        
        addDoc(resultsCollection, quizResult).catch(serverError => {
            const permissionError = new FirestorePermissionError({
                path: 'quizResults',
                operation: 'create',
                requestResourceData: quizResult,
            });
            errorEmitter.emit('permission-error', permissionError);
        });

        await sendEmailsAction({
          userInfo: userInfo,
          totalScore: totalScore,
          answers: answers,
          adminEmail: ADMIN_EMAIL
        });
        
        setIsFinished(true);

        toast({
            title: "Resultados guardados",
            description: "Hemos guardado tus resultados. ¡Gracias por participar!",
        });

    } catch (error: any) {
        console.error("Error finishing quiz:", error);
        toast({
            title: "Error al Guardar o Enviar",
            description: error.message || "No se pudieron guardar o enviar los resultados. Inténtalo de nuevo.",
            variant: "destructive",
        });
        setIsFinished(false);
    } finally {
        setIsLoading(false);
    }
  };
  
  if (!isReady) {
    return (
        <Alert variant="destructive" className="max-w-2xl">
            <Terminal className="h-4 w-4" />
            <AlertTitle>Faltan Parámetros</AlertTitle>
            <AlertDescription>
                Por favor, asegúrate de que la URL incluya los parámetros "nombre" y "email" para poder iniciar el quiz.
                Ejemplo: <code>?nombre=Juan&email=juan@correo.com</code>
            </AlertDescription>
        </Alert>
    );
  }

  // If we have the initial info, but not the rest (city, country, etc.) show the form
  if (!userInfo?.ciudad) {
    return <UserInfoForm onSubmit={handleUserInfoSubmit} userName={initialUserInfo.nombre} />;
  }

  const currentQuestion = questions[currentQuestionIndex];
  const progress = ((answeredCount) / questions.length) * 100;

  if (isFinished) {
    return <QuizSummary 
      totalScore={finalScore ?? 0} 
      isLoading={isLoading} 
      userInfo={userInfo}
    />;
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
        value={progress}
      />

      <QuestionCard
        key={currentQuestion.id}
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
