import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { X } from "lucide-react";
import { OddsButton, Pills } from "@/components/app/ui";
import { useState } from "react";
import { todayISO } from "@/lib/dates";
import { bookName, LEAGUES, sampleProps, type LeagueId } from "@/lib/sports";

const isLeague = (v: unknown): v is LeagueId => LEAGUES.some((l) => l.id === v);

export const Route = createFileRoute("/props/$id")({
  validateSearch: (s: Record<string, unknown>): { league?: LeagueId } => (isLeague(s["league"]) ? { league: s["league"] } : {}),
  loaderDeps: ({ search }) => ({ league: search.league ?? "nba" }),
  loader: ({ params, deps }) => {
    const prop = sampleProps(deps.league, todayISO()).find((p) => p.id === params.id);
    if (!prop) throw notFound();
    return { prop };
  },
  head: ({ loaderData }) => ({ meta: [{ title: loaderData ? `${loaderData.prop.player} ${loaderData.prop.market} — Edgeline` : "Player prop — Edgeline" }, { name: "description", content: "Game log, hit rates and best price for this player prop." }, { property: "og:title", content: "Player prop — Edgeline" }, { property: "og:description", content: "Game log, hit rates and best price for this player prop." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  notFoundComponent: () => <div className="p-10 text-center font-bold">This prop isn't available. <Link to="/props" className="text-primary">Back to props</Link></div>,
  errorComponent: () => <div className="p-10 text-center font-bold">Couldn't load this prop.</div>,
  component: PropPage,
});

function PropPage() {
  const { prop: p } = Route.useLoaderData();
  const [n, setN] = useState<"5" | "10">("10");
  const games = p.history.slice(-Number(n));
  const max = Math.max(p.line * 1.6, ...games.map((g) => g.value), 1);
  const hit = (v: number) => (p.side === "Over" ? v > p.line : v < p.line);
  const avg = games.reduce((a, g) => a + g.value, 0) / games.length;
  return (
    <div>
      <div className="bg-hero"><div className="mx-auto max-w-4xl px-4 py-6 text-center">
        <Link to="/props" search={{ league: p.league }} aria-label="Close" className="grid size-9 place-items-center rounded-full bg-card/80"><X className="size-4" /></Link>
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-card font-display text-xl font-black">{p.player.split(" ").map((x) => x[0]).join("")}</span>
        <h1 className="mt-3 font-display text-2xl font-extrabold md:text-3xl">{p.player} <span className="text-base text-muted-foreground">{p.position}</span></h1>
        <p className="text-sm text-muted-foreground">{p.team} vs {p.opp} · {p.market}</p>
      </div></div>
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-ink p-4 text-ink-foreground">
          <div><p className="font-display text-xl font-extrabold">{p.market} {p.side} {p.line}</p><p className="text-sm opacity-70">Best price at {bookName(p.book)}</p></div>
          <OddsButton id={`prop-${p.id}`} label={`${p.player} ${p.side} ${p.line} ${p.market}`} detail={`${p.team} vs ${p.opp}`} price={p.price} book={p.book} className="text-foreground" />
        </div>
        <div className="grid grid-cols-5 gap-2 text-center">
          {([["H2H", p.h2h], ["L5", p.l5], ["L10", p.l10], ["L20", p.l20], ["Season", p.season]] as const).map(([k, v]) => (
            <div key={k} className="rounded-xl border bg-card p-2"><p className="text-xs font-bold text-muted-foreground">{k}</p><p className={`font-display text-lg font-extrabold ${v >= 60 ? "text-success" : ""}`}>{v}%</p></div>
          ))}
        </div>
        <section className="rounded-2xl border bg-card p-4 shadow-card">
          <div className="mb-4 flex items-center justify-between"><div><h2 className="font-display text-lg font-bold">Game log</h2><p className="text-xs text-muted-foreground">Avg {avg.toFixed(1)}</p></div><Pills items={[{ id: "5", label: "L5" }, { id: "10", label: "L10" }]} value={n} onChange={setN} /></div>
          <div className="relative flex h-56 items-end gap-2 border-b">
            <div className="absolute inset-x-0 border-t-2 border-dashed border-foreground/40" style={{ bottom: `${(p.line / max) * 100}%` }}><span className="absolute -top-5 left-0 text-xs font-bold">{p.line}</span></div>
            {games.map((g, i) => (
              <div key={i} className="flex h-full flex-1 flex-col justify-end text-center">
                <span className="text-xs font-bold">{g.value}</span>
                <div className={`rounded-t-md ${hit(g.value) ? "bg-success" : "bg-destructive/70"}`} style={{ height: `${(g.value / max) * 100}%` }} />
              </div>
            ))}
          </div>
          <div className="mt-1 flex gap-2">{games.map((g, i) => <div key={i} className="flex-1 text-center text-[10px] text-muted-foreground">{g.date}<br />{g.opp}</div>)}</div>
        </section>
        <p className="text-xs text-muted-foreground">Player stats are sample data until a stats provider is connected.</p>
      </div>
    </div>
  );
}
