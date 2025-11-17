'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { UserInfo, Answers, Question, Category } from '@/lib/types';
import { render } from '@react-email/render';
import { ResultsEmail } from '@/emails/results-email';
import { Resend } from 'resend';

const SendResultsInputSchema = z.object({
  userInfo: z.any(), // Using any for complex nested types not easily representable in Zod for this context.
  answers: z.any(),
  questions: z.any(),
  categories: z.any(),
});

type SendResultsInput = {
  userInfo: UserInfo;
  answers: Answers;
  questions: Question[];
  categories: Category[];
};

export async function sendResults(input: SendResultsInput): Promise<void> {
  await sendResultsFlow(input);
}

const sendResultsFlow = ai.defineFlow(
  {
    name: 'sendResultsFlow',
    inputSchema: SendResultsInputSchema,
    outputSchema: z.void(),
  },
  async (input) => {
    const { userInfo, answers, questions, categories } = input as SendResultsInput;

    const categoryScores = categories.map(category => {
        const score = category.questions.reduce((sum, qId) => {
          return sum + (answers[qId] || 0);
        }, 0);
        return { name: category.name, score };
      });
  
    const totalScore = categoryScores.reduce((sum, item) => sum + item.score, 0);

    const questionsAndAnswers = questions.map(q => ({
        text: q.text,
        answer: answers[q.id] || 'N/A'
    }));
    
    const sendEmailTool = ai.defineTool(
        {
          name: 'sendEmail',
          description: 'Sends an email using Resend.',
          inputSchema: z.object({
            to: z.string(),
            from: z.string(),
            subject: z.string(),
            html: z.string(),
          }),
          outputSchema: z.void(),
        },
        async ({ to, from, subject, html }) => {
          const resend = new Resend(process.env.RESEND_API_KEY);
          try {
            await resend.emails.send({ from, to, subject, html });
            console.log(`Email sent to ${to} with subject "${subject}"`);
          } catch (error) {
            console.error("Error sending email:", error);
            // Optionally re-throw or handle the error as needed
            throw new Error('Failed to send email');
          }
        }
    );

    const adminEmailHtml = render(
      ResultsEmail({
        name: `${userInfo.firstName} ${userInfo.lastName}`,
        totalScore,
        categoryScores,
        questionsAndAnswers,
        forAdmin: true,
        userInfo
      })
    );

    await sendEmailTool({
        to: 'diagnostico@javierdelagarza.com',
        from: 'Resultados del Quiz <onboarding@resend.dev>',
        subject: `Nuevos resultados del quiz de: ${userInfo.firstName} ${userInfo.lastName}`,
        html: adminEmailHtml,
    });

    const userEmailHtml = render(
        ResultsEmail({
          name: userInfo.firstName,
          totalScore,
          categoryScores,
          questionsAndAnswers: [], // Don't send detailed answers to the user
          forAdmin: false
        })
    );
      
    await sendEmailTool({
        to: userInfo.email,
        from: 'Resultados del Diagnóstico <onboarding@resend.dev>',
        subject: 'Tus resultados del Diagnóstico de Coherencia',
        html: userEmailHtml,
    });
  }
);
