import { createFileRoute, Link } from "@tanstack/react-router";
import { SlidersHorizontal, Search, Info } from "lucide-react";
import { useMemo, useState } from "react";
import { Empty, LeagueTabs, OddsButton, PageHeader, Pills } from "@/components/app/ui";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { todayISO } from "@/lib/dates";
import { LEAGUES, sampleProps, type LeagueId, type PlayerProp } from "@/lib/sports";

const isLeague = (v: unknown): v is LeagueId => LEAGUES.some((l) => l.id === v);
type Range = "l5" | "l10" | "l20" | "h2h" | "season";

export const Route = createFileRoute("/props")({
  validateSearch: (s: Record<string, unknown>): { league?: LeagueId } => (isLeague(s["league"]) ? { league: s["league"] } : {}),
  head: () => ({ meta: [{ title: "Player props — Edgeline" }, { name: "description", content: "Player prop lines with hit rates, opponent rank and filters." }, { property: "og:title", content: "Player props — Edgeline" }, { property: "og:description", content: "Player prop lines with hit rates, opponent rank and filters." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: PropsPage,
});

function PropsPage() {
  const { league = "nba" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const all = useMemo(() => sampleProps(league, todayISO()), [league]);
  const [q, setQ] = useState("");
  const [range, setRange] = useState<Range>("l10");
  const [open, setOpen] = useState(false);
  const [minHit, setMinHit] = useState(0);
  const [side, setSide] = useState<"any" | "Over" | "Under">("any");
  const [plusOnly, setPlusOnly] = useState(false);
  const [markets, setMarkets] = useState<string[]>([]);
  const allMarkets = [...new Set(all.map((p) => p.market))];
  const list = all
    .filter((p) => `${p.player} ${p.market}`.toLowerCase().includes(q.toLowerCase()))
    .filter((p) => p[range] >= minHit && (side === "any" || p.side === side) && (!plusOnly || p.price > 0) && (markets.length === 0 || markets.includes(p.market)))
    .sort((a, b) => b[range] - a[range]);
  const active = (minHit > 0 ? 1 : 0) + (side !== "any" ? 1 : 0) + (plusOnly ? 1 : 0) + markets.length;
  return (
    <>
      <PageHeader title="Props"><LeagueTabs value={league} onChange={(l) => navigate({ to: ".", search: { league: l } })} /></PageHeader>
      <div className="mx-auto max-w-6xl px-4">
        <div className="sticky top-0 z-30 -mx-4 flex flex-wrap items-center gap-3 border-b bg-background/90 px-4 py-3 backdrop-blur md:top-14">
          <label className="flex min-w-48 flex-1 items-center gap-2 rounded-full border bg-card px-4 py-2"><Search className="size-4 text-muted-foreground" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search players…" className="w-full bg-transparent text-sm outline-hidden" /></label>
          <button onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground"><SlidersHorizontal className="size-4" />Filters{active > 0 && ` · ${active}`}</button>
          <Pills items={[{ id: "l5", label: "Last 5" }, { id: "l10", label: "Last 10" }, { id: "l20", label: "Last 20" }, { id: "h2h", label: "H2H" }, { id: "season", label: "Season" }]} value={range} onChange={setRange} />
        </div>
        {list.length === 0 ? <Empty title={`There are currently no active player props for ${LEAGUES.find((l) => l.id === league)?.label} matching your filters`} /> : (
          <div className="grid gap-3 py-4 md:grid-cols-2 lg:grid-cols-3">{list.map((p) => <PropCard key={p.id} p={p} range={range} />)}</div>
        )}
        <p className="pb-6 text-xs text-muted-foreground">Player props are sample data until a props provider is connected.</p>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="overflow-y-auto">
          <SheetHeader><SheetTitle>Current filters</SheetTitle></SheetHeader>
          <div className="space-y-6 px-4 pb-6">
            <div><p className="mb-2 text-sm font-bold">Markets</p><div className="flex flex-wrap gap-2">{allMarkets.map((m) => <button key={m} onClick={() => setMarkets((x) => (x.includes(m) ? x.filter((y) => y !== m) : [...x, m]))} className={`rounded-full border px-3 py-1 text-sm font-bold ${markets.includes(m) ? "border-primary bg-primary text-primary-foreground" : ""}`}>{m}</button>)}</div></div>
            <div><p className="mb-2 text-sm font-bold">Minimum hit rate: {minHit}%</p><input type="range" min={0} max={100} step={10} value={minHit} onChange={(e) => setMinHit(Number(e.target.value))} className="w-full accent-[var(--primary)]" /></div>
            <div><p className="mb-2 text-sm font-bold">Over/Under</p><Pills items={[{ id: "any", label: "Any" }, { id: "Over", label: "Over" }, { id: "Under", label: "Under" }]} value={side} onChange={setSide} /></div>
            <label className="flex items-center justify-between text-sm font-bold">Plus-money only<Switch checked={plusOnly} onCheckedChange={setPlusOnly} /></label>
            <div className="flex gap-2"><button onClick={() => { setMinHit(0); setSide("any"); setPlusOnly(false); setMarkets([]); }} className="flex-1 rounded-xl border py-2.5 text-sm font-bold">Reset</button><button onClick={() => setOpen(false)} className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-bold text-primary-foreground">Show {list.length} results</button></div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function PropCard({ p, range }: { p: PlayerProp; range: Range }) {
  return (
    <Link to="/props/$id" params={{ id: p.id }} search={{ league: p.league }} className="block rounded-2xl border bg-card p-3 shadow-card transition-colors hover:border-primary">
      {p.note && <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-muted-foreground"><Info className="size-3.5" />{p.note}</p>}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-hero font-display font-black">{p.player.split(" ").map((x) => x[0]).join("")}</span>
        <div className="min-w-0"><p className="truncate font-extrabold">{p.player} – {p.market}</p><p className="text-sm text-muted-foreground">{p.side} {p.line}</p></div>
        <OddsButton id={`prop-${p.id}`} label={`${p.player} ${p.side} ${p.line} ${p.market}`} detail={`${p.team} vs ${p.opp}`} price={p.price} book={p.book} />
      </div>
      <div className="mt-3 flex items-center gap-3 border-t pt-2 text-[11px] font-bold text-muted-foreground">
        <span>OPP RANK <span className={p.oppRank > 20 ? "text-success" : p.oppRank < 10 ? "text-destructive" : "text-foreground"}>{p.oppRank} {p.opp}</span></span>
        <span>IP {p.impliedPct}%</span>
        <span className="ml-auto">{range.toUpperCase()} <span className={p[range] >= 60 ? "text-success" : "text-foreground"}>{p[range]}%</span></span>
      </div>
    </Link>
  );
}
