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
  // Paso 1: Leer la clave API desde las variables de entorno del servidor.
  const resendApiKey = process.env.RESEND_API_KEY;

  // Paso 2: Verificación robusta. Si la clave no existe, no continuar y registrar el problema.
  // Esto evita que la aplicación se rompa y nos permite diagnosticar el problema.
  if (!resendApiKey) {
    console.error('ERROR CRÍTICO: La variable de entorno RESEND_API_KEY no está disponible en el servidor. No se pueden enviar correos.');
    // Devolvemos una promesa resuelta para no lanzar un error y romper el flujo.
    return Promise.resolve();
  }

  // Si llegamos aquí, significa que la clave API SÍ fue encontrada.
  // Procedemos a intentar enviar los correos.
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
    // Si ocurre un error DURANTE el envío (ej. Resend rechaza la clave), lo registramos.
    console.error('Error al intentar enviar los correos con Resend:', error);
    // Relanzamos el error para que el try/catch en QuizContainer pueda manejarlo
    // y mostrar una notificación al usuario.
    throw new Error('No se pudieron enviar los resultados por correo. Por favor, verifica la configuración del servicio de envío.');
  }
}
