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
  // Si ya tenemos la clave en caché, la usamos para no llamar a Secret Manager cada vez
  if (cachedApiKey) {
    return cachedApiKey;
  }

  // Opción 1: Intentar obtener la clave desde la variable de entorno (inyectada por apphosting.yaml)
  const envVarApiKey = process.env.RESEND_API_KEY;
  if (envVarApiKey) {
      console.log("Se obtuvo la RESEND_API_KEY desde la variable de entorno.");
      cachedApiKey = envVarApiKey;
      return cachedApiKey;
  }

  // Opción 2: Si la variable de entorno no existe, obtenerla directamente desde Secret Manager.
  console.warn(`La variable de entorno RESEND_API_KEY no se encontró. Intentando obtenerla directamente desde Secret Manager...`);
  
  try {
    const name = `projects/${PROJECT_ID}/secrets/${SECRET_NAME}/versions/latest`;
    const [version] = await secretManagerClient.accessSecretVersion({ name });

    const payload = version.payload?.data?.toString();
    if (payload) {
      console.log("Se obtuvo la RESEND_API_KEY directamente desde Secret Manager.");
      cachedApiKey = payload; // Guardamos la clave en caché para futuras ejecuciones
      return cachedApiKey;
    } else {
        // Este caso es muy raro, pero es bueno tenerlo
        console.error(`Error al obtener el secreto: El secreto "${SECRET_NAME}" existe pero no tiene contenido (payload vacío).`);
        return null;
    }
  } catch (error) {
    console.error(`Error crítico al acceder al Secret Manager para obtener "${SECRET_NAME}":`, error);
    // Si llegamos aquí, es muy probable que sea un error de PERMISOS.
    // La cuenta de servicio necesita el rol "Secret Manager Secret Accessor".
    return null;
  }
}

export async function sendQuizResultsEmail({ userInfo, totalScore, answers }: SendEmailParams) {
  const resendApiKey = await getResendApiKey();

  if (!resendApiKey) {
    console.error(`ERROR CRÍTICO: No se pudo obtener la RESEND_API_KEY desde Secret Manager ni desde las variables de entorno. No se pueden enviar correos.`);
    // No lanzamos un error para no romper la app, pero el log nos dirá qué pasó.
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
    // No relanzamos el error para no afectar la experiencia del usuario.
  }
}
