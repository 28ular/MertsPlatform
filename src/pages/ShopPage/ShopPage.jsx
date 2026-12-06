import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { getCatalog, getOrders } from "../../../api/community.js";
import { useMe, cacheMe } from "../../hooks/useMe.js";
import { Avatar } from "../../components/Avatar.jsx";
import { resolveAssetUrl } from "../../utils/resolveAssetUrl.js";
import { PurchaseDialog } from "./PurchaseDialog.jsx";
import cls from "../community.module.scss";

const tabs = [["all", "Все"], ["merch", "Мерч"], ["boosts", "Бустеры"], ["frames", "Рамки профиля"], ["orders", "Мои заказы"]];
const itemTypes = { merch: ["PHYSICAL"], boosts: ["STREAK_FREEZE", "DEADLINE_EXTEND"], frames: ["AVATAR_FRAME"] };
const orderStatuses = { PENDING: "Ожидает выдачи", COMPLETED: "Выдано", CANCELLED: "Отменено" };

function ProductCard({ product, balance, user, onBuy }) {
  const [failed, setFailed] = useState(false);
  const src = resolveAssetUrl(product.imageUrl);
  const frame = product.itemType === "AVATAR_FRAME" && product.metadata?.frameSlug;
  const bought = frame && user?.unlockedAvatarFrames?.includes(frame);
  const shortage = Math.max(0, product.priceCoins - balance);
  let label = "Купить";
  if (shortage) label = "Не хватает баллов";
  if (product.stock <= 0) label = "Нет в наличии";
  if (bought) label = "Куплено";
  if (!user) label = "Загружаем профиль…";
  let placeholder = "🎁";
  if (product.itemType === "STREAK_FREEZE") placeholder = "🛡";
  if (product.itemType === "DEADLINE_EXTEND") placeholder = "⏳";
  let preview = <span aria-hidden="true">{placeholder}</span>;
  if (frame) preview = <Avatar user={user} size={80} frame={frame} />;
  if (src && !failed) preview = <img src={src} alt="" width="320" height="180" loading="lazy" onError={() => setFailed(true)} />;
  return <article className={cls.card}>
    <div className={cls.preview}>{preview}</div>
    <h2>{product.title}</h2>
    <p>{product.description}</p>
    <span className={cls.price}>{product.priceCoins} монет</span>
    <p>Остаток: {product.stock ?? "уточняется"}</p>
    {shortage > 0 && !bought && product.stock > 0 && <p>Не хватает {shortage} монет.</p>}
    <button type="button" className={cls.primary} disabled={Boolean(!user || bought || shortage || product.stock <= 0)}
      onClick={() => onBuy(product)}>{label}</button>
  </article>;
}

