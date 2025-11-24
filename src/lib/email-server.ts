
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
    .container { background-color: #ffffff; margin: 0 auto; padding: 20px 0 48px; border: 1px solid #e6ebf1; border-radius: 5px; max-width: 600px; }
    .heading { font-family: 'Cormorant Garamond', serif; color: #C9A15F; font-size: 28px; font-weight: 600; text-align: center; margin: 30px 0; }
    .subheading { font-family: 'Cormorant Garamond', serif; color: #454545; font-size: 22px; font-weight: 600; text-align: left; margin: 20px 0; padding: 0 20px; }
    .paragraph { color: #525f7f; font-size: 16px; line-height: 24px; text-align: left; padding: 0 20px; }
    .scoreText { text-align: center; font-size: 18px; font-weight: bold; color: #454545; }
    .button { background-color: #C9A15F; border-radius: 3px; color: #fff !important; font-size: 16px; text-decoration: none; text-align: center; display: inline-block; padding: 12px 20px; margin: 20px auto; }
    .footer { color: #8898aa; font-size: 12px; line-height: 16px; text-align: center; }
    .qaBlock { margin-bottom: 16px; padding: 0 20px; }
    .questionText { font-size: 14px; color: #333; margin: 0 0 4px 0; }
    .answerText { font-size: 14px; color: #555; margin: 0; font-weight: bold; }
    .list-item { margin-bottom: 15px; }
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
            <p class="paragraph">Hola ${userInfo.nombre}, hemos recibido el Diagnóstico del Indice Kairológico de Coherencia que completaste, y la puntuación final que tienes es: <strong>${totalScore}</strong>.</p>
            
            <h2 class="subheading">¿Qué sigue?</h2>
            <div class="paragraph">
                <div class="list-item">1.- <strong>Javier recibe y revisa tus resultados</strong><br/>Cuando termines el cuestionario, Javier recibirá automáticamente tus respuestas y comenzará a preparar tu reporte personalizado.</div>
                <div class="list-item">2.- <strong>Recibirás un correo para agendar tu sesión 1 a 1</strong><br/>Una vez que Javier tenga listo tu reporte, te enviará un correo con:<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;  2.1 - el resumen de tus resultados<br/>
                &nbsp;&nbsp;&nbsp;&nbsp;  2.2 - y un enlace para que elijas el horario de tu sesión individual de 30 minutos.</div>
                <div class="list-item">3.- <strong>Sesión 1 a 1: Conversación y claridad</strong><br/>En la sesión revisarán juntos tu Índice, pondrán en palabras lo que estás viviendo por dentro y trazarán tus siguientes pasos.<br/>Ahí Javier te presentará, si resuena contigo, el proceso <strong>“En busca de Kairós”</strong> como camino de acompañamiento.</div>
            </div>

            <div style="text-align: center; margin-top: 30px;">
              <a href="https://www.javierdelagarza.online" class="button">Diagnóstico Kairológico</a>
            </div>
            <hr />
            <p class="footer">Javier De La Garza - Diagnostico Kairológico</p>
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
            <h1 class="heading">Diagnóstico Kairológico de Coherencia</h1>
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
            <p class="footer">Javier De La Garza - Diagnóstico Kairológico</p>
          </div>
        </body>
      </html>
    `;

    const userPromise = emailTransporter.sendMail({
      from: `"Javier De La Garza" <${await getSecret('SMTP_USER')}>`,
      to: userInfo.email,
      subject: 'Diagnóstico del Índice Kairológico de Coherencia',
      html: userEmailHtml,
    });

    const adminPromise = emailTransporter.sendMail({
      from: `"Diagnóstico Kairológico" <${await getSecret('SMTP_USER')}>`,
      to: adminEmail,
      subject: `Nuevo DK Resuelto: ${userInfo.nombre}`,
      html: adminEmailHtml,
    });

    await Promise.all([userPromise, adminPromise]);

  } catch (error: any) {
    console.error('Error catastrófico al intentar enviar los correos con Nodemailer:', error);
    throw new Error('Error al enviar los correos.');
  }
}
