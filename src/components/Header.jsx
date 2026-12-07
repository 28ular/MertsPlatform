import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { FaCoins, FaFlagCheckered, FaMapSigns, FaFire, FaHome, FaMedal, FaShoppingBag, FaTasks, FaTrophy } from "react-icons/fa";
import { FaBookOpenReader } from "react-icons/fa6";
import { HiMiniQuestionMarkCircle } from "react-icons/hi2";
import { IoMdExit } from "react-icons/io";
import { toast } from "react-toastify";
import { logout } from "../../api/logout.js";
import { publicApi, resolveMediaUrl } from "../App/api.js";
import { ProfileImgMobile } from "./ProfileImgMobile.jsx";
import { StreakIndicator } from "./StreakIndicator.jsx";
import { useMe } from "../hooks/useMe.js";
import cls from "./header.module.scss";

const links = [
  ["/main", "Главная", FaHome],
  ["/lessons", "Мои уроки", FaBookOpenReader],
  ["/roadmap", "Карта навыков", FaMapSigns],
  ["/hackathons", "Хакатоны", FaFlagCheckered],
  ["/tasks", "Задания", FaTasks],
  ["/achievements", "Ачивки", FaMedal],
  ["/leaderboard", "Рейтинг", FaTrophy],
  ["/shop", "Магазин", FaShoppingBag],
  ["/profile", "Профиль", ProfileImgMobile],
];

export function Header() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [leaving, setLeaving] = useState(false);
  const { data: profile } = useMe();
  const user = profile?.user;
  const { data: config } = useQuery({
    queryKey: ["system-config"],
    queryFn: async () => (await publicApi.get("/system/config")).data,
    staleTime: 5 * 60 * 1000,
  });
  const instruction = config?.platform?.instructionPdfUrl || config?.instructionPdfUrl;
  const instructionUrl = resolveMediaUrl(instruction) || "/MertsPlatform_Instruction.pdf";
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
        <a className={cls.feut_item} href={instructionUrl} target="_blank" rel="noreferrer" download aria-label="Инструкция">
          <span className={cls.imgs} aria-hidden="true"><HiMiniQuestionMarkCircle /></span>
          <span className={cls.label}>Инструкция</span>
        </a>
      </div>
      <div className={cls.header_footer}>
        {streak != null && (
          <div className={cls.metric} aria-label={"Ударный режим: " + streak + (shields > 0 ? ", щитов: " + shields : "")}>
            <span className={cls.imgs} aria-hidden="true"><FaFire /></span>
            <span className={cls.label}><StreakIndicator count={streak} shields={shields} /></span>
          </div>
        )}
        {balance != null && (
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
