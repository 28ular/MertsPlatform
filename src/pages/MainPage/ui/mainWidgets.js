import { api } from "../../../App/api.js";
import { getGroupLeaderboard } from "../../../../api/community.js";

async function getCurrentLessons(month, signal) {
  const lessons = [];
  let page = 1;
  let totalPages;

  do {
    const { data } = await api.get("/lessons", {
      params: { month, page, limit: 200, ordering: "order" },
      signal,
    });
    lessons.push(...data.lessons);
    totalPages = data.totalPages;
    page += 1;
  } while (page <= totalPages);

  return lessons;
}

async function getPersonalRank(id, signal) {
  let page = 1;
  let totalPages;

  do {
    const { data } = await api.get("/leaderboard", { params: { page, limit: 200 }, signal });
    const student = data.leaderboard.find((entry) => entry.id === id);
    if (student) return student.rank;
    totalPages = data.totalPages;
    page += 1;
  } while (page <= totalPages);

  return null;
}

const valueOrUndefined = (result) => result.status === "fulfilled" ? result.value : undefined;
const normalizeGroup = (group = "") => group.replaceAll(" ", "").toLowerCase();

export async function getMainWidgets(user, month, signal) {
  const [lessons, roadmap, personalRank, groups, hackathons] = await Promise.allSettled([
    getCurrentLessons(month, signal),
    api.get("/roadmap", { signal }).then(({ data }) => data),
    user.role === "STUDENT" ? getPersonalRank(user.id, signal) : null,
    getGroupLeaderboard({ signal }),
    api.get("/hackathons", { signal }).then(({ data }) => data.hackathons),
  ]);

  const group = normalizeGroup(user.groupNumber ?? "");
  const groupRank = valueOrUndefined(groups)?.find((entry) =>
    group && normalizeGroup(entry.groupNumber) === group,
  )?.rank;

  return {
    lessons: valueOrUndefined(lessons),
    roadmap: valueOrUndefined(roadmap),
    personalRank: valueOrUndefined(personalRank),
    groupRank: groups.status === "fulfilled" ? groupRank ?? null : undefined,
    hackathon: valueOrUndefined(hackathons)?.find((item) => item.status === "ACTIVE"),
  };
}
