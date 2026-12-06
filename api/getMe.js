import { api } from "../src/App/api.js";

export async function getMe() {
  const { data } = await api.get("/users/me");
  return data;
}
