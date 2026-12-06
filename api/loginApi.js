import { publicApi } from "../src/App/api.js";

export const loginUser = async (login, password) => {
  const { data } = await publicApi.post("/auth/login", { login, password });
  return data;
};
