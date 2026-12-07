import { useSearchParams } from "react-router-dom";
import cls from "../styles/lessons.module.scss";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import { Loader } from "../../../components/Loader.jsx";
import { useLess } from "../../../hooks/useLess.js";
import { LessonTutor } from "./LessonTutor.jsx";
import { LessonQuizCard } from "../../Academy/LessonQuizCard.jsx";
import learning from "../../LearningModules/learning.module.scss";
import { LessonsEmpty } from "./LessonsEmpty.jsx";

export const LessonVideos = () => {
  const [params, setParams] = useSearchParams();

  const { data: lessons = [], isPending, isError, refetch } = useLess();

  if (isPending) return <Loader />;

  const index = Math.max(0, lessons.findIndex((lesson) => lesson.id === params.get("lesson")));
  const currentLesson = lessons[index];
  const selectLesson = (offset) => setParams({ lesson: lessons[index + offset].id });

  if (isError) return <p>Упс ошибка!</p>
  if (lessons.length === 0) return <LessonsEmpty onRetry={refetch} />;


  return (
    <div className={learning.lessonLayout}>
      <div className={cls.videos}>
        <div className={cls.title}>
          <div className={cls.less_title}>
            <h1>{currentLesson?.title}</h1>
            <div className={cls.lesson_of_lesson}>
              Урок {index + 1} из {lessons?.length}
            </div>
          </div>
        </div>
        <iframe
          data-aos="zoom-in"
          className={cls.video}
          src={`https://www.youtube.com/embed/${currentLesson?.youtubeId}`}
          title={currentLesson.title}
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        ></iframe>
        <div className={cls.video_paginasion}>
          <button
            disabled={index === 0}
            className={cls.paginasion_btn}
            onClick={() => selectLesson(-1)}
          >
            <FaArrowLeft />
            Предыдущий урок
          </button>
          <div className={cls.paginasion_info}>{index + 1} урок</div>
          <button
            className={cls.paginasion_btn}
            disabled={index === lessons.length - 1}
            onClick={() => selectLesson(1)}
          >
            Следующий урок <FaArrowRight />
          </button>
        </div>
        <LessonQuizCard lessonId={currentLesson.id} />
      </div>
      <LessonTutor lessonId={currentLesson.id} />
    </div>
  );
};
