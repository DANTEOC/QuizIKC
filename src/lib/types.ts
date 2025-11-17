export type Question = {
  id: number;
  text: string;
};

export type Answers = {
  [questionId: number]: number;
};

export type UserInfo = {
  firstName: string;
  lastName: string;
  whatsapp: string;
  email: string;
};

export type Category = {
  name: string;
  questions: number[];
};
