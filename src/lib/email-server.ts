'use server';

import nodemailer from 'nodemailer';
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
        
        console.log("Nodemailer transporter created successfully.");
        return transporter;
    } catch (error) {
        console.error("Failed to create nodemailer transporter:", error);
        throw new Error("Could not configure email client.");
    }
}

export async function sendEmails({ userInfo, totalScore, answers, adminEmail }: SendEmailParams) {
  try {
    const emailTransporter = await getEmailTransporter();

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

    console.log('Correo para usuario enviado:', userResponse.response);
    console.log('Correo para admin enviado:', adminResponse.response);

  } catch (error: any) {
    console.error('Error catastrófico al intentar enviar los correos con Nodemailer:', error);
    throw new Error('Error al enviar los correos.');
  }
}
