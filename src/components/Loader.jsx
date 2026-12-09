import cls from "./footer.module.scss";

export const Loader = () => {
  return (
    <div className={cls.loader} role="status" aria-label="Загрузка">
      <span className={cls.spinner} aria-hidden="true" />
    </div>
  );
};
