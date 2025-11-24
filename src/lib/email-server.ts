'use server';

import { Resend } from 'resend';
import { render } from '@react-email/render';
import { ResultsEmail } from '@/emails/results-email';
import { questions } from '@/lib/questions';
import type { Answers, UserInfo } from '@/lib/types';
import { SecretManagerServiceClient } from '@google-cloud/secret-manager';

interface SendEmailParams {
  userInfo: UserInfo;
  totalScore: number;
  answers: Answers;
  adminEmail: string;
}

const SECRET_NAME = 'RESEND_API_KEY';
const PROJECT_ID = 'studio-8252597378-40218';

let cachedApiKey: string | null = null;
const secretManagerClient = new SecretManagerServiceClient();
let resend: Resend | null = null;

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

export async function sendEmails({ userInfo, totalScore, answers, adminEmail }: SendEmailParams) {
  const resendClient = await getEmailClient();

  const questionsAndAnswers = questions.map(q => ({
    text: q.text,
    answer: (answers[q.id] || 'Sin respuesta').toString(),
  }));

  const userEmailHtml = render(
    <ResultsEmail
      name={userInfo.nombre}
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
      userInfo={userInfo}
    />
  );

  try {
    const userPromise = resendClient.emails.send({
      from: 'dk@javierdelagarza.online',
      to: userInfo.email,
      subject: 'Tus Resultados del Diagnóstico de Coherencia',
      html: userEmailHtml,
    });

    const adminPromise = resendClient.emails.send({
      from: 'dk@javierdelagarza.online',
      to: adminEmail,
      subject: `Nuevo Resultado de Quiz: ${userInfo.nombre}`,
      html: adminEmailHtml,
    });

    const [userResponse, adminResponse] = await Promise.all([userPromise, adminPromise]);

    if(userResponse.error || adminResponse.error) {
        console.error("Respuesta de error de Resend (usuario):", userResponse.error);
        console.error("Respuesta de error de Resend (admin):", adminResponse.error);
        throw new Error("Hubo un error al enviar uno o más correos a través de Resend.");
    }
    
    console.log('Respuesta de Resend (usuario):', JSON.stringify(userResponse.data, null, 2));
    console.log('Respuesta de Resend (admin):', JSON.stringify(adminResponse.data, null, 2));
    
    console.log('Correos enviados exitosamente a través de Resend.');
  } catch (error: any) {
    console.error('Error CATASTRÓFICO al intentar enviar los correos con Resend:', error);
    throw new Error('Error al enviar los correos.');
  }
}