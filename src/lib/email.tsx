'use server';

import { Resend } from 'resend';
import { SecretManagerServiceClient } from '@google-cloud/secret-manager';
import { render } from '@react-email/render';
import { ResultsEmail } from '@/emails/results-email';

const SECRET_NAME = 'RESEND_API_KEY';
const PROJECT_ID = 'studio-8252597378-40218';

let resend: Resend | null = null;
const secretManagerClient = new SecretManagerServiceClient();

async function getEmailClient(): Promise<Resend> {
  if (resend) {
    return resend;
  }

  let apiKey: string | undefined;

  if (process.env.RESEND_API_KEY) {
    console.log("Se obtuvo la API Key desde la variable de entorno.");
    apiKey = process.env.RESEND_API_KEY;
  } else {
    console.log("La variable de entorno RESEND_API_KEY no se encontró. Intentando obtenerla directamente desde Secret Manager...");
    try {
      const name = `projects/${PROJECT_ID}/secrets/${SECRET_NAME}/versions/latest`;
      const [version] = await secretManagerClient.accessSecretVersion({ name });
      const payload = version.payload?.data?.toString();
      if (payload) {
        console.log("Se obtuvo la RESEND_API_KEY directamente desde Secret Manager.");
        apiKey = payload;
      }
    } catch (error) {
      console.error("Error DETALLADO al intentar acceder al Secret Manager:", error);
    }
  }

  if (!apiKey) {
    throw new Error("ERROR CRÍTICO: No se pudo obtener la RESEND_API_KEY desde Secret Manager ni desde las variables de entorno. No se pueden enviar correos.");
  }
  
  resend = new Resend(apiKey);
  return resend;
}

interface SendEmailParams {
  userEmail: string;
  adminEmail: string;
  userName: string;
  totalScore: number;
  questionsAndAnswers: { text: string; answer: string }[];
}

export async function sendEmails({ userEmail, adminEmail, userName, totalScore, questionsAndAnswers }: SendEmailParams) {
  const resendClient = await getEmailClient();
  
  const userEmailHtml = render(
    <ResultsEmail
      name={userName}
      totalScore={totalScore}
      questionsAndAnswers={questionsAndAnswers}
      forAdmin={false}
    />
  );
  
  const adminEmailHtml = render(
    <ResultsEmail
      name="Admin"
      totalScore={totalScore}
      questionsAndAnswers={questionsAndAnswers}
      forAdmin={true}
      userInfo={{ nombre: userName, email: userEmail }}
    />
  );

  const userMsg = {
    to: userEmail,
    from: 'dk@javierdelagarza.online',
    subject: 'Tus Resultados del Diagnóstico de Coherencia',
    html: userEmailHtml,
  };

  const adminMsg = {
    to: adminEmail,
    from: 'dk@javierdelagarza.online',
    subject: `Nuevo Resultado de Quiz: ${userName}`,
    html: adminEmailHtml,
  };

  try {
    const userPromise = resendClient.emails.send(userMsg);
    const adminPromise = resendClient.emails.send(adminMsg);
    
    const [userResponse, adminResponse] = await Promise.all([userPromise, adminPromise]);

    console.log('Respuesta de Resend (usuario):', JSON.stringify(userResponse, null, 2));
    console.log('Respuesta de Resend (admin):', JSON.stringify(adminResponse, null, 2));
    
    if (userResponse.error || adminResponse.error) {
        console.error('Error de Resend (usuario):', userResponse.error);
        console.error('Error de Resend (admin):', adminResponse.error);
        throw new Error('Fallo el envío de correos.');
    }

    console.log('Correos procesados por Resend exitosamente.');
  } catch (error: any) {
    console.error('Error CATASTRÓFICO al intentar enviar los correos con Resend:', error);
    throw new Error('Error al enviar los correos.');
  }
}