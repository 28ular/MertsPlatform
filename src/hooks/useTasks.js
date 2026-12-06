import { useQuery } from "@tanstack/react-query";
import { getTaskById, getTasks } from "../../api/getTasks.js";

export const useTasks = () => {
  return useQuery({
    queryKey: ["tasks"],
    queryFn: getTasks,
    staleTime: 1000 * 60 * 25,
    retry: 1,
  });
};

export const useTask = (id) => {
  return useQuery({
    queryKey: ["task", id],
    queryFn: ({ signal }) => getTaskById(id, signal),
    retry: 1,
  });
};
