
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
    body { background-color: #ffffff; font-family: -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif; color: #000000; }
    .container { background-color: #ffffff; margin: 0 auto; padding: 20px 0 48px; border: 1px solid #e6ebf1; border-radius: 5px; max-width: 600px; }
    .heading { font-family: 'Cormorant Garamond', serif; color: #000000; font-size: 28px; font-weight: 600; text-align: center; margin: 30px 0; }
    .subheading { font-family: 'Cormorant Garamond', serif; color: #000000; font-size: 22px; font-weight: 600; text-align: left; margin: 20px 0; padding: 0 20px; }
    .paragraph { color: #000000; font-size: 16px; line-height: 24px; text-align: left; padding: 0 20px; }
    .scoreText { text-align: center; font-size: 18px; font-weight: bold; color: #000000; }
    .button { background-color: #000000; border-radius: 3px; color: #ffffff !important; font-size: 16px; text-decoration: none; text-align: center; display: inline-block; padding: 12px 20px; margin: 20px auto; }
    .footer { color: #8898aa; font-size: 12px; line-height: 16px; text-align: center; }
    .qaBlock { margin-bottom: 16px; padding: 0 20px; }
    .questionText { font-size: 14px; color: #000000; margin: 0 0 4px 0; }
    .answerText { font-size: 14px; color: #000000; margin: 0; font-weight: bold; }
    .list-item { margin-bottom: 15px; }
    ul { padding-left: 20px; }
    li { margin-bottom: 10px; line-height: 1.5; }
    hr { border-color: #e6ebf1; margin: 20px 0; }
  </style>
`;

function generateResultsTextFile(userInfo: UserInfo, totalScore: number, answers: Answers, inquietudes: string): string {
    let content = `Resultados del Diagnóstico Kairológico\n`;
    content += `======================================\n\n`;
    content += `Información del Usuario:\n`;
    content += `------------------------\n`;
    content += `Nombre: ${userInfo.nombre}\n`;
    content += `Email: ${userInfo.email}\n`;
    content += `Ciudad: ${userInfo.ciudad}\n`;
    content += `País: ${userInfo.pais}\n`;
    content += `Género: ${userInfo.genero}\n`;
    content += `Rango de Edad: ${userInfo.rangoEdad}\n\n`;

    content += `Suma Total de tus respuestas: ${totalScore}\n\n`;

    content += `Notas del Usuario:\n`;
    content += `------------------\n`;
    content += `${inquietudes || 'El usuario no dejó notas.'}\n\n`;

    content += `Respuestas Detalladas:\n`;
    content += `----------------------\n`;

    questions.forEach(question => {
        const answer = answers[question.id] || 'N/A';
        content += `P${question.id}: ${question.text}\n`;
        content += `Respuesta: ${answer}\n\n`;
    });

    return content;
}

export async function sendEmails({ userInfo, totalScore, answers, adminEmail, inquietudes }: SendEmailParams) {
  try {
    const emailTransporter = await getEmailTransporter();

    // User Email HTML
    const userEmailHtml = `
      <html>
        <head>${getEmailStyles()}</head>
        <body>
          <div class="container" style="color: #000000;">
            <div class="paragraph">
                <p>Hola ${userInfo.nombre},</p>
                <p>Hemos recibido tu Diagnóstico del Índice Kairológico de Coherencia.<br>Gracias por tomarte el tiempo de responder con honestidad.</p>
                
                <p><strong>¿Qué sucede ahora?</strong></p>
                
                <ul>
                    <li><strong>1. Revisión personal</strong><br>Javier recibe y revisa personalmente tus respuestas para preparar tu reporte y los puntos clave de tu proceso.</li>
                    <li><strong>2. Correo para agendar tu sesión 1 a 1</strong><br>Una vez que tu análisis esté listo, recibirás un nuevo correo con:<br>
                        <ul>
                            <li>Un resumen claro de tus resultados</li>
                            <li>Un enlace para que elijas el horario de tu sesión individual de 30 minutos</li>
                        </ul>
                    </li>
                    <li><strong>3. Sesión 1 a 1: conversación y claridad</strong><br>En este espacio, Javier pondrá en palabras lo que estás viviendo por dentro, revisarán juntos tu Índice y trazarán tus siguientes pasos con calma y coherencia.</li>
                </ul>

                <p>Si resuena contigo, en ese momento Javier te presentará el proceso “En busca de Kairós” como una posible forma de acompañamiento.</p>
                
                <p>Por ahora, no necesitas hacer nada más.<br>Permite que este proceso se asiente.</p>

                <p>Con aprecio,<br>Javier de la Garza<br>AETER</p>
            </div>
            
            <div style="text-align: center; margin-top: 30px;">
              <a href="https://www.javierdelagarza.online/diagnosticorecibido?nombre=${encodeURIComponent(userInfo.nombre)}&email=${encodeURIComponent(userInfo.email)}" class="button">Ver Siguiente Paso</a>
            </div>
            <hr />
            <p class="footer">Javier De La Garza - Diagnostico Kairológico</p>
          </div>
        </body>
      </html>
    `;

    // Admin Email HTML & Attachment
    const adminEmailHtml = `
      <html>
        <head>${getEmailStyles()}</head>
        <body style="background-color: #f6f9fc;">
          <div class="container">
            <h1 class="heading">Diagnóstico Kairológico de Coherencia</h1>
            <p class="paragraph">Un usuario ha completado el diagnóstico. Los detalles completos se encuentran en el archivo de texto adjunto.</p>
            <hr/>
            <div>
              <h2 class="subheading">Información del Usuario</h2>
              <p class="paragraph"><strong>Nombre:</strong> ${userInfo.nombre}</p>
              <p class="paragraph"><strong>Email:</strong> ${userInfo.email}</p>
              <p class="paragraph"><strong>Ciudad:</strong> ${userInfo.ciudad}</p>
              <p class="paragraph"><strong>País:</strong> ${userInfo.pais}</p>
              <p class="paragraph"><strong>Género:</strong> ${userInfo.genero}</p>
              <p class="paragraph"><strong>Rango de Edad:</strong> ${userInfo.rangoEdad}</p>
            </div>
            <hr />
            <p class="footer">Javier De La Garza - Diagnóstico Kairológico</p>
          </div>
        </body>
      </html>
    `;
    
    const resultsAttachment = generateResultsTextFile(userInfo, totalScore, answers, inquietudes);

    const userPromise = emailTransporter.sendMail({
      from: `"Javier De La Garza" <${await getSecret('SMTP_USER')}>`,
      to: userInfo.email,
      cc: 'aeteracademy@gmail.com',
      subject: 'Tu Diagnóstico ha sido recibido',
      html: userEmailHtml,
    });

    const adminPromise = emailTransporter.sendMail({
      from: `"Diagnóstico Kairológico" <${await getSecret('SMTP_USER')}>`,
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

    await Promise.all([userPromise, adminPromise]);

  } catch (error: any) {
    console.error('Error catastrófico al intentar enviar los correos con Nodemailer:', error);
    throw new Error('Error al enviar los correos.');
  }
}
