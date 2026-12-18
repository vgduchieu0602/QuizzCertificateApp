export const modes = {
  all: "Tất cả câu hỏi",
  random: "Ngẫu nhiên",
  range: "Theo khoảng",
  todo: "Chưa làm",
  wrong: "Đã làm sai",
  marked: "Đã đánh dấu",
};
export const feedbackLabels = {
  immediate: "Sau mỗi câu",
  deferred: "Sau khi nộp bài",
};
export type Feedback = keyof typeof feedbackLabels;
export type Mode = keyof typeof modes;
export type Settings = {
  mode: Mode;
  feedback: Feedback;
  from: number;
  to: number;
  count: number;
  shuffle: boolean;
};