export function ShopPage() {
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "all";
  const profile = useMe();
  const me = profile.data;
  const catalog = useQuery({ queryKey: ["shopCatalog"], queryFn: getCatalog, retry: 1 });
  const orders = useQuery({ queryKey: ["shopOrders"], queryFn: getOrders, enabled: tab === "orders", retry: 1 });
  const [selected, setSelected] = useState(null);
  const balance = catalog.data?.availableCoins ?? me?.availableCoins ?? 0;
  const products = catalog.data?.products.filter((product) => tab === "all" || itemTypes[tab]?.includes(product.itemType)) || [];

  function open(product) {
    const key = `shop-order:${me.user.id}:${product.id}`;
    let operation;
    try { operation = JSON.parse(sessionStorage.getItem(key)); } catch { sessionStorage.removeItem(key); }
    if (!operation?.requestId || !Number.isInteger(operation.expectedPriceCoins)) {
      operation = { requestId: crypto.randomUUID(), expectedPriceCoins: product.priceCoins };
      sessionStorage.setItem(key, JSON.stringify(operation));
    }
    setSelected({ product, operation, key });
  }

  function purchased(result) {
    const { availableCoins, totalEarnedPoints, spentPoints } = result;
    const balances = { availableCoins, totalEarnedPoints, spentPoints };
    sessionStorage.removeItem(selected.key);
    queryClient.setQueryData(["shopCatalog"], (old) => old && ({
      ...old, ...balances,
      products: old.products.map((product) => product.id === selected.product.id
        ? { ...product, stock: Math.max(0, product.stock - 1) } : product),
    }));
    const current = queryClient.getQueryData(["me"]);
    if (current) cacheMe(queryClient, { ...current, ...balances });
    queryClient.invalidateQueries({ queryKey: ["shopOrders"] });
    queryClient.invalidateQueries({ queryKey: ["shopCatalog"] });
    queryClient.invalidateQueries({ queryKey: ["me"] }, { throwOnError: true }).then(() => {
      const latest = queryClient.getQueryData(["me"]);
      if (latest) cacheMe(queryClient, latest);
    }).catch(() => toast.warning("Покупка выполнена. Не удалось обновить инвентарь — обновите профиль."));
    toast.success(`Покупка «${selected.product.title}» выполнена`);
  }

  function uncertain() {
    const operation = { ...selected.operation, uncertain: true };
    sessionStorage.setItem(selected.key, JSON.stringify(operation));
    setSelected({ ...selected, operation });
  }

  function rejected() {
    sessionStorage.removeItem(selected.key);
    queryClient.invalidateQueries({ queryKey: ["shopCatalog"] });
    queryClient.invalidateQueries({ queryKey: ["me"] });
  }

  const content = tab === "orders" ? orders : catalog;
  return <div className={cls.page}>
    <div className={cls.heading}><h1>Merts Shop</h1></div>
    <section className={cls.balance} aria-label="Баланс магазина">
      <dl className={cls.metrics}>
        <div><dt>Доступно монет</dt><dd>{balance}</dd></div>
        <div><dt>Всего заработано</dt><dd>{catalog.data?.totalEarnedPoints ?? me?.totalEarnedPoints ?? "—"}</dd></div>
        <div><dt>Потрачено</dt><dd>{catalog.data?.spentPoints ?? me?.spentPoints ?? "—"}</dd></div>
      </dl>
      <p>Покупки не уменьшают баллы и место в рейтинге. Ваш опыт: {me?.stats?.totalScore ?? me?.user.totalScore ?? "—"}.</p>
    </section>
    <div className={cls.tabs} aria-label="Категории магазина">
      {tabs.map(([key, label]) => <button type="button" key={key} aria-pressed={tab === key}
        className={tab === key ? cls.active : ""} onClick={() => setParams({ tab: key })}>{label}</button>)}
    </div>
    {profile.isError && <div role="alert"><p>Не удалось загрузить инвентарь.</p><button onClick={() => profile.refetch()}>Повторить загрузку профиля</button></div>}
    {content.isPending && <p role="status">Загружаем магазин…</p>}
    {content.isError && <div className={cls.empty} role="alert"><p>Не удалось загрузить {tab === "orders" ? "заказы" : "товары"}.</p><button onClick={() => content.refetch()}>Повторить</button></div>}
    {tab === "orders" ? <div className={cls.orders}>
      {orders.data?.length === 0 && <p className={cls.empty}>Пока нет покупок.</p>}
      {[...(orders.data || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map((order) => <article key={order.id} className={cls.order}>
        <div><h2>{order.productTitle}</h2><p>{order.priceCoins} монет</p><time dateTime={order.createdAt}>{new Date(order.createdAt).toLocaleString("ru-RU")}</time></div>
        <span className={`${cls.status} ${cls[order.status.toLowerCase()] || ""}`}>{orderStatuses[order.status]}</span>
      </article>)}
    </div> : <>
      {!catalog.isPending && !catalog.isError && products.length === 0 && <p className={cls.empty}>В этой категории пока нет товаров.</p>}
      <div className={cls.grid}>{products.map((product) => <ProductCard key={product.id} product={product} balance={balance} user={me?.user} onBuy={open} />)}</div>
    </>}
    {selected && <PurchaseDialog product={selected.product} operation={selected.operation} balance={balance}
      onClose={() => setSelected(null)} onPurchased={purchased} onRejected={rejected} onUncertain={uncertain} />}
  </div>;
}
