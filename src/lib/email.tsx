'use server';

import sgMail from '@sendgrid/mail';
import { SecretManagerServiceClient } from '@google-cloud/secret-manager';

const SECRET_NAME = 'RESEND_API_KEY';
const PROJECT_ID = 'studio-8252597378-40218';

let cachedApiKey: string | null = null;
const secretManagerClient = new SecretManagerServiceClient();

async function getEmailApiKey(): Promise<string | null> {
  if (cachedApiKey) {
    return cachedApiKey;
  }

  if (process.env.RESEND_API_KEY) {
    console.log("Se obtuvo la API Key desde la variable de entorno.");
    cachedApiKey = process.env.RESEND_API_KEY;
    return cachedApiKey;
  }

  console.log("La variable de entorno RESEND_API_KEY no se encontró. Intentando obtenerla directamente desde Secret Manager...");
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

interface SendEmailParams {
  userEmailHtml: string;
  adminEmailHtml: string;
  userEmail: string;
  adminEmail: string;
  userName: string;
}

export async function sendEmails({ userEmailHtml, adminEmailHtml, userEmail, adminEmail, userName }: SendEmailParams) {
  const apiKey = await getEmailApiKey();

  if (!apiKey) {
    const errorMessage = "ERROR CRÍTICO: No se pudo obtener la RESEND_API_KEY desde Secret Manager ni desde las variables de entorno. No se pueden enviar correos.";
    console.error(errorMessage);
    throw new Error(errorMessage);
  }

  sgMail.setApiKey(apiKey);

  const userMsg = {
    to: userEmail,
    from: 'dk@javierdelagarza.online', // Email verificado en SendGrid
    subject: 'Tus Resultados del Diagnóstico de Coherencia',
    html: userEmailHtml,
  };

  const adminMsg = {
    to: adminEmail,
    from: 'dk@javierdelagarza.online', // Email verificado en SendGrid
    subject: `Nuevo Resultado de Quiz: ${userName}`,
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
    // Lanza el error para que el cliente pueda saber que algo salió mal.
    throw new Error("Failed to send emails.");
  }
}
