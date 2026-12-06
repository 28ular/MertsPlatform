import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { api } from "../../../App/api.js";
import { Avatar } from "../../../components/Avatar.jsx";
import cls from "../styles/profile.module.scss";

const frames = [
  ["gold", "Золото"],
  ["neon", "Неон"],
  ["flame", "Пламя"],
  ["cyber", "Кибер"],
];

export function AvatarFrames({ user }) {
  const queryClient = useQueryClient();
  const active = user.activeAvatarFrame ?? user.avatarFrame;
  const owned = frames.filter(([id]) => user.unlockedAvatarFrames?.includes(id));
  const { mutate, isPending } = useMutation({
    mutationFn: async (activeAvatarFrame) => {
      const { data } = await api.patch("/users/me", { activeAvatarFrame });
      return data.user;
    },
    onSuccess: async (updatedUser) => {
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
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["leaderboard"] }),
        queryClient.invalidateQueries({ queryKey: ["achievement"] }),
      ]);
    },
    onError: () => toast.error("Не удалось изменить рамку. Попробуйте ещё раз."),
  });

  return (
    <section className={cls.frames} aria-labelledby="profile-frames">
      <h2 id="profile-frames">Рамки профиля</h2>
      {owned.length === 0 && <Link to="/shop">Выбрать рамку в магазине</Link>}
      <div className={cls.frame_options}>
        {owned.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={active === id}
            disabled={isPending} onClick={() => mutate(id)}>
            <Avatar src={user.avatarUrl} frame={id} size={44} />{label}
          </button>
        ))}
        {active && (
          <button type="button" disabled={isPending} onClick={() => mutate(null)}>Снять рамку</button>
        )}
      </div>
    </section>
  );
}
