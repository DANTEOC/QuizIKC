'use server';

import { render } from '@react-email/render';
import { ResultsEmail } from '@/emails/results-email';
import { questions } from '@/lib/questions';
import type { Answers, UserInfo } from '@/lib/types';
import { Resend } from 'resend';

interface SendEmailParams {
  userInfo: UserInfo;
  totalScore: number;
  answers: Answers;
}

const ADMIN_EMAIL = 'danteoliver.mx@gmail.com';

export async function sendQuizResultsEmail({ userInfo, totalScore, answers }: SendEmailParams) {
  // La API Key se lee aquí, directamente en el entorno del servidor.
  const resendApiKey = process.env.RESEND_API_KEY;

  if (!resendApiKey) {
    console.error('ERROR CRÍTICO: La variable de entorno RESEND_API_KEY no está configurada en el servidor.');
    // En lugar de fallar silenciosamente, lanzamos un error para que sea visible en los logs.
    throw new Error('La configuración del servidor de correo está incompleta.');
  }
  
  try {
    const resend = new Resend(resendApiKey);

    const questionsAndAnswers = questions.map(q => ({
      text: q.text,
      answer: (answers[q.id] || 'Sin respuesta').toString(),
    }));

    // Preparar y enviar email al usuario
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

    // Preparar y enviar email al admin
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
    
    console.log('Correos enviados exitosamente a usuario y admin.');
  } catch (error) {
    console.error('Error al intentar enviar los correos con Resend:', error);
    // Relanzamos el error para que el `try/catch` en QuizContainer pueda manejarlo
    // y mostrar una notificación al usuario.
    throw new Error('No se pudieron enviar los resultados por correo.');
  }
}
