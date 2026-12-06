import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { setAvatarFrame } from "../../../../api/community.js";
import { cacheMe } from "../../../hooks/useMe.js";
import { Avatar } from "../../../components/Avatar.jsx";
import cls from "../../community.module.scss";

const labels = { gold: "Золото", neon: "Неон", flame: "Пламя", cyber: "Кибер" };

export function AvatarFrames({ user }) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState(user.activeAvatarFrame);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const frames = (user.unlockedAvatarFrames || []).filter((slug) => labels[slug]);

  async function apply(frame) {
    setPending(true);
    setError("");
    try {
      const updated = await setAvatarFrame(frame);
      const current = queryClient.getQueryData(["me"]);
      cacheMe(queryClient, { ...current, user: { ...current.user, ...updated } });
      queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
      queryClient.invalidateQueries({ queryKey: ["achievement"] });
      setSelected(frame);
      toast.success(frame ? "Рамка применена" : "Рамка снята");
    } catch {
      setError("Не удалось изменить рамку. Повторите попытку.");
    } finally { setPending(false); }
  }
  return <section className={`${cls.page} ${cls.frames}`} aria-label="Рамки аватара">
    <h2>Рамка аватара</h2>
    <div className={cls.person}><Avatar user={user} size={80} frame={selected} label="Предпросмотр рамки" />
      <p>{selected ? labels[selected] : "Без рамки"}</p></div>
    <div className={cls.frame_options}>
      {frames.map((frame) => <button type="button" key={frame} aria-pressed={selected === frame} disabled={pending}
        aria-label={`Выбрать рамку ${labels[frame]}`} onClick={() => setSelected(frame)}>
        <Avatar user={user} size={48} frame={frame} />{labels[frame]}
      </button>)}
    </div>
    {!frames.length && <p>Купите рамку в Merts Shop, чтобы изменить аватар.</p>}
    {error && <p className={cls.error} role="alert">{error}</p>}
    <div className={cls.actions}>
      <button type="button" className={cls.primary} disabled={pending || !selected || !frames.includes(selected)} onClick={() => apply(selected)}>{pending ? "Сохраняем…" : "Применить"}</button>
      <button type="button" disabled={pending || !user.activeAvatarFrame} onClick={() => apply(null)}>Снять рамку</button>
    </div>
  </section>;
}
