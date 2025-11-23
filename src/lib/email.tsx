'use server';

import { render } from '@react-email/render';
import { ResultsEmail } from '@/emails/results-email';
import { questions } from '@/lib/questions';
import type { Answers, UserInfo } from '@/lib/types';

interface SendEmailParams {
  userInfo: UserInfo;
  totalScore: number;
  answers: Answers;
}

const ADMIN_EMAIL = 'danteoliver.mx@gmail.com';

export async function sendQuizResultsEmail({ userInfo, totalScore, answers }: SendEmailParams) {
  const resendApiKey = process.env.RESEND_API_KEY;

  if (!resendApiKey) {
    // Esta advertencia es clave para depurar. Si aparece, significa que la API Key no se cargó.
    console.warn('ADVERTENCIA: La variable de entorno RESEND_API_KEY no está configurada. No se enviarán correos.');
    // No detenemos la ejecución, pero no se podrá enviar.
    return;
  }
  
  try {
    // Usamos una importación dinámica para que Resend no cause problemas en entornos donde no se usa.
    const { Resend } = await import('resend');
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
    // No relanzamos el error para no afectar la experiencia del usuario si solo falla el envío de email.
  }
}
