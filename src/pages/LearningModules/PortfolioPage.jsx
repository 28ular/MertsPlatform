import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { publicApi, resolveMediaUrl } from "../../App/api.js";
import { Avatar } from "../../components/Avatar.jsx";
import { Loader } from "../../components/Loader.jsx";
import cls from "./learning.module.scss";

const dateFormat = new Intl.DateTimeFormat("ru", { dateStyle: "medium" });

export function PortfolioPage() {
  const { username } = useParams();
  const query = useQuery({
    queryKey: ["portfolio", username],
    staleTime: 0,
    retry: false,
    queryFn: async ({ signal }) => (await publicApi.get(`/public/portfolio/${encodeURIComponent(username)}`, { signal })).data,
  });
  const profile = query.data;

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Портфолио ${profile.name}`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Ссылка скопирована");
    } catch (error) {
      if (error.name !== "AbortError") toast.error("Не удалось поделиться ссылкой. Скопируйте её из адресной строки.");
    }
  }

  return (
    <div className={cls.publicPage}>
      <main className={`${cls.page} ${cls.stack}`}>
        {query.isPending && <Loader />}
        {query.isError && <section className={cls.panel}>
          <h1>Портфолио недоступно</h1>
          {query.error.response?.status !== 404 && <button className={cls.button} onClick={() => query.refetch()}>Повторить</button>}
        </section>}
        {profile && !query.isError && <>
          <header className={cls.panel}>
            <div className={cls.banner}>{profile.bannerUrl && <img src={resolveMediaUrl(profile.bannerUrl)} alt="" width="1600" height="400" />}</div>
            <div className={`${cls.row} ${cls.spread}`}>
              <div className={cls.row}>
                <Avatar src={profile.avatarUrl} frame={profile.activeAvatarFrame} size={72} />
                <div>
                  <h1>{profile.name}</h1>
                  <span className={cls.muted}>@{profile.login}{profile.groupNumber && ` · Группа ${profile.groupNumber}`}</span>
                </div>
              </div>
              <button className={cls.button} onClick={share}>Поделиться</button>
            </div>
            <dl className={cls.stats}>
              <div><dt>Месяц обучения</dt><dd>{profile.currentMonth}</dd></div>
              <div><dt>Баллы</dt><dd>{profile.totalScore}</dd></div>
              <div><dt>Стрик, дней</dt><dd>{profile.streakCount}</dd></div>
            </dl>
          </header>
          <section>
            <h2>Принятые проекты</h2>
            {profile.acceptedProjects.length > 0 ? <div className={cls.grid}>
              {profile.acceptedProjects.map((project, index) => <article className={cls.panel} key={`${project.taskTitle}-${index}`}>
                <h3>{project.taskTitle}</h3>
                <p className={cls.row}>
                  {project.topic && <span className={cls.tag}>{project.topic}</span>}
                  {project.score !== null && <span>{project.score}{project.maxScore !== null && ` / ${project.maxScore}`} баллов</span>}
                </p>
                {project.reviewedAt && <p className={cls.muted}>Принято {dateFormat.format(new Date(project.reviewedAt))}</p>}
                {project.solutionLink && <a className={`${cls.button} ${cls.secondary}`} href={project.solutionLink} target="_blank" rel="noreferrer">Открыть проект</a>}
              </article>)}
            </div> : <p className={cls.muted}>Здесь появятся принятые работы.</p>}
          </section>
          <section>
            <h2>Достижения</h2>
            {profile.achievements.length > 0 ? <div className={cls.grid}>
              {profile.achievements.map((award) => <article className={`${cls.panel} ${cls.row}`} key={award.id}>
                {award.iconUrl && <img className={cls.awardIcon} src={resolveMediaUrl(award.iconUrl)} alt="" width="40" height="40" loading="lazy" />}
                <div><h3>{award.title}</h3><p className={cls.muted}>{award.description}</p></div>
              </article>)}
            </div> : <p className={cls.muted}>Полученных достижений пока нет.</p>}
          </section>
        </>}
      </main>
    </div>
  );
}
