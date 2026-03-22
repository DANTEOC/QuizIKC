
'use server';

import nodemailer from 'nodemailer';
import { questions } from '@/lib/questions';
import type { Answers, UserInfo } from '@/lib/types';
import { SecretManagerServiceClient } from '@google-cloud/secret-manager';

interface SendEmailParams {
  userInfo: UserInfo;
  totalScore: number;
  answers: Answers;
  adminEmail: string;
  inquietudes: string;
}

const PROJECT_ID = 'studio-8252597378-40218';

// Lazy initialization of the client to avoid errors during build or cold starts
let secretManagerClient: SecretManagerServiceClient | null = null;
let transporter: nodemailer.Transporter | null = null;

function getSecretManagerClient() {
    if (!secretManagerClient) {
        secretManagerClient = new SecretManagerServiceClient();
    }
    return secretManagerClient;
}

async function getSecret(secretName: string): Promise<string> {
    try {
        const client = getSecretManagerClient();
        const name = `projects/${PROJECT_ID}/secrets/${secretName}/versions/latest`;
        const [version] = await client.accessSecretVersion({ name });
        const payload = version.payload?.data?.toString();
        if (!payload) {
            throw new Error(`Secret ${secretName} payload is empty.`);
        }
        return payload;
    } catch (error: any) {
        console.error(`Error accessing secret ${secretName}:`, error.message);
        throw new Error(`No se pudo acceder al secreto ${secretName}. Verifica los permisos en Google Cloud.`);
    }
}

async function getEmailTransporter(): Promise<nodemailer.Transporter> {
    if (transporter) {
        return transporter;
    }

    try {
        const host = await getSecret('SMTP_HOST');
        const port = await getSecret('SMTP_PORT');
        const user = await getSecret('SMTP_USER');
        const pass = await getSecret('SMTP_PASS');

        transporter = nodemailer.createTransport({
            host: host,
            port: parseInt(port, 10),
            secure: parseInt(port, 10) === 465,
            auth: {
                user: user,
                pass: pass,
            },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
        });
        
        return transporter;
    } catch (error: any) {
        console.error("Failed to create nodemailer transporter:", error.message);
        throw new Error("Error de configuración en el servidor de correos.");
    }
}

const getEmailStyles = () => `
  <style>
    body { background-color: #ffffff; font-family: -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif; color: #000000; }
    .container { background-color: #ffffff; margin: 0 auto; padding: 20px 0 48px; border: 1px solid #e6ebf1; border-radius: 5px; max-width: 600px; }
    .paragraph { color: #000000; font-size: 16px; line-height: 24px; text-align: left; padding: 0 20px; }
    .footer { color: #8898aa; font-size: 12px; line-height: 16px; text-align: center; }
    ul { padding-left: 20px; }
    li { margin-bottom: 10px; line-height: 1.5; }
    hr { border-color: #e6ebf1; margin: 20px 0; }
  </style>
`;

function generateResultsTextFile(userInfo: UserInfo, totalScore: number, answers: Answers, inquietudes: string): string {
    let content = `Resultados del Diagnóstico Kairológico\n`;
    content += `======================================\n\n`;
    content += `Información del Usuario:\n`;
    content += `Nombre: ${userInfo.nombre}\n`;
    content += `Email: ${userInfo.email}\n`;
    content += `Ciudad: ${userInfo.ciudad}\n`;
    content += `País: ${userInfo.pais}\n\n`;
    content += `Suma Total: ${totalScore}\n\n`;
    content += `Notas:\n${inquietudes || 'Sin notas.'}\n\n`;
    content += `Respuestas:\n`;
    questions.forEach(q => {
        content += `P${q.id}: ${answers[q.id] || 'N/A'}\n`;
    });
    return content;
}

export async function sendEmails({ userInfo, totalScore, answers, adminEmail, inquietudes }: SendEmailParams) {
    const emailTransporter = await getEmailTransporter();
    const smtpUser = await getSecret('SMTP_USER');

    const userEmailHtml = `
      <html>
        <head>${getEmailStyles()}</head>
        <body>
          <div class="container">
            <div class="paragraph">
                <p>Hola ${userInfo.nombre},</p>
                <p>Hemos recibido tu Diagnóstico del Índice Kairológico de Coherencia.</p>
                <p><strong>¿Qué sucede ahora?</strong></p>
                <ul>
                    <li><strong>1. Revisión personal:</strong> Javier revisará tus respuestas personalmente.</li>
                    <li><strong>2. Sesión 1 a 1:</strong> Recibirás un correo para agendar tu sesión de 30 minutos.</li>
                </ul>
                <p>Con aprecio,<br>Javier de la Garza</p>
            </div>
            <hr />
            <p class="footer">Javier De La Garza - Diagnóstico Kairológico</p>
          </div>
        </body>
      </html>
    `;

    const adminEmailHtml = `
      <html>
        <head>${getEmailStyles()}</head>
        <body>
          <div class="container">
            <p class="paragraph">Nuevo diagnóstico completado por <strong>${userInfo.nombre}</strong> (${userInfo.email}).</p>
            <p class="paragraph">Los detalles están adjuntos en el archivo .txt.</p>
            <hr />
            <p class="footer">Sistema de Diagnóstico</p>
          </div>
        </body>
      </html>
    `;
    
    const resultsAttachment = generateResultsTextFile(userInfo, totalScore, answers, inquietudes);

    // Enviar correos secuencialmente para asegurar que errores individuales sean capturados
    try {
        await emailTransporter.sendMail({
            from: `"Javier De La Garza" <${smtpUser}>`,
            to: userInfo.email,
            cc: 'aeteracademy@gmail.com',
            subject: 'Tu Diagnóstico ha sido recibido',
            html: userEmailHtml,
        });

        await emailTransporter.sendMail({
            from: `"Diagnóstico Kairológico" <${smtpUser}>`,
            to: adminEmail,
            bcc: ['aeteracademy@gmail.com', 'dk@tecnologia-web.com'],
            subject: `Nuevo DK Resuelto: ${userInfo.nombre}`,
            html: adminEmailHtml,
            attachments: [
                {
                    filename: `resultados_${userInfo.nombre.replace(/\s/g, '_')}.txt`,
                    content: resultsAttachment,
                    contentType: 'text/plain'
                }
            ]
        });
    } catch (err: any) {
        console.error("Error sending emails:", err);
        throw err;
    }
}
