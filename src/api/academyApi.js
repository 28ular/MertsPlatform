import { api } from "../App/api.js";

export const ROLE_LABELS = {
  OWNER: "Руководитель",
  CURATOR: "Куратор",
  SENIOR_MENTOR: "Старший ментор",
  MENTOR: "Ментор",
  STUDENT: "Ученик",
};

export const ROLE_HOME = {
  OWNER: "/workspace/owner",
  CURATOR: "/workspace/curator",
  SENIOR_MENTOR: "/workspace/senior",
  MENTOR: "/workspace/mentor",
  STUDENT: "/main",
};

export function normalizeRole(role) {
  const up = String(role || "STUDENT").trim().toUpperCase();
  return up === "ADMIN" ? "OWNER" : up in ROLE_LABELS ? up : "STUDENT";
}

export function getActiveRole(profile) {
  const raw = profile?.activeRole ?? profile?.user?.activeRole ?? profile?.user?.role ?? "STUDENT";
  return normalizeRole(raw);
}

export function getAvailableRoles(profile) {
  const list = profile?.availableRoles ?? profile?.user?.availableRoles;
  if (Array.isArray(list) && list.length > 0) {
    return [...new Set(list.map(normalizeRole))];
  }
  return [getActiveRole(profile)];
}

// Auth & Role switcher
export const switchRole = (role) => api.post("/auth/switch-role", { role }).then((r) => r.data);

// Workspace RBAC
export const getWorkspaceOverview = () => api.get("/workspace/overview").then((r) => r.data);
export const getWorkspaceGroups = () => api.get("/workspace/groups").then((r) => r.data);
export const createWorkspaceGroup = (data) => api.post("/workspace/groups", data).then((r) => r.data);
export const updateWorkspaceGroup = (id, data) => api.patch(`/workspace/groups/${id}`, data).then((r) => r.data);
export const deleteWorkspaceGroup = (id) => api.delete(`/workspace/groups/${id}`).then((r) => r.data);
export const getWorkspaceMentors = () => api.get("/workspace/mentors").then((r) => r.data);
export const getWorkspaceSubmissions = (status) =>
  api.get("/workspace/submissions", { params: status ? { status } : {} }).then((r) => r.data);
export const reviewSubmission = (id, data) => api.patch(`/submissions/${id}`, data).then((r) => r.data);

export const getAdminUsers = (params = {}) => api.get("/admin/users", { params }).then((r) => r.data);
export const createAdminUser = (data) => api.post("/admin/users", data).then((r) => r.data);
export const updateAdminUserRole = (id, role) => api.patch(`/admin/users/${id}/role`, { role }).then((r) => r.data);

// GeekCoins & Payouts
export const getStudentGeekCoins = () => api.get("/geekcoin/student/current").then((r) => r.data);
export const getMentorAccount = () => api.get("/geekcoin/mentor/account").then((r) => r.data);
export const transferGeekCoins = (data) => api.post("/geekcoin/transfer", data).then((r) => r.data);
export const payoutMentor = (mentorId, data) => api.post(`/geekcoin/mentor/${mentorId}/payout`, data).then((r) => r.data);

// Tabel & Discount Regulation
export const getTabel = (params = {}) => api.get("/tabel", { params }).then((r) => r.data);
export const setAttendance = (data) => api.post("/tabel/attendance", data).then((r) => r.data);
export const setStandUp = (data) => api.post("/tabel/standup", data).then((r) => r.data);
export const setControlWork = (data) => api.post("/tabel/control-works", data).then((r) => r.data);
export const getDiscountRegulations = () => api.get("/discount-regulation").then((r) => r.data);
export const createDiscountRegulation = (data) => api.post("/discount-regulation", data).then((r) => r.data);
export const updateDiscountRegulation = (id, data) => api.patch(`/discount-regulation/${id}`, data).then((r) => r.data);

// Schedule & QR Check-in
export const getSchedule = (groupId) =>
  api.get("/schedule", { params: groupId ? { groupId } : {} }).then((r) => r.data);
export const scheduleQueryOptions = (profile) => ({
  queryKey: ["schedule", profile?.user?.id, getActiveRole(profile)],
  queryFn: () => getSchedule(),
  enabled: Boolean(profile?.user),
});
export const createScheduleSession = (data) => api.post("/schedule", data).then((r) => r.data);
export const deleteScheduleSession = (id) => api.delete(`/schedule/${id}`).then((r) => r.data);
export const qrCheckin = (qrToken) => api.post("/schedule/qr-checkin", { qrToken }).then((r) => r.data);

// Help Requests
export const getHelpRequests = () => api.get("/help-requests").then((r) => r.data);
export const createHelpRequest = (data) => api.post("/help-requests", data).then((r) => r.data);
export const claimHelpRequest = (id) => api.post(`/help-requests/${id}/claim`, {}).then((r) => r.data);
export const resolveHelpRequest = (id, data) => api.post(`/help-requests/${id}/resolve`, data).then((r) => r.data);

// Task AI Check & Submissions History
export const runTaskAiCheck = (taskId) => api.post(`/tasks/${taskId}/ai-check`, {}).then((r) => r.data);
export const getTaskSubmissionsHistory = (taskId) => api.get(`/tasks/${taskId}/submissions`).then((r) => r.data);

// Assistant
export const getAssistantChats = () => api.get("/assistant/chats").then((r) => r.data);
export const createAssistantChat = (title) => api.post("/assistant/chats", { title }).then((r) => r.data);
export const getAssistantMessages = (id) => api.get(`/assistant/chats/${id}/messages`).then((r) => r.data);
export const askAssistant = (id, message) => api.post(`/assistant/chats/${id}/messages`, { message }).then((r) => r.data);

// Notifications
export const getNotifications = () => api.get("/notifications").then((r) => r.data);
export const markNotificationRead = (id) => api.post(`/notifications/${id}/read`, {}).then((r) => r.data);
export const markAllNotificationsRead = () => api.post("/notifications/read-all", {}).then((r) => r.data);

// Chats
export const getChats = () => api.get("/chats").then((r) => r.data);
export const createChat = (data) => api.post("/chats", data).then((r) => r.data);
export const getChatMessages = (id) => api.get(`/chats/${id}/messages`).then((r) => r.data);
export const sendChatMessage = (id, content) => api.post(`/chats/${id}/messages`, { content }).then((r) => r.data);

// Quizzes
export const getLessonQuiz = (lessonId) => api.get(`/lessons/${lessonId}/quiz`).then((r) => r.data);
export const submitLessonQuiz = (lessonId, answers) =>
  api.post(`/lessons/${lessonId}/quiz/submit`, { answers }).then((r) => r.data);

// Documents, Referrals, Feedback
export const getProfileDocuments = () => api.get("/profile/documents").then((r) => r.data);
export const createProfileDocument = (data) => api.post("/profile/documents", data).then((r) => r.data);
export const getReferrals = () => api.get("/referrals").then((r) => r.data);
export const applyReferral = (code) => api.post("/referrals/apply", { code }).then((r) => r.data);
export const approveReferral = (id) => api.post(`/referrals/${id}/approve`, {}).then((r) => r.data);
export const getFeedback = () => api.get("/feedback").then((r) => r.data);
export const createFeedback = (data) => api.post("/feedback", data).then((r) => r.data);
export const replyFeedback = (id, data) => api.patch(`/feedback/${id}`, data).then((r) => r.data);
