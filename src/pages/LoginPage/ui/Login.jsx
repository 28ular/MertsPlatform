import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Link, Navigate, useLoaderData, useLocation, useMatch, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { IoEyeSharp } from "react-icons/io5";
import { FaEyeSlash } from "react-icons/fa";
import { loginUser } from "../../../../api/loginApi.js";
import { registerUser } from "../../../../api/RegisterApi.js";
import { API_URL, clearSession, publicApi, resolveAssetUrl, saveSession } from "../../../App/api.js";
import { MOTION_EASE, TAB_SPRING, TAP_SCALE } from "../../../components/MotionPrimitives.jsx";
import cls from "../loginStyles/login.module.scss";

const TELEGRAM_AUTO_LOGIN_SUPPRESSED = "telegramAutoLoginSuppressed";
const LAST_AUTH_VIGNETTE = "merts_last_auth_vignette";
const LAST_AUTH_QUOTE = "merts_last_auth_quote";
const FALLBACK_VIDEO_URL = `${API_URL}/media/auth-bg`;
const formCopy = {
  login: {
    title: "Добро пожаловать",
    subtitle: "Войдите в свой аккаунт",
    submit: "Войти",
  },
  register: {
    title: "Давайте зарегистрируемся",
    subtitle: "Создайте свой аккаунт",
    submit: "Зарегистрироваться",
  },
  reset: {
    title: "Восстановление доступа",
    subtitle: "Задайте новый пароль для своего аккаунта",
    submit: "Сохранить пароль",
  },
  telegram: {
    title: "Привязать аккаунт",
    subtitle: "Введите логин и пароль MertsPlatform для привязки Telegram",
    submit: "Привязать Telegram",
  },
};

function finishSession(session) {
  const { accessToken, access_token, token, access, refreshToken } = session ?? {};
  const accessJwt = accessToken || access_token || token || access;
  if (typeof accessJwt !== "string" || !accessJwt || typeof refreshToken !== "string" || !refreshToken) {
    throw new Error("Сервер не вернул данные сессии. Повторите вход.");
  }

  saveSession({ accessToken: accessJwt, refreshToken });
  sessionStorage.removeItem(TELEGRAM_AUTO_LOGIN_SUPPRESSED);
}

function formErrorMessage(error, mode) {
  const status = error.response?.status;
  if (status === 401 && mode === "login") return "Неверный логин или пароль.";
  if (status === 409 && mode === "register") return "Пользователь с таким логином уже существует.";
  if (status >= 500) return "Сервер временно недоступен. Попробуйте позже.";
  if (!error.isAxiosError) return error.message;
  if (!error.response) return "Не удалось связаться с сервером. Проверьте соединение.";

  const { detail, message } = error.response.data ?? {};
  if (typeof message === "string" && message) return message;
  if (Array.isArray(message) && message.every((item) => typeof item === "string") && message.length) {
    return message.join(", ");
  }
  if (typeof detail === "string" && detail) return detail;
  if (mode === "reset") {
    const errors = error.response.data?.newPassword ?? error.response.data?.new_password;
    return errors?.[0] || "Не удалось изменить пароль. Проверьте ссылку и повторите попытку.";
  }
  if (mode === "telegram") return "Не удалось привязать Telegram. Проверьте данные и повторите попытку.";
  if (mode === "register") return "Не удалось зарегистрироваться. Проверьте введённые данные.";
  return "Не удалось войти. Проверьте введённые данные.";
}

function Vignette({ active, items, fallback }) {
  const source = items?.length ? "items" : fallback ? "fallback" : "empty";

  return (
    <div className={`${cls.left_content} ${active ? cls.vignette_active : ""}`} aria-hidden={!active}>
      <VignetteContent key={`${active}:${source}`} active={active} items={items} fallback={fallback} />
    </div>
  );
}

