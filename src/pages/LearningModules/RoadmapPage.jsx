import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { FaCheck, FaFlag, FaLock } from "react-icons/fa";
import { api } from "../../App/api.js";
import { Loader } from "../../components/Loader.jsx";
import { StaggerItem } from "../../components/MotionPrimitives.jsx";
import cls from "./learning.module.scss";

const labels = { COMPLETED: "Пройдено", ACTIVE: "Текущий", LOCKED: "Закрыто" };
const submissionLabels = { ACCEPTED: "Принято", SENT: "Отправлено", IN_REVIEW: "На проверке", REVISION: "На доработку" };

function SkillNode({ node, branch, complete, pending, index }) {
  const locked = node.status === "LOCKED";
  const Icon = node.status === "COMPLETED" ? FaCheck : locked ? FaLock : FaFlag;
  return <StaggerItem as="li" index={index} className={`${cls.panel} ${cls.skill}`} data-status={node.status}>
    <div className={cls.row}>
      <span className={cls.skillMarker}><Icon aria-hidden="true" /></span>
      <span className={cls.muted}>{labels[node.status]}</span>
    </div>
    <h3>{node.title}</h3>
    <div className={cls.row}>
      <span className={cls.muted}>{branch}</span>
      {node.badge && <span className={cls.tag}>{node.badge}</span>}
    </div>
    {locked ? <p className={cls.muted}>Откроется по мере прохождения курса.</p> : <>
      <progress max="100" value={node.progress} aria-label="Прогресс по теме" />
      <ul className={cls.skillTasks}>
        {node.tasks.map((task) => <li key={task.id}>
          <Link to={`/tasks/${encodeURIComponent(task.id)}`}>{task.title}</Link>
          <span className={cls.muted}>{task.isBonus && "Бонус · "}{submissionLabels[task.submissionStatus] ?? "Не сдано"}</span>
        </li>)}
      </ul>
      <div className={cls.row}>
        <Link className={`${cls.button} ${cls.secondary}`} to={`/lessons?lesson=${encodeURIComponent(node.lessonId)}`}>К уроку</Link>
        {node.canMarkComplete && <button type="button" className={cls.button} disabled={pending}
          onClick={() => complete(node.lessonId)}>Отметить пройденным</button>}
      </div>
    </>}
  </StaggerItem>;
}

export function RoadmapPage() {
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const month = params.get("month");
  const roadmap = useQuery({
    queryKey: ["roadmap", month],
    queryFn: async ({ signal }) => (await api.get("/roadmap", {
      signal,
      params: month ? { month } : undefined,
    })).data,
    retry: (count, error) => error.response?.status !== 400 && count < 3,
  });
  const complete = useMutation({
    mutationFn: (id) => api.post(`/lessons/${encodeURIComponent(id)}/complete`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["roadmap"] }),
  });
  const data = roadmap.data;
  return <section className={`${cls.page} ${cls.stack}`}>
    <header className={`${cls.row} ${cls.spread}`}>
      <h1>Карта навыков</h1>
      {data?.availableMonths?.length > 1 ? (
        <select className={cls.roadmapMonth} aria-label="Месяц обучения" value={data.activeMonth}
          onChange={(event) => {
            complete.reset();
            setParams({ month: event.target.value });
          }}>
          {data.availableMonths.map((number) => <option key={number} value={number}>Месяц {number}</option>)}
        </select>
      ) : data && <p className={cls.muted}>Месяц {data.activeMonth ?? data.month}</p>}
    </header>
    {roadmap.isPending && <Loader />}
    {roadmap.isError && <div className={cls.panel} role="alert">
      {roadmap.error.response?.status === 400 && month ? <>
        <p>Месяц обучения недоступен.</p>
        <button className={cls.button} onClick={() => setParams({}, { replace: true })}>Открыть доступный месяц</button>
      </> : <>
        <p>Не удалось загрузить карту навыков.</p>
        <button className={cls.button} onClick={() => roadmap.refetch()}>Повторить</button>
      </>}
    </div>}
    {complete.isError && <p role="alert">{complete.error.response?.data?.message || "Не удалось отметить урок. Попробуйте ещё раз."}</p>}
    {data?.branches.length === 0 && <p className={cls.muted}>В этом месяце ещё нет уроков.</p>}
    {data?.branches.map((branch) => <section key={branch.name}>
      <h2>{branch.name}</h2>
      <ol className={cls.track}>
        {branch.nodes.map((node, idx) => <SkillNode key={node.lessonId} index={idx} node={node} branch={branch.name} complete={complete.mutate} pending={complete.isPending} />)}
      </ol>
    </section>)}
  </section>;
}
