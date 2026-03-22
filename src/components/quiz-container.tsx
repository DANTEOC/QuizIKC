
"use client";

import { useState, useMemo, useCallback, useEffect } from 'react';
import { questions } from '@/lib/questions';
import type { Answers, UserInfo, QuizResult, UserProfile } from '@/lib/types';
import { QuizProgress } from './quiz-progress';
import { QuestionCard } from './question-card';
import { QuizNavigation } from './quiz-navigation';
import { QuizFinalStep } from './quiz-summary';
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
  const [quizState, setQuizState] = useState<'info' | 'quiz' | 'final_step'>('info');
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const { toast } = useToast();
  const firestore = useFirestore();
  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [finalScore, setFinalScore] = useState<number>(0);

  // Extraer valores para evitar bucles de renderizado por objetos inestables
  const initialNombre = initialUserInfo.nombre;
  const initialEmail = initialUserInfo.email;

  useEffect(() => {
    if (initialNombre && initialEmail) {
        // Limpieza agresiva de caracteres extraños como comillas latinas o dobles
        const cleanedNombre = initialNombre.replace(/["„“”]/g, '').trim();
        const cleanedEmail = initialEmail.replace(/["„“”]/g, '').trim();

        if(cleanedNombre && cleanedEmail){
            setUserInfo(prev => {
                // Solo actualizamos si los datos son realmente diferentes para evitar bucles
                if (prev?.nombre === cleanedNombre && prev?.email === cleanedEmail) return prev;
                return {
                    nombre: cleanedNombre,
                    email: cleanedEmail,
                    ciudad: '',
                    pais: '',
                    genero: 'ND',
                    rangoEdad: '18_24',
                };
            });
            setIsReady(true);
        } else {
            setIsReady(false);
        }
    } else {
        setIsReady(false);
    }
  }, [initialNombre, initialEmail]);


  const answeredCount = useMemo(() => Object.keys(answers).length, [answers]);
  const allAnswered = useMemo(() => answeredCount === questions.length, [answeredCount]);

  const handleUserInfoSubmit = (data: Omit<UserInfo, 'nombre' | 'email'>) => {
    if (userInfo) {
      setUserInfo(prev => ({ ...prev!, ...data }));
      setQuizState('quiz');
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

  const handleShowFinalStep = () => {
    if (!allAnswered) {
      toast({
        title: "Cuestionario incompleto",
        description: "Debes responder a todas las preguntas para finalizar.",
        variant: "destructive",
      });
      return;
    }
    const totalScore = Object.values(answers).reduce((sum, answer) => sum + answer, 0);
    setFinalScore(totalScore);
    setQuizState('final_step');
  }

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
      
      await setDoc(userDocRef, newUserProfile).catch(serverError => {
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
      
      await updateDoc(userDoc.ref, { quizAttempts: increment(1) }).catch(serverError => {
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
  
  const handleFinish = async (inquietudes: string) => {
    if (!firestore || !userInfo) {
       toast({
        title: "Información de usuario incompleta",
        description: "No se encontró la información del usuario.",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);

    try {
        const userId = userInfo.email; 
        await findOrCreateUser(userId, userInfo);

        const quizResult: Omit<QuizResult, 'id'> = {
            userId,
            userInfo,
            answers,
            totalScore: finalScore,
            inquietudes: inquietudes,
            createdAt: serverTimestamp(),
        };
        
        const resultsCollection = collection(firestore, 'quizResults');
        await addDoc(resultsCollection, quizResult);

        const emailResult = await sendEmailsAction({
            userInfo: userInfo,
            totalScore: finalScore,
            answers: answers,
            adminEmail: ADMIN_EMAIL,
            inquietudes: inquietudes,
        });
        
        if (emailResult.success) {
            // Redirección directa al finalizar con éxito
            const baseUrl = 'https://www.javierdelagarza.online/diagnosticorecibido';
            const params = new URLSearchParams();
            params.append('nombre', userInfo.nombre);
            params.append('email', userInfo.email);
            window.location.href = `${baseUrl}?${params.toString()}`;
        } else {
            toast({
                title: "Error al enviar correos",
                description: emailResult.error || "No se pudieron enviar los correos.",
                variant: "destructive",
            });
            setIsLoading(false);
        }

    } catch (error: any) {
        toast({
            title: "Error al Guardar",
            description: error.message || "No se pudieron guardar los resultados.",
            variant: "destructive",
        });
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
            </AlertDescription>
        </Alert>
    );
  }

  if (quizState === 'info') {
    return <UserInfoForm onSubmit={handleUserInfoSubmit} userName={userInfo?.nombre || null} />;
  }

  if (quizState === 'final_step') {
    return <QuizFinalStep 
      totalScore={finalScore} 
      isLoading={isLoading} 
      onSubmit={handleFinish}
    />;
  }
  
  if (quizState === 'quiz') {
    const currentQuestion = questions[currentQuestionIndex];
    const progress = ((answeredCount) / questions.length) * 100;

    return (
      <div className="w-full max-w-2xl flex flex-col gap-8">
        <div className="text-center">
          <h1 className="font-headline text-4xl font-semibold tracking-tight italic" style={{color: '#C9A15F', fontSize: '36px'}}>Índice Kairológico de Coherencia</h1>
          <p className="mt-2 text-lg text-primary italic font-headline">Responde cada pregunta con un valor del 1 al 10.</p>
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
          onFinish={handleShowFinalStep}
          currentIndex={currentQuestionIndex}
          totalQuestions={questions.length}
          allAnswered={allAnswered}
          isLoading={isLoading}
        />
      </div>
    );
  }

  return null;
}
