import { Link, useNavigate } from "react-router-dom";
import img from "../../../images/mainpageImg.webp";
import imgs from "../../../images/team-ular.webp";
import cls from "../styles/main.module.scss";

export function MainHero({ name, continueTo }) {
  return (
    <section className={cls.hero} aria-labelledby="main-welcome">
      <div className={cls.hero_content}>
        <h2 id="main-welcome">Дорогой <span>{name}</span>!</h2>
        <p>Добро пожаловать в MertsPlatform</p>
        <Link className={cls.hero_action} to={continueTo}>Продолжить обучение</Link>
      </div>
      <div className={cls.hero_art} aria-hidden="true">
        <img src={img} alt="" width="1717" height="916" />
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
        <button onClick={() => navigate("/about")}>Подробнее</button>
      </div>
      <div className={cls.imgUlars} style={{ backgroundImage: `url(${imgs})` }}></div>
    </div>
  );
}
