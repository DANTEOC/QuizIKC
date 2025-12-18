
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
  try {
    await sendEmails(params);
    return { success: true };
  } catch (error: any) {
    console.error('Error in sendEmailsAction:', error);
    // Devuelve un objeto de error para que el cliente pueda manejarlo
    return { success: false, error: error.message || 'Error desconocido al enviar correos.' };
  }
}
