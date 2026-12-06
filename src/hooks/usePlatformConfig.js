import { useQuery } from "@tanstack/react-query";
import { publicApi } from "../App/api.js";

export function usePlatformConfig() {
  return useQuery({
    queryKey: ["platform-config"],
    queryFn: async () => (await publicApi.get("/system/config")).data,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}
