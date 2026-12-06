const statusMeta = {
  NONE: { label: "Новая", key: "new", filter: "NONE", action: "Выполнить" },
  SENT: { label: "Отправлено", key: "review", filter: "REVIEW", action: "Открыть" },
  IN_REVIEW: { label: "На проверке", key: "review", filter: "REVIEW", action: "Открыть" },
  REVISION: { label: "На доработку", key: "revision", filter: "REVISION", action: "Доработать" },
  ACCEPTED: { label: "Принято", key: "accepted", filter: "ACCEPTED", action: "Просмотр" },
};

export function getTaskMeta(task) {
  return statusMeta[(task.mySubmission ?? task.submission)?.status] ?? statusMeta.NONE;
}

export function getTaskDeadline(task) {
  return task.personalDeadline ?? task.deadline;
}

export const deadlineFormat = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "short",
  timeStyle: "short",
});
