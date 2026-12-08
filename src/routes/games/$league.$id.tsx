import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useState } from "react";
import { DataNotice, OddsButton, Pills, TeamBadge } from "@/components/app/ui";
import { fmtDay, fmtTime } from "@/lib/dates";
import { getGame } from "@/lib/odds.functions";
import { bookName, LEAGUES, seeded, type LeagueId } from "@/lib/sports";

const q = (league: LeagueId, id: string) => {
  const day = id.split("-").slice(1, 4).join("-");
  return queryOptions({ queryKey: ["game", league, id], queryFn: () => getGame({ data: { league, id, day: /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : new Date().toISOString().slice(0, 10) } }), refetchInterval: 60_000 });
};

export const Route = createFileRoute("/games/$league/$id")({
  loader: async ({ context, params }) => {
    const league = LEAGUES.find((l) => l.id === params.league)?.id;
    if (!league) throw notFound();
    const res = await context.queryClient.ensureQueryData(q(league, params.id));
    if (!res.game) throw notFound();
    return { league };
  },
  head: () => ({ meta: [{ title: "Matchup — Edgeline" }, { name: "description", content: "Odds from every sportsbook, recent form and insights." }, { property: "og:title", content: "Matchup — Edgeline" }, { property: "og:description", content: "Odds from every sportsbook, recent form and insights." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  notFoundComponent: () => <div className="p-10 text-center font-bold">This game isn't available anymore. <Link to="/" className="text-primary">Back to games</Link></div>,
  errorComponent: () => <div className="p-10 text-center font-bold">Couldn't load this game.</div>,
  component: GamePage,
});

function GamePage() {
  const params = Route.useParams();
  const { league } = Route.useLoaderData();
  const { data } = useSuspenseQuery(q(league, params.id));
  const g = data.game;
  const [range, setRange] = useState<"5" | "10" | "20">("10");
  if (!g) return null;
  const r = seeded(g.id + "form");
  const form = Array.from({ length: Number(range) }, (_, i) => ({ date: `${12 - Math.floor(i / 4)}/${28 - (i % 4) * 7}`, opp: ["UNI", "BMU", "SVW", "BMG", "SGE", "PAD", "VFB", "TSG", "KOE", "RBL"][i % 10] ?? "", home: r() > 0.5, a: Math.floor(r() * 5), b: Math.floor(r() * 4) }));
  const wins = form.filter((f) => f.a > f.b).length;
  const match = `${g.away.abbr} @ ${g.home.abbr}`;
  return (
    <div>
      <div className="bg-hero">
        <div className="mx-auto max-w-4xl px-4 py-6 text-center">
          <div className="flex justify-between"><Link to="/" search={{ league }} aria-label="Close" className="grid size-9 place-items-center rounded-full bg-card/80"><X className="size-4" /></Link><DataNotice live={data.live} /></div>
          <div className="mt-2 flex justify-center gap-2"><TeamBadge abbr={g.away.abbr} /><TeamBadge abbr={g.home.abbr} /></div>
          <h1 className="mt-3 font-display text-2xl font-extrabold md:text-3xl">{g.away.name} vs {g.home.name}</h1>
          <p className="text-sm text-muted-foreground">{fmtDay(g.commence)} · {fmtTime(g.commence)}</p>
        </div>
      </div>
      <div className="mx-auto grid max-w-4xl gap-6 px-4 py-6 md:grid-cols-[1fr_320px]">
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">Odds by sportsbook</h2>
          <div className="overflow-x-auto rounded-2xl border bg-card shadow-card">
            <table className="w-full text-sm">
              <thead className="bg-muted text-xs text-muted-foreground"><tr><th className="p-2 text-left">Book</th><th className="p-2">{g.away.abbr} ML</th><th className="p-2">{g.home.abbr} ML</th>{g.lines.some((l) => l.ml?.draw !== undefined) && <th className="p-2">Draw</th>}<th className="p-2">Over</th><th className="p-2">Under</th></tr></thead>
              <tbody>
                {g.lines.map((l) => (
                  <tr key={l.book} className="border-t">
                    <td className="p-2 font-bold">{bookName(l.book)}</td>
                    <td className="p-2 text-center">{l.ml && <OddsButton id={`${g.id}-${l.book}-mla`} label={`${g.away.abbr} ML`} detail={match} price={l.ml.away} book={l.book} />}</td>
                    <td className="p-2 text-center">{l.ml && <OddsButton id={`${g.id}-${l.book}-mlh`} label={`${g.home.abbr} ML`} detail={match} price={l.ml.home} book={l.book} />}</td>
                    {l.ml?.draw !== undefined && <td className="p-2 text-center"><OddsButton id={`${g.id}-${l.book}-d`} label="Draw" detail={match} price={l.ml.draw} book={l.book} /></td>}
                    <td className="p-2 text-center">{l.total && <OddsButton id={`${g.id}-${l.book}-o`} label={`Over ${l.total.over.point}`} detail={match} price={l.total.over.price} book={l.book} />}</td>
                    <td className="p-2 text-center">{l.total && <OddsButton id={`${g.id}-${l.book}-u`} label={`Under ${l.total.under.point}`} detail={match} price={l.total.under.price} book={l.book} />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <h2 className="mt-6 mb-2 font-display text-lg font-bold">Insights</h2>
          <div className="space-y-2">
            <p className="rounded-xl border bg-card p-3 font-bold">{g.home.name} are {wins}-{form.length - wins} in their last {form.length} games.</p>
            <p className="rounded-xl border bg-card p-3 font-bold">The over hit in {g.stats.overL10 / 10} of the last 10 meetings.</p>
          </div>
        </section>
        <aside>
          <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-lg font-bold">{g.home.abbr} form</h2><Pills items={[{ id: "5", label: "L5" }, { id: "10", label: "L10" }, { id: "20", label: "L20" }]} value={range} onChange={setRange} /></div>
          <ul className="divide-y rounded-2xl border bg-card text-sm shadow-card">
            {form.map((f, i) => (
              <li key={i} className="grid grid-cols-[48px_1fr_24px_40px] items-center gap-2 px-3 py-2">
                <span className="text-muted-foreground">{f.date}</span><span className="font-bold">{f.home ? "vs" : "@"} {f.opp}</span>
                <span className={f.a > f.b ? "font-bold text-success" : f.a === f.b ? "font-bold text-warning" : "font-bold text-destructive"}>{f.a > f.b ? "W" : f.a === f.b ? "D" : "L"}</span>
                <span className="text-right font-bold tabular-nums">{f.a}:{f.b}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">Recent form is sample data until a stats provider is connected.</p>
        </aside>
      </div>
    </div>
  );
}
