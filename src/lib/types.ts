
export type Question = {
  id: number;
  text: string;
};

export type Answers = {
  [questionId: number]: number;
};

export type UserInfo = {
  nombre: string;
  email: string;
};

export type Category = {
  name: string;
  questions: number[];
};

export type CategoryScore = {
  name: string;
  score: number;
};

export type QuizResult = {
  id?: string;
  userId: string;
  userInfo: UserInfo;
  answers: Answers;
  totalScore: number;
  createdAt: Date;
};

export type UserProfile = {
  email: string;
  nombre: string;
  quizAttempts: number;
};
