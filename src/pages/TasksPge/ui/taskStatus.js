export const STATUS_META = {
  NONE: { label: "Новая", key: "new", filter: "NONE", action: "Выполнить" },
  SENT: { label: "Отправлено", key: "review", filter: "REVIEW", action: "Открыть" },
  IN_REVIEW: { label: "На проверке", key: "review", filter: "REVIEW", action: "Открыть" },
  REVISION: { label: "На доработку", key: "revision", filter: "REVISION", action: "Доработать" },
  ACCEPTED: { label: "Принято", key: "accepted", filter: "ACCEPTED", action: "Просмотр" },
};

export function getTaskStatus(task) {
  const status = (task.mySubmission ?? task.submission)?.status;
  return Object.hasOwn(STATUS_META, status) ? status : "NONE";
}
