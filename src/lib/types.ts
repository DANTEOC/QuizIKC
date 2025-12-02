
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
  ciudad: string;
  pais: string;
  genero: 'F' | 'M' | 'NB' | 'ND';
  rangoEdad: '18_24' | '25_34' | '35_44' | '45_54' | '55_64' | '65_mas';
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
  inquietudes: string;
  createdAt: any;
};

export type UserProfile = {
  id?: string;
  email: string;
  nombre: string;
  quizAttempts: number;
};
