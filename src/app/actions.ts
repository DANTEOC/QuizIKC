
'use server';

import { sendEmails } from '@/lib/email-server';
import type { Answers, UserInfo } from '@/lib/types';

interface SendEmailParams {
  userInfo: UserInfo;
  totalScore: number;
  answers: Answers;
  adminEmail: string;
  inquietudes: string;
}

export async function sendEmailsAction(params: SendEmailParams) {
  // Se elimina el try/catch para que los errores se propaguen al llamador.
  // Esto permite que el componente de la interfaz de usuario maneje el error
  // y notifique al usuario si el envío de correos falla.
  await sendEmails(params);
}
