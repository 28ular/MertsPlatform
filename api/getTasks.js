import { api } from "../src/App/api";

export const getTasks = async ({ signal }) => {
  const tasks = [];
  let page = 1;
  let totalPages;

  do {
    const { data } = await api.get("/tasks", {
      params: { page, ordering: "order" },
      signal,
    });
    tasks.push(...data.tasks);
    totalPages = data.totalPages;
    page += 1;
  } while (page <= totalPages);

  return tasks;
};

export const getTaskById = async (id, signal) => {
  const { data } = await api.get(`/tasks/${encodeURIComponent(id)}`, { signal });
  return data.task ?? data;
};

export const validateGithub = async (solutionLink) => {
  const { data } = await api.post("/submissions/validate-github", { solutionLink });
  return data;
};

export const submitTask = async (id, { solutionLink, comment }) => {
  const { data } = await api.post(`/tasks/${encodeURIComponent(id)}/submissions`, {
    solutionLink,
    comment: comment || undefined,
  });
  return data;
};

export const applyDeadlineBoost = async (id) => {
  const { data } = await api.post(`/tasks/${encodeURIComponent(id)}/apply-deadline-boost`);
  return data;
};
