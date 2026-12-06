import { useState } from "react";
import { FaHome, FaTasks, FaMedal, FaBars, FaTrophy, FaShoppingBag } from "react-icons/fa";
import { FaBookOpenReader, FaRegMessage } from "react-icons/fa6";
import { IoMdExit } from "react-icons/io";
import { HiMiniQuestionMarkCircle } from "react-icons/hi2";
import { NavLink, Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { UserIndicators } from "./UserIndicators.jsx";
import cls from "./header.module.scss";
import { logout } from "../../api/logout.js";
import { ProfileImgMobile } from "./ProfileImgMobile.jsx";
import { usePlatformConfig } from "../hooks/usePlatformConfig.js";
import { resolveAssetUrl } from "../utils/resolveAssetUrl.js";

const links = [
  ["/main", "Главная", FaHome],
  ["/lessons", "Мои уроки", FaBookOpenReader],
  ["/tasks", "Задания", FaTasks],
  ["/achievements", "Ачивки", FaMedal],
  ["/leaderboard", "Рейтинг", FaTrophy],
  ["/shop", "Магазин", FaShoppingBag],
  ["/profile", "Профиль", ProfileImgMobile],
];

export function Header() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data } = usePlatformConfig();
  const [signingOut, setSigningOut] = useState(false);
  const [open, setOpen] = useState(false);
  const platform = data?.platform ?? data;
  const instructionUrl = resolveAssetUrl(platform?.instructionPdfUrl)
    || resolveAssetUrl("/api/v1/media/instruction");

  async function handleLogout() {
    setSigningOut(true);
    try {
      await logout();
    } catch {
      toast.error("Не удалось завершить сессию на сервере.");
    } finally {
      queryClient.clear();
      navigate("/auth", { replace: true });
    }
  }

  return (
    <header className={cls.header} onKeyDown={(event) => {
      if (open && event.key === "Escape") {
        setOpen(false);
        document.getElementById("menu-toggle")?.focus();
      }
    }}>
      <div className={cls.mobile_bar}>
        <button id="menu-toggle" type="button" onClick={() => setOpen(!open)}
          aria-label={open ? "Закрыть меню" : "Открыть меню"} aria-expanded={open}
          aria-controls="primary-nav">
          <FaBars aria-hidden="true" />
        </button>
        <span className={cls.mobile_brand}>MertsPlatform</span>
        <UserIndicators />
        <Link to="/profile" aria-label="Профиль" onClick={() => setOpen(false)}><ProfileImgMobile /></Link>
      </div>
      <nav id="primary-nav" aria-label="Основная навигация"
        className={`${cls.header_items} ${open ? cls.open : ""}`}>
        <div className={cls.feuters}>
          <div className={cls.feut_items}>
            {links.map(([to, label, Icon]) => (
              <NavLink className={cls.feut_item} key={to} to={to} aria-label={label}
                onClick={() => setOpen(false)}>
                <span className={cls.imgs}><Icon aria-hidden="true" /></span>
                <span className={cls.nav_label}>{label}</span>
              </NavLink>
            ))}
            <a className={cls.feut_item} href={instructionUrl} target="_blank" rel="noreferrer"
              onClick={() => setOpen(false)} aria-label="Инструкция PDF">
              <span className={cls.imgs}><HiMiniQuestionMarkCircle className={cls.l} aria-hidden="true" /></span>
              <span className={cls.nav_label}>Инструкция</span>
            </a>
          </div>
          <div className={cls.header_footer}>
            <div className={cls.desktop_indicators}><UserIndicators /></div>
            <a className={cls.support} href={platform?.supportUrl || "https://t.me/Merts228"}
              aria-label="Нужна помощь?">
              <FaRegMessage className={cls.supp_img} aria-hidden="true" />
              <span className={cls.nav_label}>Нужна помощь?</span>
            </a>
            <div className={cls.exit}>
              <button className={cls.exit_item} type="button" onClick={handleLogout}
                disabled={signingOut} aria-label="Выйти">
                <IoMdExit className={cls.supp_img} aria-hidden="true" />
                <span className={cls.nav_label}>Выйти</span>
              </button>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
