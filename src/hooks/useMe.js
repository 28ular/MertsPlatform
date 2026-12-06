import { useQuery } from "@tanstack/react-query";
import { getMe } from "../../api/getMe.js";
import { useAuth } from "../store/authStore.js";

export const useMe = () => {
  const accessToken = useAuth((state) => state.accessToken);
  return useQuery({
    queryKey: ["me"],
    queryFn: getMe,
    enabled: Boolean(accessToken),
    staleTime: 1000 * 60 * 60,
    retry: 1,
  });
};

export function cacheMe(queryClient, data) {
  queryClient.setQueryData(["me"], data);
  useAuth.setState({ user: { ...data.user, availableCoins: data.availableCoins } });
}
