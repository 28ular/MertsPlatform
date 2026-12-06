import { useEffect, useRef, useState } from "react";
import { purchaseProduct } from "../../../api/community.js";
import cls from "../community.module.scss";

export function PurchaseDialog({ product, operation, balance, onClose, onPurchased, onRejected, onUncertain }) {
  const dialog = useRef(null);
  const [pending, setPending] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { dialog.current.showModal(); }, []);

  function close() {
    dialog.current.close();
    onClose();
  }
  async function buy() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const result = await purchaseProduct({ productId: product.id, requestId: operation.requestId, expectedPriceCoins: operation.expectedPriceCoins });
      onPurchased(result);
      close();
    } catch (err) {
      if ([400, 404, 409].includes(err.response?.status)) {
        setError("Покупка не выполнена: цена, остаток или баланс изменились. Закройте окно и выберите товар заново.");
        setRejected(true);
        onRejected();
      } else {
        onUncertain();
        setError("Не удалось подтвердить покупку. Нажмите «Подтвердить покупку» ещё раз: повторный запрос не спишет монеты дважды.");
      }
    } finally {
      setPending(false);
    }
  }
  return <dialog ref={dialog} className={cls.dialog} aria-labelledby="purchase-title"
    onCancel={(event) => { event.preventDefault(); if (!pending) close(); }}>
    <h2 id="purchase-title">Подтвердить покупку</h2>
    <p>{product.title}</p>
    <p className={cls.price}>{operation.expectedPriceCoins} монет</p>
    {operation.uncertain
      ? <p>Проверим результат предыдущего запроса. Повторного списания не будет.</p>
      : <p>Было → Станет: <b>{balance} → {balance - operation.expectedPriceCoins}</b></p>}
    <p>Покупка не уменьшит ваши баллы и место в рейтинге.</p>
    {error && <p role="alert" className={cls.error}>{error}</p>}
    <div className={cls.actions}>
      <button type="button" disabled={pending} onClick={close}>Отмена</button>
      <button type="button" className={cls.primary} disabled={pending || rejected || balance < operation.expectedPriceCoins}
        onClick={buy}>{pending ? "Покупаем…" : "Подтвердить покупку"}</button>
    </div>
  </dialog>;
}
