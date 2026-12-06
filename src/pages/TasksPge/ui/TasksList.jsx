import { Loader } from "../../../components/Loader.jsx";
import { useTasks } from "../../../hooks/useTasks.js";
import cls from "../styles/task.module.scss";
import { TaskS } from "./Tasks.jsx";
import { TasksEmpty } from "./TasksEmpty.jsx";

export const TasksList = () => {
  const { data: tasks, isPending, isError, refetch } = useTasks();

  if (isPending) return <Loader />;

  return (
    <div className={cls.task}>
      {isError && !tasks ? (
        <div className={cls.empty_filter}>
          <p role="alert">Не удалось загрузить задания.</p>
          <button type="button" className={cls.boost_btn} onClick={() => refetch()}>
            Повторить загрузку
          </button>
        </div>
      ) : tasks.length === 0 ? (
        <TasksEmpty onRetry={refetch} />
      ) : (
        <TaskS tasks={tasks} />
      )}
    </div>
  );
};
