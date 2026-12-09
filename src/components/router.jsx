import { lazy, Suspense } from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { Layout } from "./Layout.jsx";
import { Loader } from "./Loader.jsx";
import { NotFound } from "./NotFound.jsx";
import { Login, LoginRedirect } from "../pages/LoginPage/ui/Login.jsx";
import { ProtectedRoute } from "./ProtectedRoute.jsx";
import { MainList } from "../pages/MainPage/ui/MainList.jsx";
import { ProfilePage } from "../pages/ProfilePage/ui/ProfilePage.jsx";
import { LessonsPage } from "../pages/LessonsPage/ui/LessonsPage.jsx";
import { TasksList } from "../pages/TasksPge/ui/TasksList.jsx";
import { TaskDetailPage } from "../pages/TasksPge/ui/TaskDetailPage.jsx";
import { Nothing } from "./Nothing.jsx";
import { LeaderboardPage } from "../pages/LeaderboardPage/LeaderboardPage.jsx";

const lazyNamed = (loader, exportName) =>
  lazy(() => loader().then((mod) => ({ default: mod[exportName] })));

const withSuspense = (Component, props = {}) => (
  <Suspense fallback={<Loader />}>
    <Component {...props} />
  </Suspense>
);

const HackathonListPage = lazyNamed(() => import("../pages/LearningModules/HackathonPage.jsx"), "HackathonListPage");
const HackathonDetailPage = lazyNamed(() => import("../pages/LearningModules/HackathonPage.jsx"), "HackathonDetailPage");
const RoadmapPage = lazyNamed(() => import("../pages/LearningModules/RoadmapPage.jsx"), "RoadmapPage");
const PortfolioPage = lazyNamed(() => import("../pages/LearningModules/PortfolioPage.jsx"), "PortfolioPage");
const AboutMeList = lazyNamed(() => import("../pages/AboutMePage/ui/AboutMeList.jsx"), "AboutMeList");
const ShopPage = lazyNamed(() => import("../pages/ShopPage/ShopPage.jsx"), "ShopPage");
const AchievementsPage = lazyNamed(() => import("../pages/AchievementsPage/ui/AchievementsPage.jsx"), "AchievementsPage");
const ProfileAchievementsDetail = lazyNamed(() => import("../pages/AchievementsPage/ui/ProfileAchievementsDetail.jsx"), "ProfileAchievementsDetail");
const TabelPage = lazyNamed(() => import("../pages/Academy/TabelPage.jsx"), "TabelPage");
const SchedulePage = lazyNamed(() => import("../pages/Academy/SchedulePage.jsx"), "SchedulePage");
const GeekCoinsPage = lazyNamed(() => import("../pages/Academy/GeekCoinsPage.jsx"), "GeekCoinsPage");
const HelpRequestsPage = lazyNamed(() => import("../pages/Academy/HelpRequestsPage.jsx"), "HelpRequestsPage");
const AssistantPage = lazyNamed(() => import("../pages/Academy/AssistantPage.jsx"), "AssistantPage");
const ChatsPage = lazyNamed(() => import("../pages/Academy/ChatsPage.jsx"), "ChatsPage");
const WorkspacePage = lazyNamed(() => import("../pages/Workspace/WorkspacePage.jsx"), "WorkspacePage");

export const router = createBrowserRouter([
  { path: "/p/:username", element: withSuspense(PortfolioPage) },
  {
    path: "/",
    element: <Navigate to="/auth" replace />,
  },
  {
    path: "/login",
    loader: ({ request }) => new URL(request.url).searchParams.get("reset"),
    element: <LoginRedirect />,
  },
  {
    element: <Login />,
    children: [
      { path: "/auth", element: <></> },
      { path: "/register", element: <></> },
    ],
  },
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        element: <ProtectedRoute />,
        children: [
          { path: "main", element: <MainList /> },
          { path: "lessons", element: <LessonsPage /> },
          { path: "results", element: <Nothing /> },
          { path: "tasks", element: <TasksList /> },
          { path: "tasks/:id", element: <TaskDetailPage /> },
          { path: "hackathons", element: withSuspense(HackathonListPage) },
          { path: "hackathons/:id", element: withSuspense(HackathonDetailPage) },
          { path: "roadmap", element: withSuspense(RoadmapPage) },
          { path: "shop", element: withSuspense(ShopPage) },
          { path: "leaderboard", element: <LeaderboardPage /> },
          { path: "profile", element: <ProfilePage /> },
          { path: "about", element: withSuspense(AboutMeList) },
          { path: "profile/:id", element: withSuspense(ProfileAchievementsDetail) },
          { path: "achievements", element: withSuspense(AchievementsPage) },
          { path: "tabel", element: withSuspense(TabelPage) },
          { path: "schedule", element: withSuspense(SchedulePage) },
          { path: "geekcoins", element: withSuspense(GeekCoinsPage) },
          { path: "requests", element: withSuspense(HelpRequestsPage) },
          { path: "assistant", element: withSuspense(AssistantPage) },
          { path: "chats", element: withSuspense(ChatsPage) },
          { path: "workspace/mentor", element: withSuspense(WorkspacePage, { section: "overview" }) },
          { path: "workspace/senior", element: withSuspense(WorkspacePage, { section: "overview" }) },
          { path: "workspace/curator", element: withSuspense(WorkspacePage, { section: "overview" }) },
          { path: "workspace/owner", element: withSuspense(WorkspacePage, { section: "overview" }) },
          { path: "workspace/submissions", element: withSuspense(WorkspacePage, { section: "submissions" }) },
          { path: "workspace/account", element: withSuspense(WorkspacePage, { section: "account" }) },
          { path: "workspace/mentors", element: withSuspense(WorkspacePage, { section: "mentors" }) },
          { path: "workspace/groups", element: withSuspense(WorkspacePage, { section: "groups" }) },
          { path: "workspace/payouts", element: withSuspense(WorkspacePage, { section: "payouts" }) },
          { path: "workspace/users", element: withSuspense(WorkspacePage, { section: "users" }) },
          { path: "workspace/community", element: withSuspense(WorkspacePage, { section: "community" }) },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "*",
        element: <NotFound />,
      },
    ],
  },
]);
