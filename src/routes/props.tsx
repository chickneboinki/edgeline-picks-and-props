import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { SlidersHorizontal, Search } from "lucide-react";
import { useState } from "react";
import { DataNotice, Empty, LeagueTabs, OddsButton, PageHeader, Pills } from "@/components/app/ui";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { fmtDay, fmtTime } from "@/lib/dates";
import { hitRate, type Side } from "@/lib/props-math";
import { getPlayerLog, getProps } from "@/lib/stats.functions";
import { LEAGUES, type LeagueId } from "@/lib/sports";
import type { LiveProp } from "@/lib/stats.server";

const isLeague = (v: unknown): v is LeagueId => LEAGUES.some((l) => l.id === v);
type Range = "5" | "10" | "20";

export const propsQuery = (league: LeagueId) => queryOptions({ queryKey: ["props", league], queryFn: () => getProps({ data: { league } }), refetchInterval: 5 * 60_000, staleTime: 60_000 });
export const logQuery = (league: LeagueId, player: string, marketKey: string) => queryOptions({ queryKey: ["playerlog", league, player, marketKey], queryFn: () => getPlayerLog({ data: { league, player, marketKey } }), staleTime: 30 * 60_000 });

export const Route = createFileRoute("/props")({
  validateSearch: (s: Record<string, unknown>): { league?: LeagueId } => (isLeague(s["league"]) ? { league: s["league"] } : {}),
  loaderDeps: ({ search }) => ({ league: search.league ?? "nba" }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(propsQuery(deps.league)),
  head: () => ({ meta: [{ title: "Player props — Edgeline" }, { name: "description", content: "Live player prop lines with real hit rates from recent games." }, { property: "og:title", content: "Player props — Edgeline" }, { property: "og:description", content: "Live player prop lines with real hit rates from recent games." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  errorComponent: () => <div className="p-10 text-center font-bold">Couldn't load props.</div>,
  notFoundComponent: () => <div className="p-10 text-center font-bold">Not found.</div>,
  component: PropsPage,
});

function PropsPage() {
  const { league = "nba" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(propsQuery(league));
  const [q, setQ] = useState("");
  const [range, setRange] = useState<Range>("10");
  const [open, setOpen] = useState(false);
  const [side, setSide] = useState<Side>("Over");
  const [plusOnly, setPlusOnly] = useState(false);
  const [markets, setMarkets] = useState<string[]>([]);
  const allMarkets = [...new Set(data.props.map((p) => p.market))];
  const list = data.props
    .filter((p) => `${p.player} ${p.market}`.toLowerCase().includes(q.toLowerCase()))
    .filter((p) => { const quote = side === "Over" ? p.over : p.under; return quote && (!plusOnly || quote.price > 0) && (markets.length === 0 || markets.includes(p.market)); });
  const active = (plusOnly ? 1 : 0) + markets.length;
  const leagueLabel = LEAGUES.find((l) => l.id === league)?.label;
  return (
    <>
      <PageHeader title="Props" right={<DataNotice live={data.live} error={data.error} />}><LeagueTabs value={league} onChange={(l) => navigate({ to: ".", search: { league: l } })} /></PageHeader>
      <div className="mx-auto max-w-6xl px-4">
        <div className="sticky top-0 z-30 -mx-4 flex flex-wrap items-center gap-3 border-b bg-background/90 px-4 py-3 backdrop-blur md:top-14">
          <label className="flex min-w-48 flex-1 items-center gap-2 rounded-full border bg-card px-4 py-2"><Search className="size-4 text-muted-foreground" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search players…" className="w-full bg-transparent text-sm outline-hidden" /></label>
          <button onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"><SlidersHorizontal className="size-4" />Filters{active > 0 && ` · ${active}`}</button>
          <Pills items={[{ id: "Over", label: "Over" }, { id: "Under", label: "Under" }]} value={side} onChange={setSide} />
          <Pills items={[{ id: "5", label: "Last 5" }, { id: "10", label: "Last 10" }, { id: "20", label: "Last 20" }]} value={range} onChange={setRange} />
        </div>
        {league !== "nba" ? <Empty title={`Live player props are available for NBA right now — ${leagueLabel} is coming soon`} />
          : list.length === 0 ? <Empty title={`There are currently no active player props for ${leagueLabel} matching your filters`} /> : (
          <div className="grid gap-3 py-4 md:grid-cols-2 lg:grid-cols-3">{list.map((p) => <PropCard key={p.id} p={p} side={side} range={range} />)}</div>
        )}
        <p className="pb-6 text-xs text-muted-foreground">Lines from The Odds API. Hit rates from each player's real recent games.</p>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="overflow-y-auto">
          <SheetHeader><SheetTitle>Current filters</SheetTitle></SheetHeader>
          <div className="space-y-6 px-4 pb-6">
            <div><p className="mb-2 text-sm font-bold">Markets</p><div className="flex flex-wrap gap-2">{allMarkets.map((m) => <button key={m} onClick={() => setMarkets((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]))} className={`rounded-full border px-3 py-1 text-sm font-bold ${markets.includes(m) ? "border-primary bg-primary text-primary-foreground" : ""}`}>{m}</button>)}</div></div>
            <label className="flex items-center justify-between text-sm font-bold">Plus-money only<Switch checked={plusOnly} onCheckedChange={setPlusOnly} /></label>
            <div className="flex gap-2"><button onClick={() => { setPlusOnly(false); setMarkets([]); }} className="flex-1 rounded-xl border py-2.5 text-sm font-bold">Reset</button><button onClick={() => setOpen(false)} className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground">Show {list.length} results</button></div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function PropCard({ p, side, range }: { p: LiveProp; side: Side; range: Range }) {
  const quote = side === "Over" ? p.over : p.under;
  const { data: log, isPending } = useQuery(logQuery(p.league, p.player, p.marketKey));
  const pct = log ? hitRate(log.games.map((g) => g.value), p.line, side, Number(range)) : null;
  const ip = quote ? Math.round((quote.price > 0 ? 100 / (quote.price + 100) : -quote.price / (-quote.price + 100)) * 100) : 0;
  if (!quote) return null;
  return (
    <Link to="/props/$id" params={{ id: p.id }} search={{ league: p.league, side }} className="block rounded-2xl border bg-card p-3 shadow-card transition-colors hover:border-primary">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-hero font-display font-black">{p.player.split(" ").map((x) => x[0]).join("").slice(0, 3)}</span>
        <div className="min-w-0"><p className="truncate font-extrabold">{p.player} – {p.market}</p><p className="text-sm text-muted-foreground">{side} {p.line} · {p.matchup}</p></div>
        <OddsButton id={`prop-${p.id}-${side}`} label={`${p.player} ${side} ${p.line} ${p.market}`} detail={p.matchup} price={quote.price} book={quote.book} />
      </div>
      <div className="mt-3 flex items-center gap-3 border-t pt-2 text-[11px] font-bold text-muted-foreground">
        <span>{fmtDay(p.commence)} {fmtTime(p.commence)}</span>
        <span>IP {ip}%</span>
        <span className="ml-auto">L{range} {isPending ? "…" : pct === null ? "—" : <span className={pct >= 60 ? "text-success" : "text-foreground"}>{pct}%</span>}</span>
      </div>
    </Link>
  );
}
