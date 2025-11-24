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
}

const PROJECT_ID = 'studio-8252597378-40218';

const secretManagerClient = new SecretManagerServiceClient();
let transporter: nodemailer.Transporter | null = null;

async function getSecret(secretName: string): Promise<string> {
    try {
        const name = `projects/${PROJECT_ID}/secrets/${secretName}/versions/latest`;
        const [version] = await secretManagerClient.accessSecretVersion({ name });
        const payload = version.payload?.data?.toString();
        if (!payload) {
            throw new Error(`Secret ${secretName} payload is empty.`);
        }
        return payload;
    } catch (error) {
        console.error(`Error accessing secret ${secretName}:`, error);
        throw new Error(`Could not access secret ${secretName}.`);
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
            secure: parseInt(port, 10) === 465, // true for 465, false for other ports
            auth: {
                user: user,
                pass: pass,
            },
        });
        
        return transporter;
    } catch (error) {
        console.error("Failed to create nodemailer transporter:", error);
        throw new Error("Could not configure email client.");
    }
}

const getEmailStyles = () => `
  <style>
    body { background-color: #f6f9fc; font-family: -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif; }
    .container { background-color: #ffffff; margin: 0 auto; padding: 20px 0 48px; border: 1px solid #e6ebf1; border-radius: 5px; }
    .heading { font-family: 'Cormorant Garamond', serif; color: #C9A15F; font-size: 28px; font-weight: 600; text-align: center; margin: 30px 0; }
    .subheading { font-family: 'Cormorant Garamond', serif; color: #454545; font-size: 22px; font-weight: 600; text-align: center; margin: 20px 0; }
    .paragraph { color: #525f7f; font-size: 16px; line-height: 24px; text-align: left; padding: 0 20px; }
    .scoreText { text-align: center; font-size: 18px; font-weight: bold; color: #454545; }
    .button { background-color: #C9A15F; border-radius: 3px; color: #fff; font-size: 16px; text-decoration: none; text-align: center; display: inline-block; padding: 12px 20px; margin: 20px auto; }
    .footer { color: #8898aa; font-size: 12px; line-height: 16px; text-align: center; }
    .qaBlock { margin-bottom: 16px; padding: 0 20px; }
    .questionText { font-size: 14px; color: #333; margin: 0 0 4px 0; }
    .answerText { font-size: 14px; color: #555; margin: 0; font-weight: bold; }
    hr { border-color: #e6ebf1; margin: 20px 0; }
  </style>
`;


export async function sendEmails({ userInfo, totalScore, answers, adminEmail }: SendEmailParams) {
  try {
    const emailTransporter = await getEmailTransporter();

    const questionsAndAnswers = questions.map(q => ({
      text: q.text,
      answer: (answers[q.id] || 'Sin respuesta').toString(),
    }));

    // User Email HTML
    const userEmailHtml = `
      <html>
        <head>${getEmailStyles()}</head>
        <body style="background-color: #f6f9fc;">
          <div class="container">
            <h1 class="heading">Diagnóstico de Coherencia</h1>
            <p class="paragraph">Hola ${userInfo.nombre},</p>
            <p class="paragraph">Gracias por completar el Diagnóstico de Coherencia. A continuación, te compartimos un resumen de tus resultados y el siguiente paso recomendado.</p>
            <div style="padding: 0 20px;">
              <h2 class="subheading">Resumen de Puntuación</h2>
              <p class="scoreText">Puntuación Final: <strong>${totalScore}</strong></p>
            </div>
            <hr />
            <div style="text-align: center;">
              <h2 class="subheading">¿Listo para el siguiente paso?</h2>
              <p class="paragraph">Ahora que tienes tus resultados, el siguiente paso es tener una conversación para explorarlos en profundidad.</p>
              <a href="https://tidycal.com/javierdelagarza/cita" class="button">Agendar mi cita con Javier de la Garza</a>
            </div>
            <hr />
            <p class="footer">Javier De La Garza - Brújula Kairológica</p>
          </div>
        </body>
      </html>
    `;

    // Admin Email HTML
    const adminEmailHtml = `
      <html>
        <head>${getEmailStyles()}</head>
        <body style="background-color: #f6f9fc;">
          <div class="container">
            <h1 class="heading">Diagnóstico de Coherencia</h1>
            <p class="paragraph">Un usuario ha completado el diagnóstico. Aquí están los detalles:</p>
            <hr/>
            <div>
              <h2 class="subheading">Información del Usuario</h2>
              <p class="paragraph"><strong>Nombre:</strong> ${userInfo.nombre}</p>
              <p class="paragraph"><strong>Email:</strong> ${userInfo.email}</p>
            </div>
            <hr/>
             <div>
              <h2 class="subheading">Respuestas Detalladas</h2>
              ${questionsAndAnswers.map((item, index) => `
                <div class="qaBlock">
                  <p class="questionText"><strong>P${index + 1}:</strong> ${item.text}</p>
                  <p class="answerText"><strong>Respuesta:</strong> ${item.answer}</p>
                </div>
              `).join('')}
            </div>
            <hr />
            <p class="footer">Javier De La Garza - Brújula Kairológica</p>
          </div>
        </body>
      </html>
    `;

    const userPromise = emailTransporter.sendMail({
      from: `"Javier De La Garza" <${await getSecret('SMTP_USER')}>`,
      to: userInfo.email,
      subject: 'Tus Resultados del Diagnóstico de Coherencia',
      html: userEmailHtml,
    });

    const adminPromise = emailTransporter.sendMail({
      from: `"Diagnóstico Kairológico" <${await getSecret('SMTP_USER')}>`,
      to: adminEmail,
      subject: `Nuevo Resultado de Quiz: ${userInfo.nombre}`,
      html: adminEmailHtml,
    });

    const [userResponse, adminResponse] = await Promise.all([userPromise, adminPromise]);

  } catch (error: any) {
    console.error('Error catastrófico al intentar enviar los correos con Nodemailer:', error);
    throw new Error('Error al enviar los correos.');
  }
}