function selectVignette(items, fallback, active) {
  if (!items?.length) return fallback;
  if (items.length === 1) return items[0];

  let candidates = items;
  if (active) {
    try {
      const lastVignette = localStorage.getItem(LAST_AUTH_VIGNETTE);
      const lastQuote = localStorage.getItem(LAST_AUTH_QUOTE);
      const remaining = items.filter((item) =>
        String(item.id || item.quote) !== lastVignette && item.quote !== lastQuote,
      );
      if (remaining.length) candidates = remaining;
    } catch {
      // Storage can be blocked by browser settings.
    }
  }

  return candidates[Math.floor(Math.random() * candidates.length)];
}

function VignetteContent({ active, items, fallback }) {
  const [vignette] = useState(() => selectVignette(items, fallback, active));
  const imageUrl = resolveAssetUrl(vignette?.imageUrl);
  const [failedImage, setFailedImage] = useState("");

  useEffect(() => {
    const identifier = vignette?.id || vignette?.quote;
    if (!active || !identifier) return;

    try {
      localStorage.setItem(LAST_AUTH_VIGNETTE, String(identifier));
      localStorage.setItem(LAST_AUTH_QUOTE, vignette.quote ?? "");
    } catch {
      // The selected card stays visible when storage is blocked.
    }
  }, [active, vignette]);

  return (
    <>
      <div className={cls.left_avatar_circle} aria-hidden="true">
        {imageUrl && imageUrl !== failedImage ? (
          <img src={imageUrl} alt="" width={220} height={220} onError={() => setFailedImage(imageUrl)} />
        ) : (
          <span>M</span>
        )}
      </div>
      {vignette?.quote && <blockquote className={cls.left_quote}>«{vignette.quote}»</blockquote>}
    </>
  );
}

function AuthBackground({ configuredUrl }) {
  const [failedVideos, setFailedVideos] = useState([]);
  const [motionPaused, setMotionPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const video = useRef(null);
  const videoUrl = [configuredUrl, FALLBACK_VIDEO_URL].find((url) => url && !failedVideos.includes(url));

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    function pauseForReducedMotion(event) {
      if (!event.matches) return;
      video.current?.pause();
      setMotionPaused(true);
    }
    preference.addEventListener("change", pauseForReducedMotion);
    return () => preference.removeEventListener("change", pauseForReducedMotion);
  }, []);

  if (!videoUrl) return null;

  function skipBrokenVideo() {
    setFailedVideos((failed) => [...failed, videoUrl]);
  }

  async function toggleMotion() {
    if (!motionPaused) {
      video.current.pause();
      setMotionPaused(true);
      return;
    }
    try {
      await video.current.play();
      setMotionPaused(false);
    } catch {
      skipBrokenVideo();
    }
  }

  return (
    <>
      <video
        ref={video}
        src={videoUrl}
        autoPlay={!motionPaused}
        loop
        muted
        playsInline
        preload={motionPaused ? "none" : "metadata"}
        aria-hidden="true"
        className={cls.auth_bg_video}
        hidden={motionPaused}
        onError={skipBrokenVideo}
      />
      <div className={cls.auth_bg_overlay} aria-hidden="true" hidden={motionPaused} />
      <button className={cls.motion} type="button" onClick={toggleMotion}>
        {motionPaused ? "Включить фон" : "Пауза фона"}
      </button>
    </>
  );
}

export function LoginRedirect() {
  const resetToken = useLoaderData();
  return <Navigate to="/auth" replace state={resetToken ? { resetToken } : null} />;
}

