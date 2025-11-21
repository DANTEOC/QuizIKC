
'use server';

import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { UserInfo, UserProfile, Answers, Question, QuizResult } from '@/lib/types';
import { render } from '@react-email/render';
import { ResultsEmail } from '@/emails/results-email';
import { Resend } from 'resend';

/**
 * Ensures Firebase Admin is initialized and returns a Firestore instance.
 * This function prevents race conditions by initializing only when necessary.
 */
function getDb(): Firestore {
  if (!getApps().length) {
    initializeApp(); // Use Application Default Credentials
  }
  return getFirestore();
}

/**
 * A server-side function to find a user by email, or create a new one if not found.
 * This function runs on the server and is not subject to client-side security rules.
 * @param userInfo - The user's name and email.
 * @returns An object containing the user's ID.
 */
async function findOrCreateUser(userInfo: UserInfo): Promise<{ userId: string }> {
  const db = getDb();
  const usersRef = db.collection('users');
  const q = usersRef.where('email', '==', userInfo.email);
  const querySnapshot = await q.get();

  if (querySnapshot.empty) {
    // User does not exist, create a new one
    const newUserProfile: UserProfile = {
      email: userInfo.email,
      nombre: userInfo.nombre,
      quizAttempts: 1,
    };
    const newUserDocRef = await usersRef.add(newUserProfile);
    return { userId: newUserDocRef.id };
  } else {
    // User exists, update their attempt count
    const userDoc = querySnapshot.docs[0];
    const newAttemptCount = (userDoc.data().quizAttempts || 0) + 1;
    await userDoc.ref.update({ quizAttempts: newAttemptCount });
    return { userId: userDoc.id };
  }
}

/**
 * Sends an email using Resend, failing gracefully if the API key is not set.
 */
async function sendEmail({ to, from, subject, html }: { to: string, from: string, subject: string, html: string }): Promise<void> {
    const resendApiKey = process.env.RESEND_API_KEY;

    if (!resendApiKey) {
        console.warn("RESEND_API_KEY is not set. Skipping email send.");
        // For this application, we will fail silently if the key isn't set,
        // allowing the rest of the process (like saving to DB) to succeed.
        return; 
    }

    const resend = new Resend(resendApiKey);
    try {
        await resend.emails.send({ from, to, subject, html });
        console.log(`Email sent to ${to}`);
    } catch (error) {
        console.error(`Failed to send email to ${to}:`, error);
        // We re-throw the error so the calling function's catch block can handle it.
        // This is important if email delivery is critical. For this quiz, we could
        // also choose to swallow the error and just log it. Re-throwing for now.
        throw new Error(`Failed to send email to ${to}`);
    }
}


/**
 * A single server action to handle quiz submission.
 * It finds/creates the user, saves the results, and sends notification emails.
 */
export async function submitQuiz(input: {
  userInfo: UserInfo;
  answers: Answers;
  questions: Question[];
  totalScore: number;
}): Promise<void> {
  const { userInfo, answers, questions, totalScore } = input;
  
  try {
    const db = getDb();
    // 1. Find or create user and get their ID
    const { userId } = await findOrCreateUser(userInfo);

    // 2. Prepare and save quiz result
    const newResultRef = db.collection('quizResults').doc();
    const quizResult: Omit<QuizResult, 'id'> = {
      userId: userId,
      userInfo,
      answers,
      totalScore,
      createdAt: new Date(), // Use a server-side timestamp
    };
    await newResultRef.set(quizResult);

    // 3. Send emails in parallel
    const questionsAndAnswers = questions.map(q => ({
        text: q.text,
        answer: answers[q.id] || 'N/A'
    }));

    const adminEmailHtml = render(
      ResultsEmail({
        name: userInfo.nombre,
        totalScore,
        questionsAndAnswers,
        forAdmin: true,
        userInfo
      })
    );

    const userEmailHtml = render(
        ResultsEmail({
          name: userInfo.nombre,
          totalScore,
          questionsAndAnswers: [], // Don't send detailed answers to the user
          forAdmin: false
        })
    );

    // This will now attempt to send emails but won't block the user if RESEND_API_KEY is missing.
    // If sending fails for other reasons, it will still throw an error.
    await Promise.all([
        sendEmail({
            to: 'Jdelagarza@aeter.academy',
            from: 'Resultados del Quiz <onboarding@resend.dev>',
            subject: `Nuevos resultados del quiz de: ${userInfo.nombre}`,
            html: adminEmailHtml,
        }),
        sendEmail({
            to: userInfo.email,
            from: 'Resultados del Diagnóstico <onboarding@resend.dev>',
            subject: 'Tus resultados del Diagnóstico de Coherencia',
            html: userEmailHtml,
        })
    ]);

  } catch (error) {
    console.error('An error occurred during quiz submission:', error);
    // Throw a user-friendly error to be displayed on the client
    throw new Error('Ocurrió un error al guardar tus resultados. Por favor, inténtalo de nuevo.');
  }
}
