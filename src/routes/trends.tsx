import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { HitBar, LeagueTabs, OddsButton, PageHeader } from "@/components/app/ui";
import { fmtDay, fmtTime, todayISO } from "@/lib/dates";
import { LEAGUES, sampleTrends, type LeagueId } from "@/lib/sports";

const isLeague = (v: unknown): v is LeagueId => LEAGUES.some((l) => l.id === v);

export const Route = createFileRoute("/trends")({
  validateSearch: (s: Record<string, unknown>): { league?: LeagueId } => (isLeague(s["league"]) ? { league: s["league"] } : {}),
  head: () => ({ meta: [{ title: "Betting trends — Edgeline" }, { name: "description", content: "Hot betting trends and insights for upcoming games." }, { property: "og:title", content: "Betting trends — Edgeline" }, { property: "og:description", content: "Hot betting trends and insights for upcoming games." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: TrendsPage,
});

function TrendsPage() {
  const { league = "soccer" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const trends = useMemo(() => sampleTrends(league, todayISO()).sort((a, b) => b.pct - a.pct), [league]);
  return (
    <>
      <PageHeader title="Trends"><LeagueTabs value={league} onChange={(l) => navigate({ to: ".", search: { league: l } })} /></PageHeader>
      <div className="mx-auto grid max-w-6xl gap-4 px-4 py-4 md:grid-cols-2 lg:grid-cols-3">
        {trends.map((t) => (
          <article key={t.id} className="flex flex-col rounded-2xl border bg-card p-4 shadow-card">
            <p className="text-sm font-bold">{t.team}</p>
            <p className="text-xs text-muted-foreground">{t.matchup} · {fmtDay(t.when)} {fmtTime(t.when)}</p>
            <p className="mt-3 flex-1 font-display text-lg leading-snug font-extrabold">{t.headline}</p>
            <div className="mt-4 flex items-center justify-between rounded-xl border p-2"><span className="text-sm font-bold">{t.bet}</span><OddsButton id={`trend-${t.id}`} label={t.bet} detail={t.matchup} price={t.price} book="fanduel" /></div>
            <div className="mt-3"><HitBar pct={t.pct} /><p className="mt-1 text-xs font-bold"><span className="text-success">{t.pct}%</span> <span className="text-muted-foreground">{t.sample}</span></p></div>
          </article>
        ))}
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-6 text-xs text-muted-foreground">Trends are sample data until a stats provider is connected.</p>
    </>
  );
}
