
'use server';

import { render } from '@react-email/render';
import { Resend } from 'resend';
import { ResultsEmail } from '@/emails/results-email';
import { questions } from '@/lib/questions';
import type { Answers, UserInfo } from '@/lib/types';

interface SendEmailParams {
  userInfo: UserInfo;
  totalScore: number;
  answers: Answers;
}

const ADMIN_EMAIL = 'jdelagarza@aeter.academy';

export async function sendQuizResultsEmail({ userInfo, totalScore, answers }: SendEmailParams) {
  const resendApiKey = process.env.RESEND_API_KEY;

  if (!resendApiKey) {
    console.warn('RESEND_API_KEY is not set. Skipping email sending.');
    return; // Do not throw an error, just skip sending.
  }

  const resend = new Resend(resendApiKey);

  const questionsAndAnswers = questions.map(q => ({
    text: q.text,
    answer: (answers[q.id] || 'Sin respuesta').toString(),
  }));

  try {
    // Prepare and send email to the user
    const userEmailHtml = render(
        <ResultsEmail
            name={userInfo.nombre}
            totalScore={totalScore}
            questionsAndAnswers={questionsAndAnswers}
            forAdmin={false}
        />
    );
    await resend.emails.send({
      from: 'Javier de la Garza <brujula@javierdelagarza.com>',
      to: [userInfo.email],
      subject: 'Tus Resultados del Diagnóstico de Coherencia',
      html: userEmailHtml,
    });

    // Prepare and send email to the admin
    const adminEmailHtml = render(
        <ResultsEmail
            name="Admin"
            totalScore={totalScore}
            questionsAndAnswers={questionsAndAnswers}
            forAdmin={true}
            userInfo={userInfo}
        />
    );
    await resend.emails.send({
      from: 'Notificación de Quiz <brujula@javierdelagarza.com>',
      to: [ADMIN_EMAIL],
      subject: `Nuevo Resultado de Quiz: ${userInfo.nombre}`,
      html: adminEmailHtml,
    });
    
    console.log('Emails sent successfully.');
  } catch (error) {
    // Log the error but don't re-throw it to prevent the client from seeing a failure
    // if only email sending fails.
    console.error('Failed to send one or more emails:', error);
  }
}
