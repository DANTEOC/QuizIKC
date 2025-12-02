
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
  } catch (error) {
    console.error('Error executing sendEmails action:', error);
    // Re-throw the error to be caught by the calling client component
    throw new Error('Failed to send emails via server action.');
  }
}
