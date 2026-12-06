import { api } from "../src/App/api.js";

export async function getLes({ signal }) {
  const lessons = [];
  let page = 1;
  let totalPages;

  do {
    const { data } = await api.get("/lessons", { params: { page, limit: 200 }, signal });
    lessons.push(...data.lessons);
    totalPages = data.totalPages;
    page += 1;
  } while (page <= totalPages);

  return lessons;
}
