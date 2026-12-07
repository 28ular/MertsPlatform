import { HackathonDetailPage, HackathonListPage } from "../pages/LearningModules/HackathonPage.jsx";
import { RoadmapPage } from "../pages/LearningModules/RoadmapPage.jsx";
import { PortfolioPage } from "../pages/LearningModules/PortfolioPage.jsx";
import { createBrowserRouter, Navigate } from "react-router-dom";
import { Layout } from "./Layout.jsx";
import { NotFound } from "./NotFound.jsx";
import { Login, LoginRedirect } from "../pages/LoginPage/ui/Login.jsx";
import { ProtectedRoute } from "./ProtectedRoute.jsx";
import { MainList } from "../pages/MainPage/ui/MainList.jsx";
import { ProfilePage } from "../pages/ProfilePage/ui/ProfilePage.jsx";
import { LessonsPage } from "../pages/LessonsPage/ui/LessonsPage.jsx";
import { TasksList } from "../pages/TasksPge/ui/TasksList.jsx";
import { TaskDetailPage } from "../pages/TasksPge/ui/TaskDetailPage.jsx";
import { AboutMeList } from "../pages/AboutMePage/ui/AboutMeList.jsx";
import { Nothing } from "./Nothing.jsx";
import { ShopPage } from "../pages/ShopPage/ShopPage.jsx";
import { LeaderboardPage } from "../pages/LeaderboardPage/LeaderboardPage.jsx";
import { ProfileAchievementsDetail } from "../pages/AchievementsPage/ui/ProfileAchievementsDetail.jsx";
import { AchievementsPage } from "../pages/AchievementsPage/ui/AchievementsPage.jsx";

export const router = createBrowserRouter([
  { path: "/p/:username", element: <PortfolioPage /> },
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
         
          {
            path: "main",
            element: <MainList />,
          },
          {
            path: "lessons",
            element: <LessonsPage />,
          },
          {
            path: "results",
            element: <Nothing />,
          },
          {
            path: "tasks",
            element: <TasksList />,
          },
          {
            path: "tasks/:id",
            element: <TaskDetailPage />,
          },
          { path: "hackathons", element: <HackathonListPage /> },
          { path: "hackathons/:id", element: <HackathonDetailPage /> },
          { path: "roadmap", element: <RoadmapPage /> },
          { path: "shop", element: <ShopPage /> },
          { path: "leaderboard", element: <LeaderboardPage /> },
          {
            path: "profile",
            element: <ProfilePage />,
          },
          {
            path: "about",
            element: <AboutMeList />,
          },
          {
            path: "profile/:id",
            element: <ProfileAchievementsDetail/>
          },
          {
            path: "achievements",
            element: <AchievementsPage />,
          },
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
