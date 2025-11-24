
'use server';

import sgMail from '@sendgrid/mail';
import { renderToStaticMarkup } from 'react-dom/server';
import { ResultsEmail } from '@/emails/results-email';
import { questions } from '@/lib/questions';
import type { Answers, UserInfo } from '@/lib/types';
import { SecretManagerServiceClient } from '@google-cloud/secret-manager';

interface SendEmailParams {
  userInfo: UserInfo;
  totalScore: number;
  answers: Answers;
}

const ADMIN_EMAIL = 'danteoliver.mx@gmail.com';
const SECRET_NAME = 'RESEND_API_KEY'; // Reutilizamos el nombre del secreto
const PROJECT_ID = 'studio-8252597378-40218';

let cachedApiKey: string | null = null;
const secretManagerClient = new SecretManagerServiceClient();

async function getEmailApiKey(): Promise<string | null> {
  if (cachedApiKey) {
    return cachedApiKey;
  }

  // Opción 1: Intentar desde variable de entorno (App Hosting)
  if (process.env.RESEND_API_KEY) {
      console.log("Se obtuvo la API Key desde la variable de entorno.");
      cachedApiKey = process.env.RESEND_API_KEY;
      return cachedApiKey;
  }

  // Opción 2: Si no, buscarla directamente en Secret Manager.
  console.log(`La variable de entorno no se encontró. Intentando obtenerla directamente desde Secret Manager...`);
  try {
    const name = `projects/${PROJECT_ID}/secrets/${SECRET_NAME}/versions/latest`;
    const [version] = await secretManagerClient.accessSecretVersion({ name });
    const payload = version.payload?.data?.toString();
    if (payload) {
      console.log("Se obtuvo la API Key directamente desde Secret Manager.");
      cachedApiKey = payload;
      return cachedApiKey;
    }
  } catch (error) {
    console.error("Error DETALLADO al intentar acceder al Secret Manager:", error);
  }
  
  return null;
}

export async function sendQuizResultsEmail({ userInfo, totalScore, answers }: SendEmailParams) {
  const apiKey = await getEmailApiKey();

  if (!apiKey) {
    console.error(`ERROR CRÍTICO: No se pudo obtener la API Key desde Secret Manager ni desde las variables de entorno. No se pueden enviar correos.`);
    return;
  }

  sgMail.setApiKey(apiKey);

  const questionsAndAnswers = questions.map(q => ({
    text: q.text,
    answer: (answers[q.id] || 'Sin respuesta').toString(),
  }));

  // Crear HTML para los correos
  const userEmailHtml = renderToStaticMarkup(
      <ResultsEmail
          name={userInfo.nombre}
          totalScore={totalScore}
          questionsAndAnswers={questionsAndAnswers}
          forAdmin={false}
      />
  );
  const adminEmailHtml = renderToStaticMarkup(
      <ResultsEmail
          name="Admin"
          totalScore={totalScore}
          questionsAndAnswers={questionsAndAnswers}
          forAdmin={true}
          userInfo={userInfo}
      />
  );
  
  const userMsg = {
    to: userInfo.email,
    from: 'dk@javierdelagarza.online', // Email verificado en SendGrid
    subject: 'Tus Resultados del Diagnóstico de Coherencia',
    html: userEmailHtml,
  };

  const adminMsg = {
    to: ADMIN_EMAIL,
    from: 'dk@javierdelagarza.online', // Email verificado en SendGrid
    subject: `Nuevo Resultado de Quiz: ${userInfo.nombre}`,
    html: adminEmailHtml,
  };

  try {
    const userResponse = await sgMail.send(userMsg);
    console.log('Respuesta de SendGrid (usuario):', JSON.stringify(userResponse, null, 2));

    const adminResponse = await sgMail.send(adminMsg);
    console.log('Respuesta de SendGrid (admin):', JSON.stringify(adminResponse, null, 2));
    
    console.log('Correos procesados por SendGrid exitosamente.');
  } catch (error: any) {
    console.error('Error CATASTRÓFICO al intentar enviar los correos con SendGrid:', error.response?.body || error);
  }
}
