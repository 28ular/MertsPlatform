import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { api } from "../../../App/api.js";
import cls from "../../LearningModules/learning.module.scss";
import profile from "../styles/profile.module.scss";

export function PortfolioSettings({ user }) {
  const queryClient = useQueryClient();
  const changeVisibility = useMutation({
    mutationFn: async (isPublicPortfolio) => (await api.patch("/users/me", { isPublicPortfolio })).data.user,
    onSuccess: async (updatedUser) => {
      await queryClient.cancelQueries({ queryKey: ["me"] });
      queryClient.setQueryData(["me"], (current) => current?.user?.id === user.id ? {
        ...current, user: { ...current.user, isPublicPortfolio: updatedUser.isPublicPortfolio },
      } : current);
      queryClient.removeQueries({ queryKey: ["portfolio", user.login] });
    },
    onError: () => toast.error("Не удалось сохранить настройку портфолио."),
  });

  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(`/p/${encodeURIComponent(user.login)}`, window.location.origin).href);
      toast.success("Ссылка для резюме скопирована");
    } catch {
      toast.error("Не удалось скопировать ссылку.");
    }
  }

  return (
    <section className={cls.panel}>
      <h2>Публичное портфолио</h2>
      <p className={cls.muted}>По ссылке видны имя, группа, принятые работы и достижения.</p>
      <div className={profile.portfolio_actions}>
        <label className={`${cls.row} ${cls.button} ${cls.secondary}`}>
          <input type="checkbox" role="switch" checked={changeVisibility.isPending ? changeVisibility.variables : Boolean(user.isPublicPortfolio)}
            disabled={changeVisibility.isPending}
            onChange={(event) => changeVisibility.mutate(event.target.checked)} />
          <span>Публичное портфолио</span>
        </label>
        <button className={cls.button} disabled={!user.isPublicPortfolio || changeVisibility.isPending} onClick={copy}>
          Скопировать ссылку для резюме
        </button>
      </div>
    </section>
  );
}
