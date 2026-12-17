export const modes = {
  all: "Tất cả câu hỏi",
  random: "Ngẫu nhiên",
  range: "Theo khoảng",
  todo: "Chưa làm",
  wrong: "Đã làm sai",
  marked: "Đã đánh dấu",
  continuous: "Làm một mạch",
};
export type Mode = keyof typeof modes;
export type Settings = {
  mode: Mode;
  from: number;
  to: number;
  count: number;
  shuffle: boolean;
};
