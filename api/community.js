import { api } from "../src/App/api.js";

export async function getLeaderboard(month, page = 1) {
  return (await api.get("/leaderboard", { params: { month, page } })).data;
}
export async function getGroupLeaderboard(month) {
  return (await api.get("/leaderboard/groups", { params: { month } })).data;
}
export async function getCatalog() {
  const products = [];
  let page = 1;
  let data;
  do {
    data = (await api.get("/shop/products", { params: { page, ordering: "order" } })).data;
    products.push(...data.products);
    page += 1;
  } while (page <= data.totalPages);
  return { ...data, products };
}
export async function getOrders() {
  return (await api.get("/shop/orders/my", { params: { ordering: "-createdAt" } })).data;
}
export async function purchaseProduct(payload) {
  return (await api.post("/shop/orders", payload)).data;
}
export async function setAvatarFrame(activeAvatarFrame) {
  return (await api.patch("/users/me", { activeAvatarFrame })).data.user;
}
