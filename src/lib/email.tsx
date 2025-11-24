
'use server';

import { render } from '@react-email/render';
import { ResultsEmail } from '@/emails/results-email';
import { questions } from '@/lib/questions';
import type { Answers, UserInfo } from '@/lib/types';
import { Resend } from 'resend';
import { SecretManagerServiceClient } from '@google-cloud/secret-manager';

interface SendEmailParams {
  userInfo: UserInfo;
  totalScore: number;
  answers: Answers;
}

const ADMIN_EMAIL = 'danteoliver.mx@gmail.com';
const SECRET_NAME = 'RESEND_API_KEY';
const PROJECT_ID = 'studio-8252597378-40218'; 

let cachedApiKey: string | null = null;
const secretManagerClient = new SecretManagerServiceClient();

async function getResendApiKey(): Promise<string | null> {
  if (cachedApiKey) {
    return cachedApiKey;
  }

  // Opción 1: Intentar desde variable de entorno (App Hosting)
  if (process.env.RESEND_API_KEY) {
      console.log("Se obtuvo la RESEND_API_KEY desde la variable de entorno.");
      cachedApiKey = process.env.RESEND_API_KEY;
      return cachedApiKey;
  }

  // Opción 2: Si no, buscarla directamente en Secret Manager.
  console.log(`La variable de entorno RESEND_API_KEY no se encontró. Intentando obtenerla directamente desde Secret Manager...`);
  try {
    const name = `projects/${PROJECT_ID}/secrets/${SECRET_NAME}/versions/latest`;
    const [version] = await secretManagerClient.accessSecretVersion({ name });
    const payload = version.payload?.data?.toString();
    if (payload) {
      console.log("Se obtuvo la RESEND_API_KEY directamente desde Secret Manager.");
      cachedApiKey = payload;
      return cachedApiKey;
    }
  } catch (error) {
    console.error("Error DETALLADO al intentar acceder al Secret Manager:", error);
  }
  
  return null;
}

export async function sendQuizResultsEmail({ userInfo, totalScore, answers }: SendEmailParams) {
  const resendApiKey = await getResendApiKey();

  if (!resendApiKey) {
    console.error(`ERROR CRÍTICO: No se pudo obtener la RESEND_API_KEY desde Secret Manager ni desde las variables de entorno. No se pueden enviar correos.`);
    return;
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
    const userEmailResponse = await resend.emails.send({
      from: 'Javier de la Garza <dk@javierdelagarza.online>',
      to: [userInfo.email],
      subject: 'Tus Resultados del Diagnóstico de Coherencia',
      html: userEmailHtml,
    });
    console.log("Respuesta de Resend (usuario):", JSON.stringify(userEmailResponse, null, 2));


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
    const adminEmailResponse = await resend.emails.send({
      from: 'Notificación de Quiz <dk@javierdelagarza.online>',
      to: [ADMIN_EMAIL],
      subject: `Nuevo Resultado de Quiz: ${userInfo.nombre}`,
      html: adminEmailHtml,
    });
    console.log("Respuesta de Resend (admin):", JSON.stringify(adminEmailResponse, null, 2));
    
    // Si alguna de las respuestas tiene un error, regístralo.
    if (userEmailResponse.error || adminEmailResponse.error) {
        console.error("Uno o más correos tuvieron un error al ser enviados por Resend.");
    } else {
        console.log('Correos procesados por Resend exitosamente.');
    }

  } catch (error) {
    console.error('Error CATASTRÓFICO al intentar enviar los correos con Resend:', error);
  }
}

