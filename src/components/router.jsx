import { createBrowserRouter, Navigate } from "react-router-dom";
import { Layout } from "./Layout.jsx";
import { NotFound } from "./NotFound.jsx";
import { Login } from "../pages/LoginPage/ui/Login.jsx";
import { ProtectedRoute } from "./ProtectedRoute.jsx";
import { MainPage } from "../pages/MainPage/ui/MainPage.jsx";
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
  {
    element: <Login />,
    children: [
      { path: "/auth", element: <></> },
      { path: "/register", element: <></> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/",
        element: <Layout />,
        children: [
          { index: true, element: <MainPage /> },
          {
            path: "main",
            element: <Navigate to="/" replace />,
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
      { path: "*", element: <NotFound /> },
    ],
  },
]);
