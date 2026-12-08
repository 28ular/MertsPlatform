import { lazy, useId, useState } from "react";
import { motion } from "framer-motion";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { FaCoins, FaShoppingBag } from "react-icons/fa";
import { toast } from "react-toastify";
import { getCatalog, getOrders } from "../../../api/community.js";
import { AnimatedNumber, StaggerItem, TAB_SPRING, TAP_SCALE } from "../../components/MotionPrimitives.jsx";
import { Tilt3DCard } from "../../components/Tilt3DCard.jsx";
import { Coin3DFallback, ThreeStage } from "../../components/three/ThreeBoundary.jsx";
import { useMe } from "../../hooks/useMe.js";
import achievements from "../AchievementsPage/styles/achievements.module.scss";
import cls from "../community.module.scss";
import { ProductIcon } from "./ProductIcon.jsx";
import { PurchaseDialog } from "./PurchaseDialog.jsx";

const Coin3DShowcase = lazy(() => import("../../components/three/Coin3DShowcase.jsx"));

const tabs = [
  ["all", "Все"],
  ["merch", "Мерч", ["PHYSICAL"]],
  ["boosters", "Бустеры", ["STREAK_FREEZE", "DEADLINE_EXTEND"]],
  ["frames", "Рамки профиля", ["AVATAR_FRAME"]],
  ["orders", "Мои заказы"],
];

const orderStatuses = {
  PENDING: "Ожидает выдачи",
  COMPLETED: "Выдан",
  CANCELLED: "Отменён",
};

const orderDate = new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" });

function ProductCard({ product, onOpen, index }) {
  const titleId = useId();
  const outOfStock = product.stock === 0;

  return (
    <StaggerItem index={index} whileTap={TAP_SCALE}>
      <Tilt3DCard as="article" className={`${achievements.achievement_card} ${cls.card}`}>
        <div className={achievements.achievement_top}>
          <ProductIcon product={product} size={32} className={achievements.achievement_icon} />
          <div className={achievements.achievement_meta}>
            <span className={achievements.achievement_points}>
              <FaCoins aria-hidden="true" /> {product.priceCoins}
            </span>
            {outOfStock && (
              <span className={`${achievements.achievement_status} ${achievements.status_locked}`}>
                Нет в наличии
              </span>
            )}
          </div>
        </div>
        <div className={achievements.achievement_body}>
          <h3 id={titleId}>{product.title}</h3>
          {product.description && <p>{product.description}</p>}
        </div>
        <button className={cls.openCard} type="button" aria-labelledby={titleId} aria-haspopup="dialog" onClick={onOpen} />
      </Tilt3DCard>
    </StaggerItem>
  );
}

function OrderCard({ order, index }) {
  return (
    <StaggerItem index={index}>
      <article className={`${achievements.achievement_card} ${cls.card} ${cls.staticCard}`}>
        <div className={achievements.achievement_top}>
          <span className={cls.orderStatus}>{orderStatuses[order.status] ?? order.status}</span>
          <div className={achievements.achievement_meta}>
            <span className={achievements.achievement_points}>
              <FaCoins aria-hidden="true" /> {order.priceCoins}
            </span>
          </div>
        </div>
        <div className={achievements.achievement_body}>
          <h3>{order.productTitle}</h3>
          <p><time dateTime={order.createdAt}>{orderDate.format(new Date(order.createdAt))}</time></p>
          {order.comment && <p>{order.comment}</p>}
        </div>
      </article>
    </StaggerItem>
  );
}

