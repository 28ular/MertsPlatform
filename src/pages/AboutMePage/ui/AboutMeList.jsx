import { motion } from "framer-motion";
import { FiAward, FiCode, FiFlag, FiMap } from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import { StaggerItem, TAP_SCALE } from "../../../components/MotionPrimitives.jsx";
import { Tilt3DCard } from "../../../components/Tilt3DCard.jsx";
import imranPhoto from "../../../images/team-imran.webp";
import ularPhoto from "../../../images/team-ular.webp";
import cls from "../styles/about.module.scss";

export const AboutMeList = () => {
  const navigate = useNavigate();

  function goBack() {
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate("/main", { replace: true });
    }
  }

  return (
    <div className={cls.about}>
      <header className={cls.header}>
        <motion.button className={cls.action} type="button" whileTap={TAP_SCALE} onClick={goBack}>
          <span aria-hidden="true">←</span> Назад
        </motion.button>
        <h1>О проекте и команде</h1>
        <p>Миссия MertsPlatform — помочь студентам освоить программирование через практику и видеть свой прогресс.</p>
      </header>

      <section className={`${cls.card} ${cls.hero}`} aria-labelledby="about-mission">
        <span className={cls.badge} translate="no">MertsPlatform × Geeks Academy</span>
        <h2 id="about-mission">Зачем создана MertsPlatform</h2>
        <p>Видеоуроки, проверка кода, карта навыков и геймификация складываются в один учебный маршрут. Смотри урок, применяй знания в задании и отслеживай, что уже освоено.</p>
        <ul className={cls.tags} aria-label="Технологии и принципы">
          <li translate="no">React + Vite</li>
          <li translate="no">Django + PostgreSQL</li>
          <li>Практика на проектах</li>
          <li>Обратная связь</li>
        </ul>
      </section>

      <section aria-labelledby="about-team">
        <h2 id="about-team" className={cls.sectionTitle}>Кто работал над сайтом</h2>
        <div className={cls.grid}>
          <StaggerItem index={0}>
            <Tilt3DCard as="article" className={cls.card}>
              <div className={cls.person}>
                <img className={cls.portrait} src={ularPhoto} width="88" height="88" alt="" />
                <div>
                  <h3>Улар Матеев</h3>
                  <div className={cls.roles}>
                    <span className={cls.badge}>Основатель</span>
                    <span className={cls.badge}>Frontend-разработчик</span>
                  </div>
                </div>
              </div>
              <p>Придумал MertsPlatform и разработал интерфейс, где студенты смотрят уроки, сдают задания и следят за результатами.</p>
            </Tilt3DCard>
          </StaggerItem>
          <StaggerItem index={1}>
            <Tilt3DCard as="article" className={cls.card}>
              <div className={cls.person}>
                <img className={cls.portrait} src={imranPhoto} width="88" height="88" alt="" />
                <div>
                  <h3>Имран</h3>
                  <span className={cls.badge}>PM · Backend · DevOps</span>
                </div>
              </div>
              <p>Руководит проектом. Спроектировал архитектуру и бэкенд, интегрировал AI-тьютора, реализовал систему мотивации и отвечает за выкладку платформы.</p>
            </Tilt3DCard>
          </StaggerItem>
        </div>
      </section>

      <section aria-labelledby="about-features">
        <h2 id="about-features" className={cls.sectionTitle}>Ключевые возможности платформы</h2>
        <div className={cls.grid}>
          <article className={cls.card}>
            <h3 className={cls.featureTitle}><FiCode aria-hidden="true" /> Практика и AI-разбор</h3>
            <p>Автоматическая проверка GitHub-репозиториев, AI-подсказки по коду и голосовые отзывы менторов.</p>
          </article>
          <Link className={cls.card} to="/roadmap">
            <h3 className={cls.featureTitle}><FiMap aria-hidden="true" /> Карта навыков</h3>
            <p>Пошаговое дерево прогресса по месяцам и темам обучения.</p>
          </Link>
          <article className={cls.card}>
            <h3 className={cls.featureTitle}><FiAward aria-hidden="true" /> Геймификация и Merts Shop</h3>
            <p>Баллы, ударный режим со щитами, достижения, рамки профиля и магазин мерча.</p>
          </article>
          <article className={cls.card}>
            <h3 className={cls.featureTitle}><FiFlag aria-hidden="true" /> Хакатоны и портфолио</h3>
            <p>Командные спринты с подиумом для трёх лучших команд и публичная страница выпускника для резюме.</p>
          </article>
        </div>
      </section>

      <div className={`${cls.card} ${cls.cta}`}>
        <p>Выбери урок и продолжи обучение.</p>
        <motion.div whileTap={TAP_SCALE} style={{ display: "inline-flex" }}>
          <Link className={`${cls.action} ${cls.primary}`} to="/lessons">Перейти к обучению</Link>
        </motion.div>
      </div>
    </div>
  );
};
