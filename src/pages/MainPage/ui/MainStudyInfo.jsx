import { lazy } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import imgs from "../../../images/team-ular.webp";
import { TAP_SCALE } from "../../../components/MotionPrimitives.jsx";
import { HeroMertsFallback, ThreeStage } from "../../../components/three/ThreeBoundary.jsx";
import cls from "../styles/main.module.scss";

const HeroMertsScene = lazy(() => import("../../../components/three/HeroMertsScene.jsx"));

export function MainHero({ name, continueTo }) {
  return (
    <section className={cls.hero} aria-labelledby="main-welcome">
      <div className={cls.hero_content} data-testid="hero-content">
        <h2 id="main-welcome">Дорогой <span>{name}</span>!</h2>
        <p>Добро пожаловать в MertsPlatform</p>
        <motion.div className={cls.hero_action_wrap} whileTap={TAP_SCALE}>
          <Link className={cls.hero_action} to={continueTo}>Продолжить обучение</Link>
        </motion.div>
      </div>
      <div className={cls.hero_scene} data-testid="hero-3d-stage" aria-hidden="true">
        <ThreeStage fallback={<HeroMertsFallback />}>
          {(onLost) => <HeroMertsScene onContextLost={onLost} />}
        </ThreeStage>
      </div>
    </section>
  );
}

export function MainStudyInfo() {
  const navigate = useNavigate();

  return (
    <div className={cls.team}>
      <div className={cls.team_content}>
        <div className={cls.team_title}>
          <span className={cls.s}>Основатель</span>
          <h2>Кто работал над сайтом</h2>
          <p>Благодаря ему MertsPlatform стал тем местом, где ты сейчас развиваешься</p>
        </div>
        <motion.button type="button" whileTap={TAP_SCALE} onClick={() => navigate("/about")}>
          Подробнее
        </motion.button>
      </div>
      <div className={cls.imgUlars} style={{ backgroundImage: `url(${imgs})` }}></div>
    </div>
  );
}
