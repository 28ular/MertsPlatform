import { useState } from "react";
import { uploadBanner } from "../../../../api/sendProfile.js";
import cls from "../styles/profile.module.scss";
import { Spin } from "antd";
import { toast } from "react-toastify";
import { resolveMediaUrl } from "../../../App/api.js";

export const ProfileBanner = ({ banner, refetch }) => {
  const [loading, setLoading] = useState(false);
  const bannerSrc = resolveMediaUrl(banner);

  const stylesFn = {
    indicator: {
      color: "#8b5cf6",
    },
  };
  return (
    <>
      <div
        className={cls.banner}
        data-aos="zoom-in"
        style={{ backgroundImage: `url(${bannerSrc})` }}
      >
        <label className={cls.banner_btn}>
          {loading ? (
            <>
              <p>Загрузка баннера </p>
              <Spin
                styles={stylesFn}
                style={{ marginLeft: "10px" }}
                size="small"
              />
            </>
          ) : (
            "Изменить обложку"
          )}
          <input
            type="file"
            accept="image/*"
            onChange={async (e) => {
              const file = e.target.files[0];
              if (!file) return;
              setLoading(true);
              try {
                await uploadBanner(file);
                await refetch?.();
              } catch {
                toast.error("Не удалось загрузить обложку. Попробуйте ещё раз.");
              } finally {
                setLoading(false);
              }
            }}
          />
        </label>
      </div>
    </>
  );
};
