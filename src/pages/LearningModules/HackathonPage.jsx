import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { FaTrophy } from "react-icons/fa";
import { toast } from "react-toastify";
import { api } from "../../App/api.js";
import { Avatar } from "../../components/Avatar.jsx";
import { Loader } from "../../components/Loader.jsx";
import { StaggerItem } from "../../components/MotionPrimitives.jsx";
import { Tilt3DCard } from "../../components/Tilt3DCard.jsx";
import { useMe } from "../../hooks/useMe.js";
import cls from "./learning.module.scss";

const phases = { UPCOMING: "Предстоящий", ACTIVE: "Приём работ", JUDGING: "Судейство", FINISHED: "Завершён" };
const dateFormat = new Intl.DateTimeFormat("ru", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bishkek" });

function apiError(error, fallback) {
  const data = error?.response?.data;
  const details = data?.message || data?.detail || data?.memberIds || data?.githubUrl || data?.deployUrl || data?.name || data?.pitchNote;
  if (typeof details === "string") return details;
  if (Array.isArray(details)) return details.join(" ");
  return fallback;
}

function LoadError({ retry, children }) {
  return <div className={cls.panel} role="alert">
    <p>{children}</p>
    <button className={cls.button} onClick={retry}>Повторить</button>
  </div>;
}

export function HackathonListPage() {
  const query = useQuery({
    queryKey: ["hackathons"],
    queryFn: async ({ signal }) => (await api.get("/hackathons", { signal })).data,
  });
  return <section className={`${cls.page} ${cls.stack}`}>
    <header><h1>Хакатоны</h1></header>
    {query.isPending && <Loader />}
    {query.isError && <LoadError retry={query.refetch}>Не удалось загрузить хакатоны.</LoadError>}
    {query.data?.hackathons.length === 0 && <p className={cls.muted}>Для вашей группы пока нет хакатонов.</p>}
    <div className={cls.grid}>{query.data?.hackathons.map((event, idx) => <StaggerItem key={event.id} index={idx}><article className={`${cls.panel} ${cls.eventCard}`}>
      <div className={cls.row}>
        <span className={cls.tag}>{phases[event.status]}</span>
        {event.isParticipating && <span className={cls.muted}>{event.teamStatus === "SUBMITTED" ? "Решение отправлено" : "Вы в команде"}</span>}
      </div>
      <h2>{event.title}</h2>
      <p className={cls.muted}>{event.description}</p>
      <p>Дедлайн <time dateTime={event.endsAt}>{dateFormat.format(new Date(event.endsAt))}</time></p>
      <Link className={`${cls.button} ${cls.secondary}`} to={`/hackathons/${encodeURIComponent(event.id)}`}>Открыть хакатон</Link>
    </article></StaggerItem>)}</div>
  </section>;
}

function Countdown({ time }) {
  const seconds = Math.max(0, Math.ceil(time / 1000));
  const format = (number) => String(number).padStart(2, "0");
  return <span className={cls.countdown} role="timer" aria-label="Осталось до дедлайна">
    {seconds >= 86400 && `${Math.floor(seconds / 86400)} д. `}{format(Math.floor(seconds / 3600) % 24)}:{format(Math.floor(seconds / 60) % 60)}:{format(seconds % 60)}
  </span>;
}

function TeamRoster({ members }) {
  return <ul className={cls.roster}>{members.map((member) => <li key={member.id}>
    <Avatar src={member.avatarUrl} frame={member.activeAvatarFrame} size={36} />
    <span>{member.name}</span>
  </li>)}</ul>;
}

function RegisterTeam({ event, refresh }) {
  const [group, setGroup] = useState(false);
  const [selected, setSelected] = useState([]);
  const [name, setName] = useState("");
  const register = useMutation({
    mutationFn: (memberIds) => api.post(`/hackathons/${encodeURIComponent(event.id)}/register-team`, { name, memberIds }),
    onSuccess: () => {
      toast.success("Команда зарегистрирована");
      return refresh();
    },
  });
  const candidates = event.eligibleMembers;
  const chosen = selected.filter((id) => candidates.some((item) => item.id === id));
  return <section className={cls.panel}>
    <h2>Участие</h2>
    <div className={cls.row}>
      <button type="button" className={`${cls.button} ${group ? cls.secondary : ""}`} aria-pressed={!group} onClick={() => setGroup(false)}>
        Участвовать соло
      </button>
      {candidates.length > 0 && <button type="button" className={`${cls.button} ${group ? "" : cls.secondary}`}
        aria-pressed={group} onClick={() => setGroup(true)}>Выбрать одногруппников</button>}
    </div>
    <form className={cls.form} onSubmit={(event) => {
      event.preventDefault();
      register.mutate(group ? chosen : []);
    }}>
      <label>Название команды<input name="teamName" maxLength={100} value={name} required onChange={(event) => setName(event.target.value)} /></label>
      {group && <fieldset className={cls.members}>
        <legend>Одногруппники ({chosen.length}/3)</legend>
        {candidates.map((item) => <label key={item.id}>
          <input type="checkbox" checked={chosen.includes(item.id)} disabled={!chosen.includes(item.id) && chosen.length >= 3}
            onChange={(event) => setSelected(event.target.checked ? [...chosen, item.id] : chosen.filter((id) => id !== item.id))} />
          <Avatar src={item.avatarUrl} frame={item.activeAvatarFrame} size={28} />{item.name}
        </label>)}
      </fieldset>}
      {register.isError && <p role="alert">{apiError(register.error, "Не удалось зарегистрировать команду.")}</p>}
      <button className={cls.button} disabled={register.isPending || !name.trim() || (group && chosen.length === 0)}>
        {register.isPending ? "Регистрируем…" : "Зарегистрироваться"}
      </button>
    </form>
  </section>;
}

function SubmitSolution({ event, refresh }) {
  const saved = event.mySubmission;
  const send = useMutation({
    mutationFn: (solution) => api.post(`/hackathons/${encodeURIComponent(event.id)}/submit`, solution),
    onSuccess: () => {
      toast.success("Решение сохранено");
      return refresh();
    },
  });
  return <section className={cls.panel}>
    <h2>Решение команды</h2>
    {saved && <p className={cls.muted}>Последняя отправка <time dateTime={saved.submittedAt}>{dateFormat.format(new Date(saved.submittedAt))}</time></p>}
    <form className={cls.form} onSubmit={(event) => {
      event.preventDefault();
      send.mutate(Object.fromEntries(new FormData(event.currentTarget)));
    }}>
      <label>Репозиторий GitHub<input name="githubUrl" type="url" maxLength={500} required defaultValue={saved?.githubUrl} /></label>
      <label>Ссылка на живой проект<input name="deployUrl" type="url" maxLength={500} required defaultValue={saved?.deployUrl} /></label>
      <label>Описание решения<textarea name="pitchNote" maxLength={2500} rows="3" defaultValue={saved?.pitchNote} /></label>
      {send.isError && <p role="alert">{apiError(send.error, "Не удалось сохранить решение.")}</p>}
      <button className={cls.button} disabled={send.isPending}>{send.isPending ? "Сохраняем…" : saved ? "Обновить решение" : "Отправить решение"}</button>
    </form>
  </section>;
}

function HackathonDetail({ event, updatedAt, refresh, viewerId }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const serverNow = now + Date.parse(event.serverTime) - updatedAt;
  const timeLeft = Date.parse(event.endsAt) - serverNow;
  const phase = event.status === "ACTIVE" && timeLeft <= 0 ? "JUDGING" : event.status;
  const active = phase === "ACTIVE";
  const captain = Boolean(event.myTeam && event.myTeam.captainId === viewerId);
  return <>
    <header className={`${cls.panel} ${cls.eventHero}`}>
      <div className={`${cls.row} ${cls.spread}`}>
        <span className={cls.tag}>{phases[phase]}</span>
        {["UPCOMING", "ACTIVE"].includes(phase) && <Countdown time={timeLeft} />}
      </div>
      <h1>{event.title}</h1>
      <p className={cls.muted}>{event.description}</p>
      <p>Дедлайн <time dateTime={event.endsAt}>{dateFormat.format(new Date(event.endsAt))}</time> по Бишкеку</p>
    </header>
    <section className={cls.panel}>
      <h2>Кейс</h2>
      <p className={cls.prose}>{event.caseBrief}</p>
    </section>
    {active && !event.myTeam && <RegisterTeam event={event} refresh={refresh} />}
    {event.myTeam && <section className={cls.panel}>
      <h2>Ваша команда</h2>
      <h3>{event.myTeam.name}</h3>
      <TeamRoster members={event.myTeam.members} />
      {!captain && <p className={cls.muted}>Решение отправляет капитан.</p>}
      {event.mySubmission && <a href={event.mySubmission.deployUrl} target="_blank" rel="noreferrer">Открыть отправленный проект</a>}
    </section>}
    {active && captain && <SubmitSolution event={event} refresh={refresh} />}
    {phase === "FINISHED" && <section>
      <h2>Подиум</h2>
      {event.podium.length === 0 && <p className={cls.muted}>В этом хакатоне нет призовых команд.</p>}
      <ol className={cls.podium}>{event.podium.map((winner, idx) => <StaggerItem as="li" index={idx} key={winner.team.id}>
        <Tilt3DCard className={cls.panel} data-place={winner.place}>
          <span className={`${cls.row} ${cls.place}`}><FaTrophy aria-hidden="true" />{winner.place} место</span>
          <h3>{winner.team.name}</h3>
          <TeamRoster members={winner.team.members} />
          <p><strong>{winner.prizeCoins}</strong> монет каждому</p>
          <span className={cls.muted}>Оценка {winner.mentorScore}/100</span>
        </Tilt3DCard>
      </StaggerItem>)}</ol>
    </section>}
    <section>
      <h2>Команды</h2>
      {event.teams.length === 0 && <p className={cls.muted}>Пока никто не зарегистрировался.</p>}
      <div className={cls.grid}>{event.teams.map((team) => <article className={cls.panel} key={team.id}>
        <h3>{team.name}</h3>
        <TeamRoster members={team.members} />
        <span className={cls.muted}>{team.hasSubmission ? "Решение отправлено" : "Команда зарегистрирована"}</span>
      </article>)}</div>
    </section>
  </>;
}

export function HackathonDetailPage() {
  const { id } = useParams();
  const { data: profile } = useMe();
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["hackathon", id],
    queryFn: async ({ signal }) => (await api.get(`/hackathons/${encodeURIComponent(id)}`, { signal })).data,
    refetchInterval: (query) => query.state.data?.status === "FINISHED" ? false : 30_000,
  });
  const refresh = () => Promise.all([
    cache.invalidateQueries({ queryKey: ["hackathon", id] }),
    cache.invalidateQueries({ queryKey: ["hackathons"] }),
  ]);
  return <section className={`${cls.page} ${cls.stack}`}>
    <div><Link to="/hackathons" className={`${cls.button} ${cls.secondary}`}>Все хакатоны</Link></div>
    {query.isPending && <Loader />}
    {query.isError && !query.data && <LoadError retry={query.refetch}>{apiError(query.error, "Не удалось загрузить хакатон.")}</LoadError>}
    {query.data && <HackathonDetail key={id} event={query.data} updatedAt={query.dataUpdatedAt} refresh={refresh} viewerId={profile?.user?.id} />}
  </section>;
}
