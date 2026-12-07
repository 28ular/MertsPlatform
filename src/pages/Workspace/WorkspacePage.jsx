import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ROLE_LABELS,
  approveReferral,
  createAdminUser,
  createWorkspaceGroup,
  deleteWorkspaceGroup,
  getActiveRole,
  getAdminUsers,
  getFeedback,
  getMentorAccount,
  getReferrals,
  getWorkspaceGroups,
  getWorkspaceMentors,
  getWorkspaceOverview,
  getWorkspaceSubmissions,
  replyFeedback,
  reviewSubmission,
  updateAdminUserRole,
} from "../../api/academyApi.js";
import { Loader } from "../../components/Loader.jsx";
import { useMe } from "../../hooks/useMe.js";
import cls from "../Academy/academy.module.scss";
import { MentorQrDialog } from "./MentorQrDialog.jsx";
import { PayoutDialog } from "./PayoutDialog.jsx";

export function WorkspacePage({ section = "overview" }) {
  const queryClient = useQueryClient();
  const { data: profile } = useMe();
  const activeRole = getActiveRole(profile);
  const canPayout = activeRole === "OWNER" || activeRole === "CURATOR";
  const canManageGroups = activeRole === "OWNER" || activeRole === "CURATOR";
  const isSeniorOrAbove = activeRole !== "MENTOR";

  const qrDialogRef = useRef(null);
  const payoutDialogRef = useRef(null);
  const [selectedMentor, setSelectedMentor] = useState(null);
  const [subFilter, setSubFilter] = useState("");
  const [reviewDraft, setReviewDraft] = useState({});
  const [groupForm, setGroupForm] = useState({ name: "", month: 1 });
  const [userForm, setUserForm] = useState({ login: "", password: "", role: "STUDENT", name: "", groupNumber: "" });
  const [replyDraft, setReplyDraft] = useState({});

  const overviewQ = useQuery({ queryKey: ["workspace-overview"], queryFn: getWorkspaceOverview });
  const accountQ = useQuery({ queryKey: ["mentor-account"], queryFn: getMentorAccount });
  const mentorsQ = useQuery({
    queryKey: ["workspace-mentors"],
    queryFn: getWorkspaceMentors,
    enabled: isSeniorOrAbove && ["overview", "mentors", "payouts"].includes(section),
  });
  const subsQ = useQuery({
    queryKey: ["workspace-submissions", subFilter],
    queryFn: () => getWorkspaceSubmissions(subFilter),
    enabled: ["overview", "submissions"].includes(section),
  });
  const groupsQ = useQuery({
    queryKey: ["workspace-groups"],
    queryFn: getWorkspaceGroups,
    enabled: canManageGroups && ["overview", "groups"].includes(section),
  });
  const usersQ = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => getAdminUsers({ limit: 50 }),
    enabled: canManageGroups && section === "users",
  });
  const feedbackQ = useQuery({
    queryKey: ["workspace-feedback"],
    queryFn: getFeedback,
    enabled: canManageGroups && section === "community",
  });
  const referralsQ = useQuery({
    queryKey: ["workspace-referrals"],
    queryFn: getReferrals,
    enabled: canManageGroups && section === "community",
  });

  if (overviewQ.isPending || accountQ.isPending) return <Loader />;

  const overview = overviewQ.data || {};
  const accountData = accountQ.data || {};
  const ownAccount = accountData.account || {};
  const txs = accountData.transactions || [];
  const subAccounts = accountData.subordinateAccounts || [];
  const mentors = mentorsQ.data || [];

  function openPayout(mentorItem) {
    setSelectedMentor(mentorItem);
    payoutDialogRef.current?.showModal();
  }

  async function handleReview(subId, status) {
    const draft = reviewDraft[subId] || {};
    try {
      await reviewSubmission(subId, {
        status,
        score: draft.score !== undefined && draft.score !== "" ? Number(draft.score) : undefined,
        reviewerComment: draft.comment || "",
      });
      toast.success(status === "ACCEPTED" ? "Работа принята" : "Отправлено на доработку");
      queryClient.invalidateQueries({ queryKey: ["workspace-submissions"] });
      queryClient.invalidateQueries({ queryKey: ["workspace-overview"] });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Ошибка проверки ДЗ");
    }
  }

  async function handleCreateGroup(e) {
    e.preventDefault();
    try {
      await createWorkspaceGroup({ name: groupForm.name, month: Number(groupForm.month) });
      setGroupForm({ name: "", month: 1 });
      toast.success("Группа создана");
      queryClient.invalidateQueries({ queryKey: ["workspace-groups"] });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Не удалось создать группу");
    }
  }

  async function handleDeleteGroup(id) {
    try {
      await deleteWorkspaceGroup(id);
      toast.success("Группа удалена");
      queryClient.invalidateQueries({ queryKey: ["workspace-groups"] });
    } catch {
      toast.error("Не удалось удалить группу");
    }
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    try {
      await createAdminUser(userForm);
      setUserForm({ login: "", password: "", role: "STUDENT", name: "", groupNumber: "" });
      toast.success("Пользователь создан");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Ошибка создания пользователя");
    }
  }

  async function handleRoleChange(userId, role) {
    try {
      await updateAdminUserRole(userId, role);
      toast.success("Роль обновлена");
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    } catch (err) {
      toast.error(err?.response?.data?.message || "Нет прав на смену роли");
    }
  }

  async function handleReplyFeedback(id) {
    try {
      await replyFeedback(id, { status: "REVIEWED", staffReply: replyDraft[id] || "Рассмотрено" });
      toast.success("Ответ сохранён");
      queryClient.invalidateQueries({ queryKey: ["workspace-feedback"] });
    } catch {
      toast.error("Не удалось сохранить ответ");
    }
  }

  async function handleApproveReferral(id) {
    try {
      await approveReferral(id);
      toast.success("Награда +1000 монет начислена");
      queryClient.invalidateQueries({ queryKey: ["workspace-referrals"] });
    } catch {
      toast.error("Не удалось подтвердить реферал");
    }
  }

  // Merge mentor accounts list for Curator/Owner payouts view
  const payoutRows = subAccounts.length > 0
    ? subAccounts
    : mentors.map((m) => ({
        mentorId: m.id,
        mentorLogin: m.login,
        mentorName: m.name,
        balance: m.balance,
        qrToken: m.qrToken,
      }));

  return (
    <div className={cls.page}>
      <div className={cls.stack}>
        <section className={cls.panel}>
          <div className={`${cls.row} ${cls.spread}`}>
            <div>
              <span className={cls.badge}>{ROLE_LABELS[activeRole] || activeRole}</span>
              <h1 style={{ marginTop: "8px" }}>Кабинет: {ROLE_LABELS[activeRole]}</h1>
            </div>
            <div className={cls.row}>
              <button type="button" className={cls.button} onClick={() => qrDialogRef.current?.showModal()} data-testid="my-qr-btn">
                Мой QR-код
              </button>
              <Link to="/tabel" className={`${cls.button} ${cls.secondary}`}>Табель и скидки</Link>
              <Link to="/schedule" className={`${cls.button} ${cls.secondary}`}>Расписание</Link>
            </div>
          </div>
        </section>

        {section === "overview" && (
          <section className={cls.grid} aria-label="Ключевые показатели">
            <div className={`${cls.panel} ${cls.kpi}`}>
              <span className={cls.muted}>Групп в доступе</span>
              <strong className={cls.kpiValue}>{overview.groupsCount ?? 0}</strong>
            </div>
            <div className={`${cls.panel} ${cls.kpi}`}>
              <span className={cls.muted}>Менторов в доступе</span>
              <strong className={cls.kpiValue}>{overview.mentorsCount ?? 0}</strong>
            </div>
            <div className={`${cls.panel} ${cls.kpi}`}>
              <span className={cls.muted}>ДЗ на проверке</span>
              <strong className={cls.kpiValue}>{overview.pendingSubmissionsCount ?? 0}</strong>
            </div>
            <div className={`${cls.panel} ${cls.kpi}`}>
              <span className={cls.muted}>Мой лицевой счёт</span>
              <strong className={cls.kpiValue}>{ownAccount.balance ?? 0} GC</strong>
            </div>
          </section>
        )}

        {activeRole === "OWNER" && section === "overview" && (
          <section className={cls.panel}>
            <h2>Управление платформой (Руководитель)</h2>
            <p className={cls.muted} style={{ margin: "6px 0 12px" }}>
              Номиналы Гиккоинов: <strong>150 / 200 / 250 / 300 / 400 GC</strong> (4 перевода/мес, сгорают при смене месяца).
            </p>
            <div className={cls.row}>
              <Link to="/workspace/users" className={cls.button}>Роли и права</Link>
              <Link to="/workspace/payouts" className={cls.button}>Выплаты менторам</Link>
              <Link to="/shop" className={`${cls.button} ${cls.secondary}`}>Витрина магазина</Link>
            </div>
          </section>
        )}

        {(section === "overview" || section === "account") && (
          <section className={cls.panel}>
            <div className={`${cls.row} ${cls.spread}`}>
              <div>
                <h2>Лицевой счёт и история операций</h2>
                <p className={cls.muted}>
                  Баланс: <strong>{ownAccount.balance ?? 0} GC</strong> · Заработано:{" "}
                  <strong>{ownAccount.totalEarned ?? 0} GC</strong> · Выплачено:{" "}
                  <strong>{ownAccount.totalPaidOut ?? 0} GC</strong>
                </p>
              </div>
              <button type="button" className={`${cls.button} ${cls.secondary}`} onClick={() => qrDialogRef.current?.showModal()}>
                Показать QR
              </button>
            </div>
            <div className={cls.tableWrap} style={{ marginTop: "12px" }}>
              <table className={cls.table}>
                <thead>
                  <tr>
                    <th>Тип</th>
                    <th>Сумма</th>
                    <th>Месяц</th>
                    <th>Комментарий</th>
                    <th>Дата</th>
                  </tr>
                </thead>
                <tbody>
                  {txs.length === 0 ? (
                    <tr><td colSpan={5} className={cls.muted}>Операций пока нет</td></tr>
                  ) : (
                    txs.map((t) => (
                      <tr key={t.id}>
                        <td>
                          <span className={`${cls.badge} ${t.txType === "PAYOUT" ? cls.badgeWarning : cls.badgeSuccess}`}>
                            {t.txType === "PAYOUT" ? "Выплата" : t.txType === "BONUS" ? "Бонус" : "От ученика"}
                          </span>
                        </td>
                        <td>{t.txType === "PAYOUT" ? `-${t.amount}` : `+${t.amount}`} GC</td>
                        <td>{t.yearMonth}</td>
                        <td>{t.comment || "—"}</td>
                        <td>{new Date(t.createdAt).toLocaleString("ru-RU")}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {(section === "mentors" || section === "payouts" || (section === "overview" && isSeniorOrAbove)) && (
          <section className={cls.panel}>
            <div className={`${cls.row} ${cls.spread}`}>
              <h2>{canPayout ? "Лицевые счета менторов и выплаты" : "Мои менторы"}</h2>
              <span className={cls.badge}>{payoutRows.length}</span>
            </div>
            <div className={cls.tableWrap} style={{ marginTop: "12px" }}>
              <table className={cls.table}>
                <thead>
                  <tr>
                    <th>Ментор</th>
                    <th>Баланс</th>
                    <th>QR-токен</th>
                    {canPayout && <th>Действие</th>}
                  </tr>
                </thead>
                <tbody>
                  {payoutRows.length === 0 ? (
                    <tr><td colSpan={canPayout ? 4 : 3} className={cls.muted}>Менторы не найдены</td></tr>
                  ) : (
                    payoutRows.map((m) => (
                      <tr key={m.mentorId}>
                        <td>{m.mentorName || m.mentorLogin}</td>
                        <td><strong>{m.balance} GC</strong></td>
                        <td><code>{m.qrToken || "—"}</code></td>
                        {canPayout && (
                          <td>
                            <button
                              type="button"
                              className={cls.button}
                              data-testid={`payout-btn-${m.mentorId}`}
                              onClick={() => openPayout(m)}
                            >
                              Зафиксировать выплату
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {(section === "overview" || section === "submissions") && (
          <section className={cls.panel}>
            <div className={`${cls.row} ${cls.spread}`}>
              <h2>Очередь проверки ДЗ</h2>
              <div className={cls.tabs}>
                {[["", "Все"], ["SENT", "Отправлено"], ["IN_REVIEW", "На проверке"], ["REVISION", "Доработка"]].map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    className={`${cls.tab} ${subFilter === val ? cls.tabActive : ""}`}
                    onClick={() => setSubFilter(val)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div className={cls.stack} style={{ marginTop: "14px" }}>
              {(subsQ.data || []).length === 0 ? (
                <p className={cls.muted}>Работ в очереди нет.</p>
              ) : (
                (subsQ.data || []).map((s) => {
                  const d = reviewDraft[s.id] || {};
                  return (
                    <div key={s.id} className={cls.panel} style={{ padding: "14px" }}>
                      <div className={`${cls.row} ${cls.spread}`}>
                        <div>
                          <strong>{s.user?.name || s.user?.login}</strong> · {s.task?.title} ({s.user?.groupNumber || "—"})
                          <div className={cls.muted}>
                            Статус: <strong>{s.status}</strong> ·{" "}
                            <a href={s.solutionLink} target="_blank" rel="noreferrer" style={{ color: "#c4b5fd" }}>
                              Открыть решение
                            </a>
                          </div>
                        </div>
                        <div className={cls.row}>
                          <input
                            type="number"
                            min={0}
                            max={s.task?.maxScore || 20}
                            placeholder="Балл"
                            value={d.score ?? ""}
                            onChange={(e) => setReviewDraft((p) => ({ ...p, [s.id]: { ...d, score: e.target.value } }))}
                            style={{ width: "86px", minHeight: "40px", padding: "6px 10px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)" }}
                          />
                          <input
                            type="text"
                            placeholder="Комментарий…"
                            value={d.comment ?? ""}
                            onChange={(e) => setReviewDraft((p) => ({ ...p, [s.id]: { ...d, comment: e.target.value } }))}
                            style={{ minWidth: "160px", minHeight: "40px", padding: "6px 10px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)" }}
                          />
                          <button type="button" className={cls.button} onClick={() => handleReview(s.id, "ACCEPTED")}>
                            Принять
                          </button>
                          <button type="button" className={`${cls.button} ${cls.secondary}`} onClick={() => handleReview(s.id, "REVISION")}>
                            Доработка
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}

        {canManageGroups && (section === "groups" || (section === "overview" && activeRole === "CURATOR")) && (
          <section className={cls.panel}>
            <h2>Управление группами</h2>
            <form className={cls.row} style={{ marginTop: "10px" }} onSubmit={handleCreateGroup}>
              <input
                type="text"
                placeholder="Код группы (напр. py-05)"
                value={groupForm.name}
                onChange={(e) => setGroupForm((p) => ({ ...p, name: e.target.value }))}
                required
                style={{ minHeight: "44px", padding: "8px 12px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)" }}
              />
              <input
                type="number"
                min={1}
                max={24}
                value={groupForm.month}
                onChange={(e) => setGroupForm((p) => ({ ...p, month: e.target.value }))}
                style={{ width: "90px", minHeight: "44px", padding: "8px 12px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)" }}
              />
              <button type="submit" className={cls.button}>Создать группу</button>
            </form>
            <div className={cls.tableWrap} style={{ marginTop: "12px" }}>
              <table className={cls.table}>
                <thead>
                  <tr><th>Группа</th><th>Месяц</th><th>Студентов</th><th>Действие</th></tr>
                </thead>
                <tbody>
                  {(groupsQ.data || []).map((g) => (
                    <tr key={g.id}>
                      <td><strong>{g.name}</strong></td>
                      <td>{g.month}</td>
                      <td>{g.studentsCount ?? 0}</td>
                      <td>
                        <button type="button" className={`${cls.button} ${cls.danger}`} onClick={() => handleDeleteGroup(g.id)}>
                          Удалить
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {canManageGroups && section === "users" && (
          <section className={cls.panel}>
            <h2>Пользователи и роли</h2>
            <form className={cls.grid} style={{ marginTop: "12px" }} onSubmit={handleCreateUser}>
              <input placeholder="Логин" value={userForm.login} onChange={(e) => setUserForm((p) => ({ ...p, login: e.target.value }))} required />
              <input type="password" placeholder="Пароль (от 8 символов)" value={userForm.password} onChange={(e) => setUserForm((p) => ({ ...p, password: e.target.value }))} required />
              <input placeholder="Имя" value={userForm.name} onChange={(e) => setUserForm((p) => ({ ...p, name: e.target.value }))} />
              <input placeholder="Группа" value={userForm.groupNumber} onChange={(e) => setUserForm((p) => ({ ...p, groupNumber: e.target.value }))} />
              <select value={userForm.role} onChange={(e) => setUserForm((p) => ({ ...p, role: e.target.value }))}>
                {Object.entries(ROLE_LABELS).map(([k, lbl]) => <option key={k} value={k}>{lbl}</option>)}
              </select>
              <button type="submit" className={cls.button}>Создать пользователя</button>
            </form>
            <div className={cls.tableWrap} style={{ marginTop: "14px" }}>
              <table className={cls.table}>
                <thead><tr><th>Пользователь</th><th>Группа</th><th>Роль</th><th>Сменить роль</th></tr></thead>
                <tbody>
                  {(usersQ.data?.users || []).map((u) => (
                    <tr key={u.id}>
                      <td>{u.name || u.login} (@{u.login})</td>
                      <td>{u.groupNumber || "—"}</td>
                      <td><span className={cls.badge}>{ROLE_LABELS[u.baseRole] || u.role}</span></td>
                      <td>
                        <select
                          aria-label={`Роль для ${u.login}`}
                          value={u.baseRole || u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          style={{ minHeight: "38px", borderRadius: "8px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)", padding: "4px 8px" }}
                        >
                          {Object.entries(ROLE_LABELS).map(([k, lbl]) => <option key={k} value={k}>{lbl}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {canManageGroups && section === "community" && (
          <section className={cls.panel}>
            <h2>Жалобы, предложения и рефералы</h2>
            <div className={cls.stack} style={{ marginTop: "12px" }}>
              {(feedbackQ.data || []).map((f) => (
                <div key={f.id} className={cls.panel} style={{ padding: "12px" }}>
                  <strong>[{f.category}] {f.subject}</strong> <span className={cls.badge}>{f.status}</span>
                  <p className={cls.muted} style={{ margin: "6px 0" }}>{f.message}</p>
                  <div className={cls.row}>
                    <input
                      placeholder="Ответ сотруднику/ученику…"
                      value={replyDraft[f.id] ?? f.staffReply ?? ""}
                      onChange={(e) => setReplyDraft((p) => ({ ...p, [f.id]: e.target.value }))}
                      style={{ flex: 1, minHeight: "40px", padding: "6px 10px", borderRadius: "10px", background: "#111827", color: "#fff", border: "1px solid rgba(139,92,246,.35)" }}
                    />
                    <button type="button" className={cls.button} onClick={() => handleReplyFeedback(f.id)}>Ответить</button>
                  </div>
                </div>
              ))}
              {(referralsQ.data?.rewards || []).map((r) => (
                <div key={r.id} className={`${cls.row} ${cls.spread} ${cls.panel}`} style={{ padding: "12px" }}>
                  <span>Реферал {r.referredUserId} · +{r.rewardCoins} монет · {r.status}</span>
                  {r.status === "PENDING" && (
                    <button type="button" className={cls.button} onClick={() => handleApproveReferral(r.id)}>
                      Подтвердить +1000
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <MentorQrDialog dialogRef={qrDialogRef} qrToken={ownAccount.qrToken} mentorName={ownAccount.mentorName} />
      <PayoutDialog dialogRef={payoutDialogRef} mentor={selectedMentor} />
    </div>
  );
}
