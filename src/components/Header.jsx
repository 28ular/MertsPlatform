import cls from "../../src/components/header.module.scss";
import { FaHome,  FaTasks ,FaMedal  } from "react-icons/fa";
import { FaBookOpenReader } from "react-icons/fa6";
import { FaRegMessage } from "react-icons/fa6";
import { useNavigate } from "react-router-dom";
import { IoMdExit } from "react-icons/io";
import { ProfileImgMobile } from "./ProfileImgMobile.jsx";
import { HiMiniQuestionMarkCircle } from "react-icons/hi2";
import { logout } from "../../api/logout.js";
import { toast } from "react-toastify";
import { useEffect, useState } from "react";
import { api } from "../App/api.js";

export const Header = () => {
  const [instructionUrl, setInstructionUrl] = useState(
    "/MertsPlatform_Instruction.pdf",
  );

  useEffect(() => {
    api
      .get("/system/config")
      .then((res) => {
        const url = res?.data?.instructionPdfUrl;
        if (url) setInstructionUrl(url);
      })
      .catch(() => {});
  }, []);
  const feutersItems = [
    {
      id: 2,
      name: "Главная",
      img: FaHome,
      path: "main",
    },
    {
      id: 3,
      name: "Мои уроки",
      img: FaBookOpenReader,
      path: "lessons",
    },
    {
      id: 4,
      name: "Задания",
      img: FaTasks,
      path: "tasks",
    },

    {
      id: 5,
      name: "Ачивки",
      img: FaMedal ,
      path: "achievements",
    },
    {
      id: 6,
      name: "Профиль",
      img: ProfileImgMobile,
      path: "profile",
    },
  ];

  const Handlelogout = async () => {
    try {
      navigate("/auth", { replace: true });
      await logout();
    } catch (error) {
        toast.error(
        "Не удалось выйти из системы. Попробуйте еще раз.",
      );
    }
  };
  const navigate = useNavigate();
  return (
    <>
      <div className={cls.header}>
        <div className={cls.header_items}>
          <div className={cls.feuters}>
            <div className={cls.feut_items}>
              {feutersItems?.map((i) => (
                <div
                  key={i?.id}
                  className={cls.feut_item}
                  onClick={() => navigate(`/${i.path}`)}
                >
                  <div className={cls.imgs}>
                    <i.img />
                  </div>
                  <h4>{i?.name}</h4>
                </div>
              ))}
              <div className={cls.feut_item}>
                <div className={cls.imgs}>
                  <HiMiniQuestionMarkCircle className={cls.l} />
                </div>
                <h4>
                  <a
                    href={instructionUrl}
                    target="_blank"
                    rel="noreferrer"
                    download
                  >
                    Инструкция
                  </a>
                </h4>
              </div>
            </div>
            <div className={cls.header_footer}>
              <div className={cls.support}>
                <FaRegMessage className={cls.supp_img} />
                <h4
                  onClick={() =>
                    (window.location.href = "https://t.me/Merts228")
                  }
                >
                  Нужна помощь?
                </h4>
              </div>
              <div className={cls.exit}>
                <div className={cls.exit_item} onClick={Handlelogout}>
                  <IoMdExit className={cls.supp_img} />
                  <h4>Выйти</h4>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
