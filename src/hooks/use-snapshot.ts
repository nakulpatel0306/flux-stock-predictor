import { useQuery } from "@tanstack/react-query";
import { loadSnapshotManifest } from "@/services/price-snapshot";

// The snapshot only changes on redeploy
export function useSnapshot() {
  return useQuery({ queryKey: ["snapshot"], queryFn: loadSnapshotManifest, staleTime: Infinity });
}
