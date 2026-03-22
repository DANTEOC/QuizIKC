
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

// Inicialización perezosa para evitar errores en el arranque o build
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
        if (!payload) throw new Error(`El secreto ${secretName} está vacío.`);
        return payload;
    } catch (error: any) {
        console.error(`Error de Secret Manager (${secretName}):`, error.message);
        throw new Error(`Error de configuración: No se pudo obtener ${secretName}.`);
    }
}

async function getEmailTransporter(): Promise<nodemailer.Transporter> {
    if (transporter) return transporter;

    try {
        const host = await getSecret('SMTP_HOST');
        const port = await getSecret('SMTP_PORT');
        const user = await getSecret('SMTP_USER');
        const pass = await getSecret('SMTP_PASS');

        transporter = nodemailer.createTransport({
            host: host,
            port: parseInt(port, 10),
            secure: parseInt(port, 10) === 465,
            auth: { user, pass },
            connectionTimeout: 10000,
        });
        
        return transporter;
    } catch (error: any) {
        throw new Error("No se pudo configurar el transporte de correo. Revisa tus secretos SMTP.");
    }
}

const getEmailStyles = () => `
  <style>
    body { background-color: #ffffff; font-family: sans-serif; color: #000000; padding: 20px; }
    .container { border: 1px solid #e6ebf1; border-radius: 5px; padding: 20px; max-width: 600px; margin: 0 auto; }
    .paragraph { font-size: 16px; line-height: 1.5; }
    .footer { color: #8898aa; font-size: 12px; margin-top: 20px; text-align: center; }
  </style>
`;

function generateResultsTextFile(userInfo: UserInfo, totalScore: number, answers: Answers, inquietudes: string): string {
    let content = `Resultados del Diagnóstico Kairológico\n`;
    content += `======================================\n\n`;
    content += `Usuario: ${userInfo.nombre} (${userInfo.email})\n`;
    content += `Ubicación: ${userInfo.ciudad}, ${userInfo.pais}\n`;
    content += `Puntuación: ${totalScore}\n\n`;
    content += `Notas: ${inquietudes || 'Sin notas.'}\n\n`;
    content += `Detalle:\n`;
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
            <p>Hola <strong>${userInfo.nombre}</strong>,</p>
            <p>Hemos recibido tu Diagnóstico del Índice Kairológico de Coherencia con éxito.</p>
            <p>Javier de la Garza revisará tus resultados y pronto recibirás noticias para agendar tu sesión personal.</p>
            <p>Con aprecio,<br>Javier de la Garza</p>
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
            <p>Nuevo diagnóstico recibido:</p>
            <ul>
                <li><strong>Nombre:</strong> ${userInfo.nombre}</li>
                <li><strong>Email:</strong> ${userInfo.email}</li>
                <li><strong>Puntuación:</strong> ${totalScore}</li>
            </ul>
            <p>Se adjunta el archivo con el detalle de las respuestas.</p>
          </div>
        </body>
      </html>
    `;
    
    const resultsAttachment = generateResultsTextFile(userInfo, totalScore, answers, inquietudes);

    try {
        // Enviamos los correos secuencialmente para un mejor rastreo de errores
        await emailTransporter.sendMail({
            from: `"Javier De La Garza" <${smtpUser}>`,
            to: userInfo.email,
            subject: 'Tu Diagnóstico ha sido recibido',
            html: userEmailHtml,
        });

        await emailTransporter.sendMail({
            from: `"Diagnóstico Kairológico" <${smtpUser}>`,
            to: adminEmail,
            bcc: ['aeteracademy@gmail.com', 'dk@tecnologia-web.com'],
            subject: `Nuevo DK Resuelto: ${userInfo.nombre}`,
            html: adminEmailHtml,
            attachments: [{
                filename: `resultados_${userInfo.nombre.replace(/\s/g, '_')}.txt`,
                content: resultsAttachment
            }]
        });
    } catch (err: any) {
        console.error("Error crítico enviando correos:", err.message);
        throw err;
    }
}
