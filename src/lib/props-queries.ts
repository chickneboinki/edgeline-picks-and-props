import { queryOptions } from "@tanstack/react-query";
import { getPlayerLog, getProps } from "./stats.functions";
import type { LeagueId } from "./sports";

export const propsQuery = (league: LeagueId) => queryOptions({ queryKey: ["props", league], queryFn: () => getProps({ data: { league } }), refetchInterval: 5 * 60_000, staleTime: 60_000 });
export const logQuery = (league: LeagueId, player: string, marketKey: string) => queryOptions({ queryKey: ["playerlog", league, player, marketKey], queryFn: () => getPlayerLog({ data: { league, player, marketKey } }), staleTime: 30 * 60_000 });

