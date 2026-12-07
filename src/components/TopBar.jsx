import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { FaBell, FaChevronDown, FaUserShield } from "react-icons/fa";
import { toast } from "react-toastify";
import {
  ROLE_HOME,
  ROLE_LABELS,
  getActiveRole,
  getAvailableRoles,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  switchRole,
} from "../api/academyApi.js";
import { useMe } from "../hooks/useMe.js";
import cls from "./topbar.module.scss";

export function TopBar() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: profile } = useMe();
  const [roleOpen, setRoleOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const wrapRef = useRef(null);

  const activeRole = getActiveRole(profile);
  const availableRoles = getAvailableRoles(profile);
  const canSwitch = availableRoles.length > 1;

  const { data: notifData, refetch: refetchNotifs } = useQuery({
    queryKey: ["notifications"],
    queryFn: getNotifications,
    enabled: Boolean(profile?.user),
    staleTime: 30000,
    retry: 0,
  });

  const unreadCount = notifData?.unreadCount ?? profile?.unreadNotificationsCount ?? 0;
  const notifications = notifData?.notifications ?? [];

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") {
        setRoleOpen(false);
        setNotifOpen(false);
      }
    }
    function onClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setRoleOpen(false);
        setNotifOpen(false);
      }
    }
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  async function handleSelectRole(role) {
    setRoleOpen(false);
    if (role === activeRole || switching) return;
    setSwitching(true);
    try {
      const res = await switchRole(role);
      queryClient.setQueryData(["me"], (prev) =>
        prev
          ? {
              ...prev,
              activeRole: res.activeRole,
              availableRoles: res.availableRoles ?? prev.availableRoles,
              user: res.user ?? { ...prev.user, activeRole: res.activeRole },
            }
          : prev
      );
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      toast.success(`Режим: ${ROLE_LABELS[role] || role}`);
      navigate(ROLE_HOME[role] || "/main");
    } catch {
      toast.error("Не удалось переключить роль.");
    } finally {
      setSwitching(false);
    }
  }

  async function handleReadOne(id) {
    try {
      await markNotificationRead(id);
      refetchNotifs();
    } catch {
      // ignore
    }
  }

  async function handleReadAll() {
    try {
      await markAllNotificationsRead();
      refetchNotifs();
    } catch {
      // ignore
    }
  }

  return (
    <header className={cls.topbar} ref={wrapRef}>
      <div className={cls.brand}>
        MertsPlatform · {profile?.user?.groupNumber || "Академия"}
      </div>

      <div className={cls.actions}>
        <div className={cls.dropdownWrap}>
          <button
            type="button"
            data-testid="role-switcher"
            className={`${cls.roleBtn} ${canSwitch ? cls.roleBtnActive : ""}`}
            aria-expanded={roleOpen}
            aria-haspopup="menu"
            disabled={switching}
            onClick={() => {
              if (!canSwitch) return;
              setRoleOpen((v) => !v);
              setNotifOpen(false);
            }}
          >
            <FaUserShield aria-hidden="true" />
            <span>{ROLE_LABELS[activeRole] || activeRole}</span>
            {canSwitch && <FaChevronDown aria-hidden="true" />}
          </button>

          {roleOpen && canSwitch && (
            <div className={cls.menu} role="menu" aria-label="Доступные роли">
              {availableRoles.map((role) => (
                <button
                  key={role}
                  type="button"
                  role="menuitem"
                  data-testid={`role-option-${role}`}
                  className={`${cls.menuItem} ${role === activeRole ? cls.menuItemCurrent : ""}`}
                  onClick={() => handleSelectRole(role)}
                >
                  <span>{ROLE_LABELS[role] || role}</span>
                  {role === activeRole && <span>Активна</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className={cls.dropdownWrap}>
          <button
            type="button"
            data-testid="notifications-bell"
            className={cls.bellBtn}
            aria-label={`Уведомления (${unreadCount})`}
            aria-expanded={notifOpen}
            onClick={() => {
              setNotifOpen((v) => !v);
              setRoleOpen(false);
            }}
          >
            <FaBell aria-hidden="true" />
            {unreadCount > 0 && <span className={cls.badgeCount}>{unreadCount}</span>}
          </button>

          {notifOpen && (
            <div className={cls.menu} role="dialog" aria-label="Уведомления">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 6px" }}>
                <strong style={{ fontSize: "0.9rem" }}>Уведомления</strong>
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={handleReadAll}
                    style={{ background: "none", border: 0, color: "#c4b5fd", cursor: "pointer", fontSize: "0.8rem" }}
                  >
                    Прочитать все
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <p style={{ padding: "8px", color: "#94a3b8", fontSize: "0.85rem" }}>Новых уведомлений нет</p>
              ) : (
                notifications.slice(0, 12).map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    className={`${cls.notifItem} ${!n.isRead ? cls.notifUnread : ""}`}
                    onClick={() => handleReadOne(n.id)}
                  >
                    <strong style={{ fontSize: "0.85rem" }}>{n.title}</strong>
                    {n.body && <span style={{ fontSize: "0.8rem", color: "#cbd5e1" }}>{n.body}</span>}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
