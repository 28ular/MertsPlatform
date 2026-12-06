import { publicApi } from "../src/App/api.js";

export const registerUser = async (login, password, groupNumber) => {
  const { data } = await publicApi.post("/auth/register", {
    login,
    password,
    groupNumber,
  });
  return data;
};
