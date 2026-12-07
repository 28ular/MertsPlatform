import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { getTaskSubmissionsHistory, runTaskAiCheck } from "../../../api/academyApi.js";
import academyCls from "../../Academy/academy.module.scss";
import { FaArrowLeft } from "react-icons/fa";
import {
  IoAttachOutline,
  IoBookOutline,
  IoCalendarOutline,
  IoCheckmarkCircle,
  IoCloudUploadOutline,
  IoCodeSlash,
  IoColorPaletteOutline,
  IoGiftOutline,
  IoListOutline,
  IoOpenOutline,
  IoStar,
  IoStatsChart,
} from "react-icons/io5";
import { useTask } from "../../../hooks/useTasks.js";
import { useMe } from "../../../hooks/useMe.js";
import { SolutionForm } from "./SolutionForm.jsx";
import { DeadlineBoost } from "./DeadlineBoost.jsx";
import { Loader } from "../../../components/Loader.jsx";
import cls from "../styles/task.module.scss";

const STATUS_META = {
  SENT: { label: "Отправлено на проверку", key: "review" },
  IN_REVIEW: { label: "На проверке у ментора", key: "review" },
  REVISION: { label: "Требуется доработка", key: "revision" },
  ACCEPTED: { label: "Работа принята", key: "accepted" },
};

const getTaskIcon = (topic = "") => {
  const lower = topic.toLowerCase();
  if (lower.includes("дизайн") || lower.includes("ui") || lower.includes("ux")) {
    return <IoColorPaletteOutline />;
  }
  if (lower.includes("аналит") || lower.includes("data")) {
    return <IoStatsChart />;
  }
  return <IoCodeSlash />;
};

