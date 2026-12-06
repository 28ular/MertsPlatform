import { useState } from "react";
import cls from "../styles/lessons.module.scss";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import { Loader } from "../../../components/Loader.jsx";
import { useLess } from "../../../hooks/useLess.js";
import { LessonsEmpty } from "./LessonsEmpty.jsx";

export const LessonVideos = () => {
  // const group = groups[userInfo.groupId];

  // const lessons = group?.lessons?.[group?.lessonsKey] || [];

  const [index, setIndex] = useState(0);

  const { data: lessons = [], isPending, isError, refetch } = useLess();

  if (isPending) return <Loader />;

  const currentIndex = Math.min(index, lessons.length - 1);
  const currentLesson = lessons[currentIndex];

  if (isError) return <p>Упс ошибка!</p>
  if (lessons.length === 0) return <LessonsEmpty onRetry={refetch} />;


  return (
    <>
      <div className={cls.videos}>
        <div className={cls.title}>
          <div className={cls.less_title}>
            <h1>{currentLesson?.title}</h1>
            <div className={cls.lesson_of_lesson}>
              Урок {currentIndex + 1} из {lessons?.length}
            </div>
          </div>
        </div>
        {currentLesson.youtubeId ? <iframe
          data-aos="zoom-in"
          className={cls.video}
          src={`https://www.youtube.com/embed/${encodeURIComponent(currentLesson.youtubeId)}`}
          title={currentLesson.title}
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        /> : <p>Видео пока недоступно.</p>}
        <div className={cls.video_paginasion}>
          <button
            disabled={currentIndex === 0}
            className={cls.paginasion_btn}
            onClick={() => setIndex(currentIndex - 1)}
          >
            <FaArrowLeft />
            Предыдущий урок
          </button>
          <div className={cls.paginasion_info}>{currentIndex + 1} урок</div>
          <button
            className={cls.paginasion_btn}
            disabled={currentIndex === lessons.length - 1}
            onClick={() => setIndex(currentIndex + 1)}
          >
            Следующий урок <FaArrowRight />
          </button>
        </div>
      </div>
    </>
  );
};
