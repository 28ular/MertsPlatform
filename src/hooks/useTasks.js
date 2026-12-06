import { useQuery } from "@tanstack/react-query";
import { getTasks } from "../../api/getTasks";

export const useTasks = (month) => useQuery({
  queryKey: ["tasks", month],
  queryFn: () => getTasks(month),
  staleTime: 1000 * 60 * 25,
  retry: 1,
});
