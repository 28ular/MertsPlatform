import { useState } from "react";
import { toast } from "react-toastify";
import { uploadBanner } from "../../../../api/sendProfile.js";
import { resolveAssetUrl } from "../../../utils/resolveAssetUrl.js";
import cls from "../styles/profile.module.scss";

export function ProfileBanner({ banner, onUpload }) {
  const [loading, setLoading] = useState(false);
  const src = resolveAssetUrl(banner);

  async function changeBanner(event) {
    const file = event.currentTarget.files[0];
    if (!file) return;
    setLoading(true);
    try {
      onUpload(await uploadBanner(file));
    } catch {
      toast.error("Не удалось обновить обложку.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={cls.banner} style={src ? { backgroundImage: `url("${src}")` } : undefined}>
      <label className={cls.upload}>
        {loading ? "Загрузка…" : "Изменить обложку"}
        <input type="file" accept="image/*" onChange={changeBanner} disabled={loading} />
      </label>
    </div>
  );
}
