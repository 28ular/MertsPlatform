import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  FaBell,
  FaCalendarAlt,
  FaChalkboardTeacher,
  FaCoins,
  FaComments,
  FaFlagCheckered,
  FaHandsHelping,
  FaHome,
  FaLayerGroup,
  FaMapSigns,
  FaMedal,
  FaMoneyCheckAlt,
  FaQrcode,
  FaRobot,
  FaShoppingBag,
  FaTable,
  FaTasks,
  FaTrophy,
  FaUserCog,
  FaUsers,
  FaFire,
} from "react-icons/fa";
import { FaBookOpenReader } from "react-icons/fa6";
import { IoMdExit } from "react-icons/io";
import { toast } from "react-toastify";
import { logout } from "../../api/logout.js";
import { getActiveRole } from "../api/academyApi.js";
import { ProfileImgMobile } from "./ProfileImgMobile.jsx";
import { StreakIndicator } from "./StreakIndicator.jsx";
import { useMe } from "../hooks/useMe.js";
import cls from "./header.module.scss";

const ROLE_LINKS = {
  STUDENT: [
    ["/main", "Главная", FaHome],
    ["/lessons", "Мои уроки", FaBookOpenReader],
    ["/schedule", "Расписание", FaCalendarAlt],
    ["/tabel", "Табель", FaTable],
    ["/tasks", "Задания", FaTasks],
    ["/geekcoins", "Гиккоины и QR", FaQrcode],
    ["/requests", "Помощь", FaHandsHelping],
    ["/assistant", "AI-Ассистент", FaRobot],
    ["/chats", "Чаты", FaComments],
    ["/roadmap", "Карта навыков", FaMapSigns],
    ["/hackathons", "Хакатоны", FaFlagCheckered],
    ["/leaderboard", "Рейтинг", FaTrophy],
    ["/shop", "Магазин", FaShoppingBag],
    ["/achievements", "Ачивки", FaMedal],
    ["/profile", "Профиль", ProfileImgMobile],
  ],
  MENTOR: [
    ["/workspace/mentor", "Кабинет", FaChalkboardTeacher],
    ["/workspace/submissions", "Проверка ДЗ", FaTasks],
    ["/workspace/account", "Лицевой счёт и QR", FaQrcode],
    ["/requests", "Запросы помощи", FaHandsHelping],
    ["/schedule", "Расписание", FaCalendarAlt],
    ["/tabel", "Табель", FaTable],
    ["/chats", "Чаты", FaComments],
    ["/profile", "Профиль", ProfileImgMobile],
  ],
  SENIOR_MENTOR: [
    ["/workspace/senior", "Кабинет", FaChalkboardTeacher],
    ["/workspace/mentors", "Мои менторы", FaUsers],
    ["/workspace/submissions", "Проверка ДЗ", FaTasks],
    ["/workspace/account", "Лицевой счёт и QR", FaQrcode],
    ["/requests", "Запросы помощи", FaHandsHelping],
    ["/schedule", "Расписание", FaCalendarAlt],
    ["/tabel", "Табель", FaTable],
    ["/chats", "Чаты", FaComments],
    ["/profile", "Профиль", ProfileImgMobile],
  ],
  CURATOR: [
    ["/workspace/curator", "Кабинет", FaChalkboardTeacher],
    ["/workspace/groups", "Группы", FaLayerGroup],
    ["/workspace/payouts", "Менторы и выплаты", FaMoneyCheckAlt],
    ["/workspace/submissions", "Проверка ДЗ", FaTasks],
    ["/schedule", "Расписание", FaCalendarAlt],
    ["/tabel", "Табель и скидки", FaTable],
    ["/workspace/community", "Обращения", FaBell],
    ["/chats", "Чаты", FaComments],
    ["/profile", "Профиль", ProfileImgMobile],
  ],
  OWNER: [
    ["/workspace/owner", "Кабинет", FaChalkboardTeacher],
    ["/workspace/users", "Роли и люди", FaUserCog],
    ["/workspace/payouts", "Менторы и выплаты", FaMoneyCheckAlt],
    ["/workspace/groups", "Группы", FaLayerGroup],
    ["/schedule", "Расписание", FaCalendarAlt],
    ["/tabel", "Табель и скидки", FaTable],
    ["/shop", "Магазин", FaShoppingBag],
    ["/workspace/community", "Обращения", FaBell],
    ["/profile", "Профиль", ProfileImgMobile],
  ],
};

export function Header() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [leaving, setLeaving] = useState(false);
  const { data: profile } = useMe();
  const user = profile?.user;
  const activeRole = getActiveRole(profile);
  const links = ROLE_LINKS[activeRole] || ROLE_LINKS.STUDENT;
  const balance = profile?.availableCoins ?? user?.availableCoins;
  const streak = profile?.stats?.streakCount ?? user?.streakCount;
  const shields = profile?.streakFreezes ?? user?.streakFreezes;

  async function handleLogout() {
    setLeaving(true);
    const request = logout();
    queryClient.clear();
    try {
      await request;
    } catch {
      toast.error("Сеанс завершён на устройстве. Сервер не подтвердил выход.");
    } finally {
      navigate("/auth", { replace: true });
    }
  }

  return (
    <nav className={cls.header} aria-label="Разделы платформы">
      <div className={cls.feut_items}>
        {links.map(([path, label, Icon]) => (
          <Link key={path} to={path} className={cls.feut_item} aria-label={label}>
            <span className={cls.imgs} aria-hidden="true">
              {Icon === ProfileImgMobile ? <Icon user={user} /> : <Icon />}
            </span>
            <span className={cls.label}>{label}</span>
          </Link>
        ))}
      </div>
      <div className={cls.header_footer}>
        {activeRole === "STUDENT" && streak != null && (
          <div className={cls.metric} aria-label={"Ударный режим: " + streak + (shields > 0 ? ", щитов: " + shields : "")}>
            <span className={cls.imgs} aria-hidden="true"><FaFire /></span>
            <span className={cls.label}><StreakIndicator count={streak} shields={shields} /></span>
          </div>
        )}
        {activeRole === "STUDENT" && balance != null && (
          <Link to="/shop" className={cls.metric} aria-label={"Баланс магазина: " + balance}>
            <span className={cls.imgs} aria-hidden="true"><FaCoins /></span>
            <span className={cls.label}>{balance} монет</span>
          </Link>
        )}
        <button className={cls.exit_item} type="button" onClick={handleLogout} disabled={leaving} aria-label="Выйти">
          <IoMdExit className={cls.supp_img} aria-hidden="true" />
          <span className={cls.label}>Выйти</span>
        </button>
      </div>
    </nav>
  );
}