export const Login = () => {
  const navigate = useNavigate();
  const { state } = useLocation();
  const registering = Boolean(useMatch("/register"));
  const resetToken = !registering && state?.resetToken;
  const resetting = Boolean(resetToken);
  const webApp = window.Telegram?.WebApp;
  const initData = webApp?.initData;

  const [telegramStatus, setTelegramStatus] = useState(() => {
    if (!initData) return "idle";
    if (resetting) return "suppressed";
    return sessionStorage.getItem(TELEGRAM_AUTO_LOGIN_SUPPRESSED) === "1" ? "suppressed" : "checking";
  });
  const [telegramAttempt, setTelegramAttempt] = useState(0);
  const [togglePassword, setTogglePassword] = useState(false);
  const [failure, setFailure] = useState(null);
  const [loading, setLoading] = useState(false);
  const linking = telegramStatus === "unlinked" && !registering;
  const checking = !resetting && telegramStatus === "checking";
  const loginMode = linking ? "telegram" : "login";
  const mode = resetting ? "reset" : registering ? "register" : loginMode;
  const copy = formCopy[mode];

  const { data: platform, isPending: loadingPlatform } = useQuery({
    queryKey: ["auth-platform-config"],
    queryFn: async ({ signal }) => {
      const { data } = await publicApi.get("/system/config", { signal });
      return data?.platform ?? null;
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
  const configuredVideoUrl = resolveAssetUrl(platform?.authBackgroundVideoUrl);

  useEffect(() => {
    if (!initData) return;
    webApp.ready?.();
    webApp.expand?.();
  }, [webApp, initData]);

  useEffect(() => {
    if (resetting || !initData || sessionStorage.getItem(TELEGRAM_AUTO_LOGIN_SUPPRESSED) === "1") return;

    const controller = new AbortController();
    publicApi
      .post("/auth/telegram-webapp", { initData }, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        if (data.linked === false) {
          setTelegramStatus("unlinked");
          return;
        }
        if (data.linked !== true) throw new Error("Сервер не подтвердил вход через Telegram.");
        finishSession(data);
        navigate("/main", { replace: true });
      })
      .catch(() => {
        if (!controller.signal.aborted) setTelegramStatus("error");
      });
    return () => controller.abort();
  }, [initData, telegramAttempt, navigate, resetting]);

  function retryTelegram() {
    sessionStorage.removeItem(TELEGRAM_AUTO_LOGIN_SUPPRESSED);
    setFailure(null);
    setTelegramStatus("checking");
    setTelegramAttempt((attempt) => attempt + 1);
  }

  async function submit(event) {
    event.preventDefault();
    if (checking || loading) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const login = fields.get("login")?.trim();
    const password = fields.get("password");
    const groupNumber = fields.get("groupNumber")?.trim();
    if (!resetting && (!login || (registering && login.length < 3))) {
      setFailure({ mode, message: registering ? "Введите логин от 3 символов." : "Введите логин." });
      form.elements.login.focus();
      return;
    }
    if (registering && !groupNumber) {
      setFailure({ mode, message: "Введите номер группы." });
      form.elements.groupNumber.focus();
      return;
    }

    setLoading(true);
    setFailure(null);
    try {
      if (resetting) {
        await publicApi.post("/auth/reset-password", { token: resetToken, new_password: password });
        clearSession();
        sessionStorage.setItem(TELEGRAM_AUTO_LOGIN_SUPPRESSED, "1");
        setTelegramStatus(initData ? "suppressed" : "idle");
        navigate("/auth", { replace: true, state: { passwordReset: true } });
        return;
      }
      if (linking) {
        const { data } = await publicApi.post("/auth/telegram-webapp/link", { initData, login, password });
        finishSession(data);
      } else {
        const session = registering
          ? await registerUser(login, password, groupNumber)
          : await loginUser(login, password);
        finishSession(session);
      }
      navigate("/main", { replace: true });
    } catch (error) {
      setFailure({ mode, message: formErrorMessage(error, mode) });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={cls.wrapper}>
      <motion.div
        className={`${cls.glass} ${registering ? cls.login_swapped : ""}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: MOTION_EASE }}
      >
        <aside className={cls.login_items_left}>
          <Vignette active={!registering} items={platform?.authVignettes?.login} fallback={platform?.authVignette?.login} />
          <Vignette active={registering} items={platform?.authVignettes?.register} fallback={platform?.authVignette?.register} />
        </aside>
        <section className={cls.login_items} aria-labelledby="auth-title">
          {!resetting && !linking && (
            <nav className={cls.auth_tabs} aria-label="Режим входа">
              <Link
                to="/auth"
                className={`${cls.auth_tab} ${!registering ? cls.auth_tab_active : ""}`}
                aria-current={!registering ? "page" : undefined}
                onClick={() => {
                  setTogglePassword(false);
                  setFailure(null);
                }}
              >
                {!registering && (
                  <motion.span
                    layoutId="auth-mode-pill"
                    className={cls.auth_tab_pill}
                    transition={TAB_SPRING}
                    aria-hidden="true"
                  />
                )}
                <span className={cls.auth_tab_label}>Вход</span>
              </Link>
              <Link
                to="/register"
                className={`${cls.auth_tab} ${registering ? cls.auth_tab_active : ""}`}
                aria-current={registering ? "page" : undefined}
                onClick={() => {
                  setTogglePassword(false);
                  setFailure(null);
                }}
              >
                {registering && (
                  <motion.span
                    layoutId="auth-mode-pill"
                    className={cls.auth_tab_pill}
                    transition={TAB_SPRING}
                    aria-hidden="true"
                  />
                )}
                <span className={cls.auth_tab_label}>Регистрация</span>
              </Link>
            </nav>
          )}
          <h1 id="auth-title" className={registering ? cls.reds : cls.log}>
            {copy.title}
          </h1>
          <p className={cls.subtitle}>{copy.subtitle}</p>

          {state?.passwordReset && <p className={cls.notice} role="status">Пароль изменён. Войдите с новым паролем.</p>}
          {checking && <p className={cls.notice} role="status">Входим через Telegram…</p>}
          {!resetting && telegramStatus === "error" && (
            <p className={cls.notice} role="status">Не удалось войти через Telegram.</p>
          )}

          <form key={mode} onSubmit={submit}>
            <fieldset className={cls.fields} disabled={loading || checking}>
              {!resetting && <input
                type="text"
                name="login"
                aria-label="Логин"
                placeholder="Логин"
                autoComplete="username"
                spellCheck={false}
                minLength={registering ? 3 : undefined}
                maxLength={255}
                required
              />}
              <div className={cls.pass_input}>
                <input
                  type={togglePassword ? "text" : "password"}
                  name="password"
                  aria-label={resetting ? "Новый пароль" : "Пароль"}
                  placeholder={resetting ? "Новый пароль" : "Пароль"}
                  autoComplete={registering || resetting ? "new-password" : "current-password"}
                  minLength={registering || resetting ? 8 : undefined}
                  maxLength={1024}
                  required
                />
                <button
                  className={cls.pass_toggle}
                  type="button"
                  aria-label={togglePassword ? "Скрыть пароль" : "Показать пароль"}
                  onClick={() => setTogglePassword(!togglePassword)}
                >
                  {togglePassword ? <FaEyeSlash aria-hidden="true" /> : <IoEyeSharp aria-hidden="true" />}
                </button>
              </div>
              {registering && (
                <input
                  type="text"
                  name="groupNumber"
                  aria-label="Номер группы"
                  placeholder="Номер группы"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={64}
                  required
                />
              )}
              {failure?.mode === mode && <p className={cls.error} role="alert">{failure.message}</p>}
              <motion.button className={cls.submit} type="submit" whileTap={TAP_SCALE}>
                {loading ? "Отправляем…" : copy.submit}
              </motion.button>
            </fieldset>
          </form>

          <div className={cls.dontH}>
            {resetting ? <Link to="/auth" replace>Вернуться ко входу</Link> : <>
            {(telegramStatus === "error" || telegramStatus === "suppressed") && (
              <button className={cls.telegram_retry} type="button" onClick={retryTelegram} disabled={loading}>
                {telegramStatus === "error" ? "Повторить вход через Telegram" : "Войти через Telegram"}
              </button>
            )}
            <hr />
            <p>
              {registering ? "Уже есть аккаунт?" : "Нет аккаунта?"}{" "}
              <Link
                to={registering ? "/auth" : "/register"}
                onClick={() => {
                  setTogglePassword(false);
                  setFailure(null);
                }}
              >
                {registering ? "Войти" : "Создать"}
              </Link>
            </p>
            </>}
          </div>
        </section>
      </motion.div>
      {!loadingPlatform && <AuthBackground configuredUrl={configuredVideoUrl} />}
    </main>
  );
};