export const TaskDetailPage = () => {
  const { id } = useParams();
  const { data: detail, isPending, isError, refetch } = useTask(id);
  const { data: profile } = useMe();
  const [rightTab, setRightTab] = useState("submit");
  const [aiResult, setAiResult] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const historyQ = useQuery({
    queryKey: ["task-submissions-history", id],
    queryFn: () => getTaskSubmissionsHistory(id),
    enabled: rightTab === "history" && Boolean(id),
  });

  if (isPending) return <Loader />;

  if (!detail) {
    return (
      <div className={cls.detail_page}>
        <Link className={cls.detail_back_btn} to="/tasks">
          <FaArrowLeft aria-hidden="true" /> Назад к заданиям
        </Link>
        <div className={cls.empty_filter}>
          <p role="alert">{isError ? "Не удалось загрузить задание." : "Задание не найдено."}</p>
          <button type="button" className={cls.boost_btn} onClick={() => refetch()}>
            Повторить загрузку
          </button>
        </div>
      </div>
    );
  }

  const submission = detail.mySubmission ?? detail.submission;
  const status = submission?.status ?? "NONE";
  const canSubmit = status === "NONE" || status === "REVISION";
  const statusMeta = STATUS_META[status] ?? { label: "Не отправлено", key: "new" };
  const deadline = detail.personalDeadline ?? detail.deadline;
  const requirements = Array.isArray(detail?.requirements)
    ? detail.requirements
    : [];
  const hasMaterials = Boolean(detail?.exampleLink || detail?.attachmentLink);

  return (
    <div className={cls.detail_page} data-aos="fade-up">
      <Link className={cls.detail_back_btn} to="/tasks">
        <FaArrowLeft aria-hidden="true" /> Назад к заданиям
      </Link>

      <div className={cls.detail_grid}>
        <div className={cls.detail_left}>
          <div className={cls.detail_hero}>
            <div className={cls.detail_hero_icon}>
              {getTaskIcon(detail?.topic)}
            </div>

            <div className={cls.detail_hero_info}>
              {detail?.topic && (
                <span className={cls.topic_badge}>{detail.topic}</span>
              )}
              <h1>{detail?.title}</h1>
              <p className={cls.detail_desc}>{detail?.description}</p>

              <div className={cls.detail_meta_row}>
                {detail?.hasScore && detail?.maxScore != null && (
                  <span className={cls.meta_pill}>
                    <IoStar className={cls.star_icon} /> {detail.maxScore} баллов
                  </span>
                )}
                {deadline && (
                  <time className={cls.meta_pill} dateTime={deadline}>
                    <IoCalendarOutline aria-hidden="true" /> До{" "}
                    {new Date(deadline).toLocaleString("ru-RU", { dateStyle: "short", timeStyle: "short" })}
                  </time>
                )}
                {detail?.topic && (
                  <span className={cls.meta_pill}>
                    <IoBookOutline /> {detail.topic}
                  </span>
                )}
                {detail?.isBonus && (
                  <span className={cls.meta_pill_bonus}>
                    <IoGiftOutline /> Бонусное
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className={cls.detail_cards_row}>
            <div className={cls.info_card}>
              <div className={cls.info_card_title}>
                <IoListOutline className={cls.info_icon} />
                <h3>Требования к выполнению</h3>
              </div>

              {requirements.length > 0 ? (
                <ul className={cls.req_list}>
                  {requirements.map((req, idx) => (
                    <li key={idx}>
                      <IoCheckmarkCircle className={cls.req_check} />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={cls.info_fallback}>
                  {detail?.description || "Выполните задание и прикрепите ссылку на решение."}
                </p>
              )}
            </div>

            <div className={cls.info_card}>
              <div className={cls.info_card_title}>
                <IoAttachOutline className={cls.info_icon} />
                <h3>Материалы</h3>
              </div>

              {hasMaterials ? (
                <div className={cls.materials_list}>
                  {detail?.exampleLink && (
                    <a
                      href={detail.exampleLink}
                      target="_blank"
                      rel="noreferrer"
                      className={cls.material_link}
                    >
                      <span>Пример реализации</span>
                      <IoOpenOutline />
                    </a>
                  )}
                  {detail?.attachmentLink && (
                    <a
                      href={detail.attachmentLink}
                      target="_blank"
                      rel="noreferrer"
                      className={cls.material_link}
                    >
                      <span>Материалы к заданию</span>
                      <IoOpenOutline />
                    </a>
                  )}
                </div>
              ) : (
                <p className={cls.info_fallback}>Дополнительные материалы не прикреплены</p>
              )}
            </div>
          </div>
        </div>

        <div className={cls.detail_right}>
          <div className={academyCls.tabs} style={{ marginBottom: "14px" }} role="tablist" aria-label="Разделы сдачи ДЗ">
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "submit"}
              className={`${academyCls.tab} ${rightTab === "submit" ? academyCls.tabActive : ""}`}
              onClick={() => setRightTab("submit")}
            >
              Сдача
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "ai"}
              data-testid="task-ai-tab"
              className={`${academyCls.tab} ${rightTab === "ai" ? academyCls.tabActive : ""}`}
              onClick={() => setRightTab("ai")}
            >
              ИИ-проверка
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={rightTab === "history"}
              className={`${academyCls.tab} ${rightTab === "history" ? academyCls.tabActive : ""}`}
              onClick={() => setRightTab("history")}
            >
              История
            </button>
          </div>

          {rightTab === "submit" && (
            <>
              <div className={cls.submit_card_header}>
                <div className={cls.submit_icon_wrap}>
                  <IoCloudUploadOutline />
                </div>
                <h3>
                  {submission?.status === "REVISION"
                    ? "Повторная отправка"
                    : "Отправка решения"}
                </h3>
              </div>

              {canSubmit ? (
                <SolutionForm key={id} taskId={id} submission={submission} />
              ) : (
                <div className={cls.submitted_locked}>
                  <span className={`${cls.status_pill} ${cls[`pill_${statusMeta.key}`]}`}>
                    <IoCheckmarkCircle aria-hidden="true" /> {statusMeta.label}
                  </span>
                  {submission?.score != null && (
                    <p className={cls.locked_title}>
                      Оценка: {submission.score}{detail.maxScore != null && `/${detail.maxScore}`}
                    </p>
                  )}
                </div>
              )}

              <DeadlineBoost task={detail} boosters={profile?.deadlineBoosters} />
            </>
          )}

          {rightTab === "ai" && (
            <div className={academyCls.stack} data-testid="task-ai-panel">
              <h3>ИИ-проверка решения</h3>
              <p className={academyCls.muted}>
                Автоматический разбор вашей последней сдачи. Вывод отображается безопасно в текстовом виде.
              </p>
              <div className={academyCls.msgBubble}>
                {aiResult?.feedback || submission?.aiCheck?.feedback || submission?.aiFeedback || "Разбор ИИ ещё не сформирован. Нажмите кнопку ниже после отправки ДЗ."}
              </div>
              <button
                type="button"
                className={academyCls.button}
                disabled={aiLoading}
                onClick={async () => {
                  setAiLoading(true);
                  try {
                    const res = await runTaskAiCheck(id);
                    setAiResult(res);
                    toast.success(res.queued ? "Запущена ИИ-проверка" : "ИИ-проверка обновлена");
                  } catch {
                    toast.error("Не удалось запустить ИИ-проверку");
                  } finally {
                    setAiLoading(false);
                  }
                }}
              >
                {aiLoading ? "Проверяем…" : "Запустить ИИ-проверку"}
              </button>
            </div>
          )}

          {rightTab === "history" && (
            <div className={academyCls.stack}>
              <h3>История попыток</h3>
              {(historyQ.data?.submissions || []).length === 0 ? (
                <p className={academyCls.muted}>Попыток сдачи пока нет.</p>
              ) : (
                (historyQ.data?.submissions || []).map((item) => (
                  <div key={item.id} className={academyCls.msgBubble}>
                    <strong>Версия #{item.version} · {item.status}</strong>
                    {item.score != null && <div>Оценка: {item.score}</div>}
                    {item.reviewerComment && <div className={academyCls.muted}>{item.reviewerComment}</div>}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
