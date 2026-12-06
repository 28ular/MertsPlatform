import { useState } from "react";
import { Link, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { IoEyeSharp } from "react-icons/io5";
import { FaEyeSlash } from "react-icons/fa";
import { loginUser } from "../../../../api/loginApi.js";
import { registerUser } from "../../../../api/RegisterApi.js";
import { publicApi } from "../../../App/api.js";
import { usePlatformConfig } from "../../../hooks/usePlatformConfig.js";
import { useAuth } from "../../../store/authStore.js";
import { resolveAssetUrl } from "../../../utils/resolveAssetUrl.js";
import cls from "../loginStyles/login.module.scss";

const defaultVignette = {
  login: "Добро пожаловать на MertsPlatform",
  register: "Начните обучение на MertsPlatform",
};

export function Login() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const telegram = useOutletContext();
  const linking = telegram.status === "link";
  const checking = telegram.status === "checking";
  const registering = pathname === "/register" && !linking && !checking;
  const screen = registering ? "register" : "login";
  const { data: config, isPending } = usePlatformConfig();
  const platform = config?.platform ?? config;
  const vignette = platform?.authVignette?.[screen];
  const imageUrl = resolveAssetUrl(vignette?.imageUrl ?? platform?.authVignetteImageUrl);
  const quote = vignette?.quote || platform?.authVignetteQuote;
  const author = vignette?.author || platform?.authVignetteAuthor;
  const videoUrl = resolveAssetUrl(platform?.authBackgroundVideoUrl ??
    (platform?.authBackgroundVideoUrl === null || isPending ? "" : "/api/v1/media/auth-bg"));
  const [failedImage, setFailedImage] = useState("");
  const [failedVideo, setFailedVideo] = useState("");
  const [motionPaused, setMotionPaused] = useState(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState(null);
  const mode = linking ? "telegram" : screen;

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const login = fields.get("login").trim();
    const password = fields.get("password");
    const groupNumber = fields.get("groupNumber")?.trim();
    if (!login || !password.trim() || (registering && (!groupNumber || password.trim().length < 8))) {
      setFailure({ mode, message: "Проверьте обязательные поля." });
      return;
    }
    setLoading(true);
    setFailure(null);
    try {
      let session;
      if (linking) {
        const { data } = await publicApi.post("/auth/telegram-webapp/link", {
          initData: telegram.initData, login, password,
        });
        session = data;
      } else {
        session = registering
          ? await registerUser(login, password, groupNumber)
          : await loginUser(login, password);
      }
      if (!session.accessToken) throw new Error("Сервер не вернул данные сессии.");
      useAuth.getState().setSession(session);
      if (linking) telegram.finishLink();
      navigate(linking ? "/lessons" : "/main", { replace: true });
    } catch (error) {
      const message = error.response?.data?.message;
      setFailure({ mode, message: typeof message === "string" ? message : error.isAxiosError
        ? "Не удалось привязать аккаунт. Попробуйте ещё раз."
        : error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={cls.wrapper}>
      {videoUrl && failedVideo !== videoUrl && (
        <>
          {!motionPaused && (
            <video
              key={videoUrl}
              src={videoUrl}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              aria-hidden="true"
              className={cls.auth_bg_video}
              onError={() => setFailedVideo(videoUrl)}
            />
          )}
          <div className={cls.auth_bg_overlay} aria-hidden="true" />
          <button className={cls.motion} type="button" onClick={() => setMotionPaused(!motionPaused)}>
            {motionPaused ? "Включить фон" : "Пауза фона"}
          </button>
        </>
      )}
      <div className={`${cls.split} ${registering ? cls.login_swapped : ""}`}>
        <aside className={cls.login_items_left} aria-label="Виньетка">
          {imageUrl && failedImage !== imageUrl && (
            <img src={imageUrl} alt="" width="112" height="112" onError={() => setFailedImage(imageUrl)} />
          )}
          {quote ? <blockquote>«{quote}»</blockquote> : <p>{defaultVignette[screen]}</p>}
          {quote && author && <p className={cls.author}>— {author}</p>}
        </aside>
        <section className={cls.login_items}>
          {checking ? (
            <p role="status">Входим через Telegram…</p>
          ) : (
            <>
              <h1>{linking ? "Привязать аккаунт" : registering ? "Регистрация" : "Добро пожаловать"}</h1>
              <p>{linking ? "Введите логин и пароль MertsPlatform." : registering
                ? "Создайте аккаунт для обучения." : "Войдите в свой аккаунт."}</p>
              {telegram.status === "error" && (
                <div className={cls.notice} role="status">
                  Не удалось войти через Telegram.
                  <button type="button" onClick={telegram.retry}>Повторить</button>
                </div>
              )}
              <form key={mode} onSubmit={submit} className={cls.form}>
                <label htmlFor="login">Логин</label>
                <input id="login" name="login" autoComplete="username" spellCheck={false}
                  required minLength={registering ? 3 : undefined} />
                <label htmlFor="password">Пароль</label>
                <div className={cls.password}>
                  <input id="password" name="password" type={showPassword ? "text" : "password"}
                    autoComplete={registering ? "new-password" : "current-password"}
                    required minLength={registering ? 8 : undefined} />
                  <button type="button" aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
                    onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? <FaEyeSlash aria-hidden="true" /> : <IoEyeSharp aria-hidden="true" />}
                  </button>
                </div>
                {registering && (
                  <>
                    <label htmlFor="group-number">Номер группы</label>
                    <input id="group-number" name="groupNumber" autoComplete="off" required />
                  </>
                )}
                {failure?.mode === mode && <p className={cls.error} role="alert">{failure.message}</p>}
                <button className={cls.submit} type="submit" disabled={loading}>
                  {loading ? "Отправляем…" : linking ? "Привязать аккаунт" : registering
                    ? "Зарегистрироваться" : "Войти"}
                </button>
              </form>
              {!linking && <Link className={cls.switch} to={registering ? "/auth" : "/register"}>
                {registering ? "Уже есть аккаунт? Войти" : "Нет аккаунта? Зарегистрироваться"}
              </Link>}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
