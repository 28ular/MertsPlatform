import { useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { useState } from "react";
import { FaLock } from "react-icons/fa";
import { api } from "../../../App/api.js";
import { Avatar } from "../../../components/Avatar.jsx";
import { Frame3DPreview } from "../../../components/Frame3DPreview.jsx";
import { TAP_SCALE } from "../../../components/MotionPrimitives.jsx";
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
  const selected = selection ?? active ?? frames[0][0];
  const ownedIds = new Set(user.unlockedAvatarFrames ?? []);
  const previewEntry = frames.find(([id]) => id === selected) ?? frames[0];
  const previewOwned = ownedIds.has(previewEntry[0]);
  const canApply = selected !== active && previewOwned;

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

  const subtitle = previewOwned
    ? (previewEntry[0] === active ? "Активная рамка" : "Куплена · можно применить")
    : "Доступна в Merts Shop";

  return (
    <section className={cls.dialog_section} aria-labelledby="profile-frames">
      <h3 id="profile-frames">Рамки профиля</h3>
      <Frame3DPreview
        avatarUrl={user.avatarUrl}
        frame={previewEntry[0]}
        size={88}
        title={`Рамка «${previewEntry[1]}»`}
        subtitle={subtitle}
      />
      <form
        className={cls.dialog_section}
        onReset={() => setSelection(null)}
        onSubmit={(event) => {
          event.preventDefault();
          if (canApply) mutate(selected);
        }}
      >
        <div className={cls.frame_options}>
          {frames.map(([id, label]) => {
            const isOwned = ownedIds.has(id);
            return (
              <motion.button
                key={id}
                type="button"
                whileTap={TAP_SCALE}
                aria-pressed={selected === id}
                disabled={isPending}
                onClick={() => setSelection(id)}
              >
                <Avatar src={user.avatarUrl} frame={id} size={44} />
                <span>{label}</span>
                {!isOwned && <FaLock aria-label="Не куплена" style={{ fontSize: "12px", opacity: 0.7 }} />}
              </motion.button>
            );
          })}
        </div>
        <div className={ui.row}>
          <motion.button type="submit" className={ui.button} whileTap={TAP_SCALE} disabled={isPending || !canApply}>
            Применить
          </motion.button>
          {active && (
            <motion.button
              type="button"
              className={`${ui.button} ${ui.secondary}`}
              whileTap={TAP_SCALE}
              disabled={isPending}
              onClick={() => mutate(null)}
            >
              Снять рамку
            </motion.button>
          )}
        </div>
      </form>
      <Link className={cls.shop_link} to="/shop">Выбрать рамку в магазине</Link>
    </section>
  );
}
