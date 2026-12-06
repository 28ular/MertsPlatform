import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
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
import { getTaskById } from "../../../../api/getTasks.js";
import { Loader } from "../../../components/Loader.jsx";
import { DeadlineBoost } from "./DeadlineBoost.jsx";
import { SubmissionHistory } from "./SubmissionHistory.jsx";
import { SolutionForm } from "./SolutionForm.jsx";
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

export function TaskDetailPage() {
  const { id } = useParams();
  return id && id !== "undefined" ? <TaskDetail key={id} id={id} /> : <p>Задание не найдено.</p>;
}

const TaskDetail = ({ id }) => {
  const navigate = useNavigate();

  const { data: detail, isPending: fetching, isError: error, refetch } = useQuery({
    queryKey: ["task", id],
    queryFn: () => getTaskById(id),
    retry: 1,
  });

  if (fetching) return <Loader />;

  if (error || !detail) {
    return (
      <div className={cls.detail_page}>
        <button
          className={cls.detail_back_btn}
          onClick={() => navigate("/tasks")}
        >
          <FaArrowLeft /> Назад к заданиям
        </button>
        <div className={cls.empty_filter}>
          <p>{error ? "Не удалось загрузить задание" : "Задание не найдено"}</p>
          <button type="button" className={cls.boost_btn} onClick={() => refetch()}>Повторить</button>
        </div>
      </div>
    );
  }

  const submission = detail?.mySubmission || detail?.submission;
  const canSubmit = !submission || submission.status === "NONE" || submission.status === "REVISION";
  const statusMeta = STATUS_META[submission?.status] || {
    label: "Не отправлено",
    key: "new",
  };
  const dateValue = detail.personalDeadline ?? detail.deadline;
  const requirements = Array.isArray(detail?.requirements)
    ? detail.requirements
    : [];
  const hasMaterials = Boolean(detail?.exampleLink || detail?.attachmentLink);

  return (
    <div className={cls.detail_page}>
      <button
        className={cls.detail_back_btn}
        onClick={() => navigate("/tasks")}
      >
        <FaArrowLeft /> Назад к заданиям
      </button>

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
              <h1>{detail.order}. {detail.title}</h1>
              <p className={cls.detail_desc}>{detail?.description}</p>

              <div className={cls.detail_meta_row}>
                {detail?.maxScore != null && (
                  <span className={cls.meta_pill}>
                    <IoStar className={cls.star_icon} /> {detail.maxScore} баллов
                  </span>
                )}
                {dateValue && (
                  <span className={cls.meta_pill}>
                    <IoCalendarOutline />{" "}
                    {detail?.deadline ? "До " : ""}
                    {new Date(dateValue).toLocaleDateString("ru-RU")}
                  </span>
                )}
                {detail?.topic && (
                  <span className={cls.meta_pill}>
                    <IoBookOutline /> {detail.topic}
                  </span>
                )}
                {detail?.isBonus && (
                  <span className={cls.meta_pill_bonus}>
                    <IoGiftOutline /> Бонусное ДЗ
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

          <DeadlineBoost task={detail} />
          {canSubmit ? (
            <SolutionForm taskId={id} submission={submission} />
          ) : (
            <div className={cls.submitted_locked}>
              <IoCheckmarkCircle className={cls.locked_icon} />
              <p className={cls.locked_title}>{statusMeta.label}</p>
              <p className={cls.locked_desc}>
                Задание уже отправлено. Повторная отправка будет доступна только если ментор вернёт работу на доработку.
              </p>
            </div>
          )}
        </div>
      </div>
      <SubmissionHistory taskId={id} />
    </div>
  );
};
