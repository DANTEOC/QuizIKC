import type { Question } from './types';

export const questions: Question[] = Array.from({ length: 72 }, (_, i) => ({
  id: i + 1,
  text: `Esta es la pregunta de ejemplo número ${i + 1}. ¿Qué puntuación le das del 1 al 10?`,
}));
