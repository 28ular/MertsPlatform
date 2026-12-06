import { publicApi } from "../src/App/api";

export const registerUser = async (login, password, groupNumber) => {
  try {
    const response = await publicApi.post("/auth/register", {
      login: login,
      password: password,
      groupNumber: groupNumber,
    }, {withCredentials: true});

    return response.data;
  } catch (e) {
    if (e.response) {
      const status = e.response.status;

      if (status === 400) {
        throw new Error('Заполните все поля!', { cause: e });
      }

      if (status === 409) {
        throw new Error('Пользователь с таким логином уже существует!', { cause: e });
      }
    }
    throw new Error('Не удалось зарегистрироваться.', { cause: e });
  }
};