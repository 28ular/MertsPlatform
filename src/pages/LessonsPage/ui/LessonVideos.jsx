import { motion } from "framer-motion";
import { useSearchParams } from "react-router-dom";
import cls from "../styles/lessons.module.scss";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import { Loader } from "../../../components/Loader.jsx";
import { StaggerItem, TAP_SCALE } from "../../../components/MotionPrimitives.jsx";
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
          className={cls.video}
          src={`https://www.youtube.com/embed/${currentLesson?.youtubeId}`}
          title={currentLesson.title}
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        ></iframe>
        <div className={cls.video_paginasion}>
          <motion.button
            type="button"
            disabled={index === 0}
            className={cls.paginasion_btn}
            whileTap={TAP_SCALE}
            onClick={() => selectLesson(-1)}
          >
            <FaArrowLeft aria-hidden="true" />
            Предыдущий урок
          </motion.button>
          <div className={cls.paginasion_info}>{index + 1} урок</div>
          <motion.button
            type="button"
            className={cls.paginasion_btn}
            disabled={index === lessons.length - 1}
            whileTap={TAP_SCALE}
            onClick={() => selectLesson(1)}
          >
            Следующий урок <FaArrowRight aria-hidden="true" />
          </motion.button>
        </div>
        {lessons.length > 1 && (
          <ul className={cls.lesson_playlist} aria-label="Список уроков">
            {lessons.map((lesson, idx) => {
              const active = lesson.id === currentLesson.id;
              return (
                <StaggerItem key={lesson.id} as="li" index={idx}>
                  <motion.button
                    type="button"
                    whileTap={TAP_SCALE}
                    className={`${cls.lesson_item} ${active ? cls.lesson_item_active : ""}`}
                    aria-current={active ? "true" : undefined}
                    onClick={() => setParams({ lesson: lesson.id })}
                  >
                    <span className={cls.lesson_num}>{idx + 1}</span>
                    <span className={cls.lesson_name}>{lesson.title}</span>
                  </motion.button>
                </StaggerItem>
              );
            })}
          </ul>
        )}
        <LessonQuizCard lessonId={currentLesson.id} />
      </div>
      <LessonTutor lessonId={currentLesson.id} />
    </div>
  );
};
