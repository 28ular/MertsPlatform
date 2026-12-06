import { api } from "../src/App/api";

async function getPages(path, key, params) {
  const items = [];
  let page = 1;
  let totalPages;
  do {
    const { data } = await api.get(path, { params: { ...params, page } });
    items.push(...data[key]);
    totalPages = data.totalPages;
    page += 1;
  } while (page <= totalPages);
  return items;
}

export const getTasks = (month) => getPages("/tasks", "tasks", { month, ordering: "order" });

export const getTaskById = async (id) => {
  const { data } = await api.get(`/tasks/${encodeURIComponent(id)}`);
  return data;
};

export const getTaskSubmissions = (taskId) =>
  getPages("/submissions", "submissions", { taskId, ordering: "-version" });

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
