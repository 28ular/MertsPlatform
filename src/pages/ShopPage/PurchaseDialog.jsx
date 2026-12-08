import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import { FaCoins } from "react-icons/fa";
import { IoClose } from "react-icons/io5";
import { purchaseProduct } from "../../../api/community.js";
import { Frame3DPreview } from "../../components/Frame3DPreview.jsx";
import { TAP_SCALE } from "../../components/MotionPrimitives.jsx";
import achievements from "../AchievementsPage/styles/achievements.module.scss";
import cls from "../community.module.scss";
import { ProductIcon } from "./ProductIcon.jsx";

export function PurchaseDialog({ product, balance, userId, avatarUrl, owned, onClose, onPurchased, onRejected }) {
  const dialog = useRef(null);
  const storageKey = `shop-order:${userId}:${product.id}`;
  const [savedOrder, setSavedOrder] = useState(() => {
    try {
      const order = JSON.parse(sessionStorage.getItem(storageKey));
      return typeof order?.requestId === "string" && Number.isSafeInteger(order.expectedPriceCoins) ? order : null;
    } catch {
      return null;
    }
  });
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const element = dialog.current;
    if (!element.open) element.showModal();
  }, []);

  function close() {
    dialog.current?.close();
    onClose();
  }

  function clearOrder() {
    sessionStorage.removeItem(storageKey);
    setSavedOrder(null);
  }

  const purchase = useMutation({
    mutationFn: purchaseProduct,
    async onSuccess(result) {
      clearOrder();
      await onPurchased(result);
      close();
    },
    onError(error) {
      if ([400, 404, 409].includes(error.response?.status)) {
        clearOrder();
        onRejected();
        setErrorMessage(error.response.data?.detail || "Условия покупки изменились. Откройте товар заново.");
      } else {
        setErrorMessage("Ответ о покупке не получен. Проверьте её повторно.");
      }
    },
  });

  const price = savedOrder?.expectedPriceCoins ?? product.priceCoins;
  const outOfStock = product.stock === 0;
  const affordable = balance != null && balance >= price;
  const canBuy = Boolean(userId) && !owned && affordable && !outOfStock && !purchase.isError;
  const canConfirm = !purchase.isPending && (savedOrder || canBuy);
  let hint = "";
  if (!userId) hint = "Дождитесь загрузки профиля";
  else if (owned) hint = "Рамка уже куплена";
  else if (outOfStock) hint = "Товара нет в наличии";
  else if (balance != null && !affordable) hint = `Не хватает баллов: ${price - balance}`;

  function confirm() {
    if (!canConfirm) return;
    const request = savedOrder ?? {
      requestId: crypto.randomUUID(),
      expectedPriceCoins: product.priceCoins,
    };

    try {
      sessionStorage.setItem(storageKey, JSON.stringify(request));
    } catch {
      setErrorMessage("Не удалось сохранить данные заказа. Разрешите хранение данных для сайта и повторите.");
      return;
    }

    setErrorMessage("");
    setSavedOrder(request);
    purchase.mutate({
      productId: product.id,
      requestId: request.requestId,
      expectedPriceCoins: request.expectedPriceCoins,
    });
  }

  return (
    <dialog
      ref={dialog}
      className={cls.dialog}
      aria-labelledby="purchase-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!purchase.isPending) close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !purchase.isPending) close();
      }}
    >
      <div className={`${achievements.achievement_detail_wrapper} ${cls.dialogWrapper}`}>
        <div className={`${achievements.achievement_detail_card} ${cls.dialogCard}`}>
          <button
            className={`${achievements.detail_close_btn} ${cls.closeButton}`}
            type="button"
            aria-label="Закрыть"
            onClick={close}
            disabled={purchase.isPending}
          >
            <IoClose aria-hidden="true" />
          </button>

          <div className={`${achievements.detail_top} ${cls.dialogTop}`}>
            <Frame3DPreview
              compact
              avatarUrl={avatarUrl}
              frame={product.itemType === "AVATAR_FRAME" ? product.metadata?.frameSlug : null}
              size={64}
              icon={
                product.itemType === "AVATAR_FRAME"
                  ? null
                  : <ProductIcon product={product} size={52} className={achievements.detail_icon} />
              }
            />
            <div className={`${achievements.detail_title_block} ${cls.dialogTitle}`}>
              <h1 id="purchase-title">{product.title}</h1>
            </div>
            <div className={achievements.detail_badges}>
              <span className={achievements.detail_points}>
                <FaCoins aria-hidden="true" /> {price} баллов
              </span>
            </div>
          </div>

          <div className={achievements.detail_body}>
            {product.description && (
              <section className={achievements.detail_section} aria-labelledby="product-description">
                <h2 className={cls.descriptionTitle} id="product-description">Описание</h2>
                <p>{product.description}</p>
              </section>
            )}
            <dl className={achievements.detail_section}>
              <div className={cls.summaryRow}>
                <dt>Остаток</dt>
                <dd>{product.stock ?? "Уточняется"}</dd>
              </div>
              <div className={cls.summaryRow}>
                <dt>Баланс</dt>
                <dd>{balance ?? "—"}</dd>
              </div>
              {affordable && !savedOrder && !owned && !outOfStock && (
                <div className={cls.summaryRow}>
                  <dt>Баланс после покупки</dt>
                  <dd>{balance - price}</dd>
                </div>
              )}
            </dl>
          </div>

          {errorMessage && <p className={cls.purchaseError} role="alert">{errorMessage}</p>}
          {!errorMessage && !savedOrder && hint && <p className={cls.purchaseHint}>{hint}</p>}
          {savedOrder && !errorMessage && !purchase.isPending && (
            <p className={cls.purchaseHint}>Подтвердите результат предыдущего заказа.</p>
          )}

          <div className={`${achievements.detail_footer} ${cls.actions}`}>
            <motion.button type="button" whileTap={TAP_SCALE} onClick={close} disabled={purchase.isPending}>Отмена</motion.button>
            <motion.button type="button" whileTap={TAP_SCALE} className={cls.primary} onClick={confirm} disabled={!canConfirm}>
              {purchase.isPending ? "Покупаем…" : savedOrder ? "Проверить покупку" : "Подтвердить"}
            </motion.button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