export function ShopPage() {
  const [params, setParams] = useSearchParams();
  const [selected, setSelected] = useState(null);
  const [coinHovered, setCoinHovered] = useState(false);
  const [coinSpinImpulse, setCoinSpinImpulse] = useState(0);
  const queryClient = useQueryClient();
  const profile = useMe();
  const user = profile.data?.user;
  const [tab, , types] = tabs.find(([key]) => key === params.get("tab")) ?? tabs[0];
  const showOrders = tab === "orders";
  const catalog = useQuery({ queryKey: ["shopCatalog"], queryFn: getCatalog, retry: 1 });
  const orders = useQuery({ queryKey: ["shopOrders"], queryFn: getOrders, enabled: showOrders, retry: 1 });
  const balance = catalog.data?.availableCoins ?? profile.data?.availableCoins;
  const products = catalog.data?.products.filter((product) => !types || types.includes(product.itemType));
  const query = showOrders ? orders : catalog;

  function refreshPurchaseData() {
    void queryClient.invalidateQueries({ queryKey: ["shopCatalog"] });
    void queryClient.invalidateQueries({ queryKey: ["shopOrders"] });
    void queryClient.invalidateQueries({ queryKey: ["me"] });
  }

  async function purchased({ availableCoins, totalEarnedPoints, spentPoints, order }) {
    if (queryClient.getQueryData(["me"])?.user.id !== user.id) return;
    await Promise.all([
      queryClient.cancelQueries({ queryKey: ["shopCatalog"] }),
      queryClient.cancelQueries({ queryKey: ["me"] }),
    ]);
    if (queryClient.getQueryData(["me"])?.user.id !== user.id) return;
    const balances = { availableCoins, totalEarnedPoints, spentPoints };
    queryClient.setQueryData(["me"], (me) => me && { ...me, ...balances });
    queryClient.setQueryData(["shopCatalog"], (data) => data && { ...data, ...balances });
    toast.success(`Заказ «${order.productTitle}» оформлен`);
    refreshPurchaseData();
  }

  return (
    <section className={`${achievements.achievements_wrapper} ${cls.page}`} aria-labelledby="shop-title">
      <header className={achievements.achievements_header}>
        <h2 id="shop-title"><FaShoppingBag aria-hidden="true" /> Магазин</h2>
        {balance != null && (
          <div className={cls.balanceShowcase} aria-live="polite" data-testid="shop-balance-showcase">
            <motion.button
              type="button"
              className={cls.coinButton}
              whileTap={TAP_SCALE}
              aria-label="Merts Coin — нажмите для ускорения вращения"
              onMouseEnter={() => setCoinHovered(true)}
              onMouseLeave={() => setCoinHovered(false)}
              onClick={() => setCoinSpinImpulse((count) => count + 1)}
            >
              <ThreeStage fallback={<Coin3DFallback />}>
                {(onLost) => (
                  <Coin3DShowcase
                    hovered={coinHovered}
                    spinImpulse={coinSpinImpulse}
                    onContextLost={onLost}
                  />
                )}
              </ThreeStage>
            </motion.button>
            <span className={cls.balanceText}>
              <small>Баланс</small>
              <b><AnimatedNumber value={balance} /></b>
            </span>
          </div>
        )}
      </header>

      <div className={`${achievements.filterbuttons} ${cls.tabs}`} role="group" aria-label="Категории магазина">
        {tabs.map(([key, label]) => {
          const active = tab === key;
          return (
            <motion.button
              type="button"
              key={key}
              whileTap={TAP_SCALE}
              aria-pressed={active}
              className={active ? `${achievements.active} ${cls.tabActive}` : undefined}
              onClick={() => setParams(key === "all" ? {} : { tab: key })}
            >
              {active && (
                <motion.span
                  layoutId="shop-tab-pill"
                  className={cls.tabPill}
                  transition={TAB_SPRING}
                  aria-hidden="true"
                />
              )}
              <span className={cls.tabLabel}>{label}</span>
            </motion.button>
          );
        })}
      </div>

      {profile.isError && !user && (
        <div className={achievements.achievements_empty} role="alert">
          <p>Не удалось загрузить профиль.</p>
          <button className={cls.retry} type="button" onClick={() => profile.refetch()}>Повторить загрузку</button>
        </div>
      )}
      {query.isPending && (
        <p className={achievements.achievements_empty} role="status">
          {showOrders ? "Загружаем заказы…" : "Загружаем товары…"}
        </p>
      )}
      {query.isError && (
        <div className={achievements.achievements_empty} role="alert">
          <p>Не удалось загрузить {showOrders ? "заказы" : "товары"}.</p>
          <button className={cls.retry} type="button" onClick={() => query.refetch()}>Повторить</button>
        </div>
      )}
      {query.isSuccess && (showOrders ? orders.data.length : products.length) === 0 && (
        <p className={achievements.achievements_empty}>
          {showOrders ? "У вас пока нет заказов" : "В этой категории пока нет товаров"}
        </p>
      )}
      <div className={`${achievements.achievements_grid} ${cls.grid}`}>
        {showOrders
          ? orders.data?.map((order, idx) => <OrderCard key={order.id} index={idx} order={order} />)
          : products?.map((product, idx) => (
              <ProductCard key={product.id} index={idx} product={product} onOpen={() => setSelected(product)} />
            ))}
      </div>

      {selected && (
        <PurchaseDialog
          key={`${user?.id}:${selected.id}`}
          product={selected}
          balance={balance}
          userId={user?.id}
          avatarUrl={user?.avatarUrl}
          owned={selected.itemType === "AVATAR_FRAME" && user?.unlockedAvatarFrames?.includes(selected.metadata?.frameSlug)}
          onClose={() => setSelected(null)}
          onPurchased={purchased}
          onRejected={refreshPurchaseData}
        />
      )}
    </section>
  );
}
