import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useState } from "react";
import { api } from "../../../App/api.js";
import { Avatar } from "../../../components/Avatar.jsx";
import cls from "../styles/profile.module.scss";
import ui from "../../LearningModules/learning.module.scss";

const frames = [
  ["gold", "Золото"],
  ["neon", "Неон"],
  ["flame", "Пламя"],
  ["cyber", "Кибер"],
];

export function AvatarFrames({ user, report }) {
  const [selection, setSelection] = useState(null);
  const queryClient = useQueryClient();
  const active = user.activeAvatarFrame ?? user.avatarFrame;
  const selected = selection ?? active;
  const owned = frames.filter(([id]) => user.unlockedAvatarFrames?.includes(id));
  const canApply = selected !== active && owned.some(([id]) => id === selected);
  const { mutate, isPending } = useMutation({
    mutationFn: async (activeAvatarFrame) => {
      const { data } = await api.patch("/users/me", { activeAvatarFrame });
      return data.user;
    },
    onSuccess: async (updatedUser, frame) => {
      if (queryClient.getQueryData(["me"])?.user?.id !== user.id) return;
      await queryClient.cancelQueries({ queryKey: ["me"] });
      queryClient.setQueryData(["me"], (profile) => profile?.user?.id === user.id ? {
        ...profile,
        user: {
          ...profile.user,
          activeAvatarFrame: updatedUser.activeAvatarFrame,
          avatarFrame: updatedUser.avatarFrame,
        },
      } : profile);
      setSelection(null);
      report("success", frame ? "Рамка применена" : "Рамка снята");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["leaderboard"] }),
        queryClient.invalidateQueries({ queryKey: ["achievement"] }),
      ]);
    },
    onError: () => report("error", "Не удалось изменить рамку. Попробуйте ещё раз."),
  });

  return (
    <section className={cls.dialog_section} aria-labelledby="profile-frames">
      <h3 id="profile-frames">Рамки профиля</h3>
      {(owned.length > 0 || active) && (
        <form className={cls.dialog_section} onReset={() => setSelection(null)} onSubmit={(event) => {
          event.preventDefault();
          if (canApply) mutate(selected);
        }}>
          <div className={cls.frame_options}>
            {owned.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={selected === id}
                disabled={isPending} onClick={() => setSelection(id)}>
                <Avatar src={user.avatarUrl} frame={id} size={44} />
                {label}
              </button>
            ))}
          </div>
          <div className={ui.row}>
            <button type="submit" className={ui.button} disabled={isPending || !canApply}>
              Применить
            </button>
            {active && (
              <button type="button" className={`${ui.button} ${ui.secondary}`}
                disabled={isPending} onClick={() => mutate(null)}>Снять рамку</button>
            )}
          </div>
        </form>
      )}
      <Link className={cls.shop_link} to="/shop">Выбрать рамку в магазине</Link>
    </section>
  );
}
