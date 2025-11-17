export type Question = {
  id: number;
  text: string;
};

export type Answers = {
  [questionId: number]: number;
};
