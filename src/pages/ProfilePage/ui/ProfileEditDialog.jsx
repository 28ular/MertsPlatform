import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ToastContainer, toast } from "react-toastify";
import { uploadAvatar, uploadBanner } from "../../../../api/sendProfile.js";
import { api } from "../../../App/api.js";
import { AvatarFrames } from "./AvatarFrames.jsx";
import { ProfileTelegramConnect } from "./ProfileTelegramConnect.jsx";
import cls from "../styles/profile.module.scss";
import ui from "../../LearningModules/learning.module.scss";

const toastOptions = { containerId: "profile-edit" };

export function ProfileEditDialog({ dialog, user, refetch, isTelegramConnected, telegramUsername }) {
  const queryClient = useQueryClient();

  function report(type, message) {
    toast[type](message, dialog.current?.open ? toastOptions : undefined);
  }

  const { mutate, isPending, variables } = useMutation({
    mutationFn: async ({ field, value }) => {
      if (field === "avatarUrl") return uploadAvatar(value);
      if (field === "bannerUrl") return uploadBanner(value);
      return (await api.patch("/users/me", { name: value })).data.user;
    },
    onSuccess: async (updatedUser, { field }) => {
      await queryClient.cancelQueries({ queryKey: ["me"] });
      queryClient.setQueryData(["me"], (current) => current?.user?.id === user.id ? {
        ...current, user: { ...current.user, [field]: updatedUser[field] },
      } : current);
      report("success", "Профиль обновлён");
    },
    onError: () => report("error", "Не удалось сохранить профиль. Попробуйте ещё раз."),
  });

  function saveName(event) {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get("name").trim();
    mutate({ field: "name", value: name });
  }

  function changeImage(field, event) {
    const input = event.currentTarget;
    const file = input.files[0];
    input.value = "";
    if (file) mutate({ field, value: file });
  }

  return (
    <dialog ref={dialog} className={`${ui.panel} ${cls.dialog}`} aria-labelledby="profile-edit-title"
      onClose={(event) => event.currentTarget.querySelectorAll("form").forEach((form) => form.reset())}>
      <div className={cls.dialog_header}>
        <h2 id="profile-edit-title">Редактирование профиля</h2>
        <button type="button" className={`${ui.button} ${ui.secondary}`} onClick={() => dialog.current.close()}>
          Закрыть
        </button>
      </div>

      <form className={cls.name_form} onSubmit={saveName}>
        <label>
          Имя
          <input name="name" autoComplete="name" defaultValue={user.name ?? ""} maxLength={255} disabled={isPending} />
        </label>
        <button type="submit" className={ui.button} disabled={isPending}>
          {isPending && variables.field === "name" ? "Сохраняем…" : "Сохранить имя"}
        </button>
      </form>

      <div className={cls.media_fields}>
        <label>
          {isPending && variables.field === "avatarUrl" ? "Загружаем фото…" : "Фото профиля"}
          <input type="file" name="avatar" accept="image/*" disabled={isPending} onChange={(e) => changeImage("avatarUrl", e)} />
        </label>
        <label>
          {isPending && variables.field === "bannerUrl" ? "Загружаем обложку…" : "Обложка"}
          <input type="file" name="banner" accept="image/*" disabled={isPending} onChange={(e) => changeImage("bannerUrl", e)} />
        </label>
      </div>

      <AvatarFrames user={user} report={report} />
      <ProfileTelegramConnect isConnected={isTelegramConnected} telegramUsername={telegramUsername}
        refetch={refetch} report={report} />
      <ToastContainer {...toastOptions} theme="dark" role="status" />
    </dialog>
  );
}
