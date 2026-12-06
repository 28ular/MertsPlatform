import { api } from "../src/App/api.js";

export async function getCatalog({ signal }) {
  const products = [];
  let page = 1;
  let catalog;

  do {
    const response = await api.get("/shop/products", {
      params: { page, ordering: "order" },
      signal,
    });
    catalog = response.data;
    products.push(...catalog.products);
    page += 1;
  } while (page <= catalog.totalPages);

  return { ...catalog, products };
}

export async function getOrders({ signal }) {
  const { data } = await api.get("/shop/orders/my", {
    params: { ordering: "-createdAt" },
    signal,
  });
  return data;
}

export async function purchaseProduct(payload) {
  const { data } = await api.post("/shop/orders", payload);
  return data;
}

export async function getLeaderboard(page, signal) {
  const { data } = await api.get("/leaderboard", { params: { page }, signal });
  return data;
}

export async function getGroupLeaderboard({ signal }) {
  const { data } = await api.get("/leaderboard/groups", { signal });
  return data;
}
