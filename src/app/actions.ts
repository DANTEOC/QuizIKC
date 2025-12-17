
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
  // We wrap this in a try/catch to ensure that if the email server fails,
  // it doesn't crash the entire server action. We'll log the error on the server.
  try {
    await sendEmails(params);
  } catch (error) {
    console.error('Error executing sendEmails from server action:', error);
    // We don't re-throw the error to the client.
    // The client-side operation should be considered successful even if emails fail.
  }
}
