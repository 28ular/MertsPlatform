import { useSearchParams } from "react-router-dom";
import { Loader } from "../../../components/Loader.jsx";
import { useTasks } from "../../../hooks/useTasks.js";
import { useMe } from "../../../hooks/useMe.js";
import { TaskS } from "./Tasks.jsx";
import cls from "../styles/task.module.scss";

export const TasksList = () => {
  const [params] = useSearchParams();
  const { data: user } = useMe();
  const month = params.get("month") === "all" ? "all" : undefined;
  const { data, isPending, isError, refetch } = useTasks(month);

  if (isPending) return <Loader />;
  if (isError) return <div className={cls.empty_filter} role="alert">
    <p>Не удалось загрузить задания.</p>
    <button className={cls.boost_btn} onClick={() => refetch()}>Повторить</button>
  </div>;

  return <div className={cls.task}>
    <div className={cls.task_content}>
      <TaskS datas={data} currentMonth={user?.user?.currentMonth} />
    </div>
  </div>;
};
