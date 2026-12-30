import { useQuery } from "@tanstack/react-query";
import { mixesApi } from "@/app/(frontend)/lib/api/mixes";

export const OWN_MIXES_KEY = ["own-mixes"];

export function useOwnMixes() {
  return useQuery({ queryKey: OWN_MIXES_KEY, queryFn: async () => (await mixesApi.mine()).data });
}
