import { CalendarDays, Clock3, MapPin, Search, ShieldCheck, Ticket } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const benefits = [
  { icon: ShieldCheck, label: "Secure checkout", tone: "text-rail-green" },
  { icon: Clock3, label: "Instant confirmation", tone: "text-rail-blue" },
  { icon: Ticket, label: "No hidden fees", tone: "text-rail-blue" },
] as const;

const fieldClasses =
  "h-12 w-full rounded-lg border border-rail-border bg-white pl-10 pr-3 text-sm text-rail-ink transition-colors placeholder:text-rail-ink-muted/60 hover:border-rail-blue/50 focus:border-rail-blue focus:outline-none focus:ring-2 focus:ring-rail-blue/25 [color-scheme:light]";

const iconClasses =
  "pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-rail-blue/70";

const sideWindows = Array.from({ length: 5 }, (_, index) => {
  const x = 730 + index * 68;
  const y = 404 + (x - 680) * 0.12;

  return { x, y };
});

const sleepers = Array.from({ length: 14 }, (_, index) => {
  const x = 320 + index * 62;
  const y = 626 - (x - 300) * 0.0465;

  return { x, y };
});

export function Hero() {
  return (
    <section
      id="search"
      aria-labelledby="hero-heading"
      className="scroll-mt-24 bg-rail-cream pb-16 pt-8 sm:pb-20 sm:pt-10"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] border border-rail-border bg-rail-paper">
          <div className="absolute inset-0">
            <HeroScene />
          </div>

          <div className="relative mx-auto flex min-h-[700px] max-w-3xl flex-col items-center px-6 pt-14 text-center sm:min-h-[640px] sm:px-8 sm:pt-16">
            <p className="motion-safe:animate-hero-rise inline-flex items-center gap-2 rounded-full border border-rail-border bg-rail-paper/90 px-3 py-1 text-xs font-medium text-rail-ink-muted">
              <span aria-hidden="true" className="size-2 rounded-full bg-rail-red" />
              Railway Express Ticket
            </p>

            <h1
              id="hero-heading"
              className="motion-safe:animate-hero-rise mt-6 text-balance text-4xl font-bold tracking-tight text-rail-ink [animation-delay:120ms] sm:text-5xl lg:text-6xl lg:leading-[1.05]"
            >
              Your Journey, <span className="text-rail-blue">Just a Ticket Away.</span>
            </h1>

            <p className="motion-safe:animate-hero-rise mt-5 max-w-2xl text-base leading-7 text-rail-ink-muted [animation-delay:240ms] sm:text-lg">
              Search live train schedules, compare departures, and reserve your seat in minutes — no
              queues, no paperwork.
            </p>
          </div>
        </div>

        <JourneySearchForm className="motion-safe:animate-hero-rise mx-auto mt-6 w-full max-w-3xl [animation-delay:340ms] sm:mt-8" />

        <ul
          id="booking-benefits"
          aria-label="Booking benefits"
          className="motion-safe:animate-hero-rise mx-auto mt-6 flex max-w-3xl flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-rail-ink-muted [animation-delay:440ms]"
        >
          {benefits.map(({ icon: Icon, label, tone }) => (
            <li key={label} className="flex items-center gap-1.5">
              <Icon className={cn("size-4", tone)} aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function JourneySearchForm({ className }: { className?: string }) {
  return (
    <form
      action="/search"
      method="get"
      aria-label="Find a train"
      aria-describedby="booking-benefits"
      className={cn("rounded-2xl border border-rail-border bg-rail-paper p-4 sm:p-5", className)}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-rail-ink">Book your journey</p>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rail-green">
          <span
            aria-hidden="true"
            className="motion-safe:animate-soft-pulse size-1.5 rounded-full bg-rail-green"
          />
          Live schedules
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
        <div className="space-y-2">
          <label htmlFor="from" className="block text-xs font-medium text-rail-ink-muted">
            From station
          </label>
          <div className="relative">
            <MapPin className={iconClasses} aria-hidden="true" />
            <input
              id="from"
              name="from"
              type="text"
              required
              autoComplete="off"
              placeholder="e.g. Dhaka"
              className={fieldClasses}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="to" className="block text-xs font-medium text-rail-ink-muted">
            To station
          </label>
          <div className="relative">
            <MapPin className={iconClasses} aria-hidden="true" />
            <input
              id="to"
              name="to"
              type="text"
              required
              autoComplete="off"
              placeholder="e.g. Chattogram"
              className={fieldClasses}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="date" className="block text-xs font-medium text-rail-ink-muted">
            Journey date
          </label>
          <div className="relative">
            <CalendarDays className={iconClasses} aria-hidden="true" />
            <input id="date" name="date" type="date" required className={fieldClasses} />
          </div>
        </div>

        <Button
          type="submit"
          className="h-12 w-full rounded-lg bg-rail-blue px-6 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-rail-blue-dark focus-visible:ring-rail-blue focus-visible:ring-offset-2 focus-visible:ring-offset-rail-paper active:translate-y-0"
        >
          <Search className="size-4" aria-hidden="true" />
          Search Trains
        </Button>
      </div>
    </form>
  );
}

function HeroScene() {
  return (
    <svg
      viewBox="0 0 1200 640"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="1200" height="640" className="fill-rail-cream" />

      <g className="motion-safe:animate-cloud-drift">
        <path
          d="M120 155c0-14 11-24 25-24 5-13 21-19 34-11 9-11 27-9 33 5 13 1 24 11 24 24z"
          className="fill-white/70"
        />
        <path
          d="M890 125c0-12 9-21 22-21 4-11 18-16 29-9 8-9 23-8 28 4 11 1 20 10 20 21z"
          className="fill-white/60"
        />
        <path
          d="M1012 190c0-9 7-16 16-16 3-9 14-13 23-7 6-7 18-6 22 4 9 1 15 7 15 16z"
          className="fill-white/45"
        />
        <ellipse cx="320" cy="232" rx="128" ry="22" className="fill-white/25" />
        <ellipse cx="820" cy="252" rx="140" ry="20" className="fill-white/20" />
      </g>

      <g fill="none" className="stroke-rail-ink/25" strokeWidth="3" strokeLinecap="round">
        <path d="M770 172q9-9 18 0 9-9 18 0" />
        <path d="M830 192q7-7 14 0 7-7 14 0" />
        <path d="M726 212q6-6 12 0 6-6 12 0" />
      </g>

      <path
        d="M0 430c120-70 224-70 330-16 96 49 182 12 268-20 102-38 196 6 286-16 100-24 190-52 316-6v268H0z"
        className="fill-rail-mist"
      />
      <path
        d="M0 488c128-76 238-42 352-10 118 34 214-34 330-26 114 8 214-50 330-12 66 22 128 38 188 46v154H0z"
        className="fill-rail-hill"
      />
      <path
        d="M0 540c126-66 248-36 372 4 122 40 244-34 366-14 118 19 252-40 462 14v96H0z"
        className="fill-rail-green"
      />

      <path d="M0 566c170-18 336 6 512 24 196 20 372-10 688-24v74H0z" className="fill-rail-sand" />
      <path
        d="M0 604c196-16 392 8 592 20 206 12 402-12 608-22v38H0z"
        className="fill-rail-sand-dark"
        opacity="0.4"
      />

      <path d="M300 640L1160 596V632L300 676z" className="fill-rail-sand-dark" opacity="0.55" />

      <g className="stroke-rail-ink/45" strokeWidth="4" strokeLinecap="round">
        {sleepers.map(({ x, y }) => (
          <path key={x} d={`M${x} ${y - 7}v22`} />
        ))}
      </g>
      <path d="M300 626L1160 586" className="stroke-rail-ink" strokeWidth="4" />
      <path d="M300 640L1160 600" className="stroke-rail-ink" strokeWidth="4" />

      <g className="fill-rail-green-dark">
        <path d="M118 570c-18-54-8-104 28-146-8 58-2 108 10 146z" />
        <ellipse cx="102" cy="474" rx="30" ry="56" transform="rotate(-24 102 474)" />
        <ellipse cx="150" cy="452" rx="26" ry="50" transform="rotate(28 150 452)" />
        <path d="M196 570c-14-64-2-118 34-164-6 64 0 120 14 164z" />
        <ellipse cx="184" cy="456" rx="32" ry="62" transform="rotate(-18 184 456)" />
        <ellipse cx="238" cy="436" rx="28" ry="56" transform="rotate(32 238 436)" />
        <ellipse cx="212" cy="506" rx="24" ry="44" transform="rotate(-48 212 506)" />
      </g>
      <g className="stroke-rail-paper/70" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M102 560V456M102 506l-22-22M102 486l20-20" />
        <path d="M196 560V448M196 500l-22-22M196 486l22-22" />
      </g>

      <g className="fill-rail-green-dark">
        <path d="M1080 640c-16-66-4-126 38-178-4 70 4 130 24 178z" />
        <path d="M1030 640c-22-52-24-102 0-156 6 60 18 112 40 156z" />
        <ellipse cx="1122" cy="494" rx="13" ry="42" transform="rotate(18 1122 494)" />
        <ellipse cx="1072" cy="464" rx="11" ry="36" transform="rotate(-24 1072 464)" />
        <ellipse cx="1148" cy="558" rx="11" ry="36" transform="rotate(34 1148 558)" />
      </g>
      <g className="fill-rail-green">
        <ellipse cx="1010" cy="590" rx="9" ry="27" transform="rotate(40 1010 590)" />
        <ellipse cx="1106" cy="612" rx="9" ry="25" transform="rotate(-32 1106 612)" />
      </g>

      <g className="fill-rail-green-dark">
        <path d="M760 640c-10-42 2-74 30-102-4 40 2 76 16 102z" />
        <ellipse cx="748" cy="570" rx="9" ry="28" transform="rotate(-30 748 570)" />
        <ellipse cx="786" cy="586" rx="9" ry="26" transform="rotate(36 786 586)" />
      </g>

      <g className="motion-safe:animate-train-arrive">
        <path d="M680 390L1110 430V570H680z" className="fill-rail-blue" />
        <path d="M680 378L1110 418L1110 436L680 396z" className="fill-rail-blue-dark" />
        <path d="M680 450L1110 486V508L680 472z" className="fill-rail-gold" />
        <path d="M680 444L1110 480V487L680 451z" className="fill-rail-paper/50" />
        <path d="M680 522L1110 540V570H680z" className="fill-rail-blue-dark" />

        {sideWindows.map(({ x, y }) => (
          <polygon
            key={x}
            points={`${x},${y} ${x + 44},${y + 5} ${x + 44},${y + 29} ${x},${y + 24}`}
            className="fill-rail-ink/75"
          />
        ))}

        <rect x="768" y="564" width="64" height="16" rx="5" className="fill-rail-ink/80" />
        <rect x="953" y="564" width="64" height="16" rx="5" className="fill-rail-ink/80" />
        <circle cx="800" cy="600" r="24" className="fill-rail-ink" />
        <circle cx="800" cy="600" r="11" className="fill-rail-blue-dark" />
        <circle cx="800" cy="600" r="4" className="fill-rail-gold" />
        <circle cx="985" cy="600" r="24" className="fill-rail-ink" />
        <circle cx="985" cy="600" r="11" className="fill-rail-blue-dark" />
        <circle cx="985" cy="600" r="4" className="fill-rail-gold" />
        <circle cx="1098" cy="500" r="6" className="fill-rail-red" />
      </g>

      <g className="motion-safe:animate-train-arrive">
        <circle cx="456" cy="606" r="25" className="fill-rail-ink" />
        <circle cx="456" cy="606" r="12" className="fill-rail-blue-dark" />
        <circle cx="456" cy="606" r="4" className="fill-rail-gold" />
        <circle cx="664" cy="606" r="25" className="fill-rail-ink" />
        <circle cx="664" cy="606" r="12" className="fill-rail-blue-dark" />
        <circle cx="664" cy="606" r="4" className="fill-rail-gold" />

        <path
          d="M430 395Q430 368 460 368H660Q690 368 690 395V555Q690 580 665 580H455Q430 580 430 555z"
          className="fill-rail-blue"
        />
        <path
          d="M430 395Q430 358 460 358H660Q690 358 690 395V407H430z"
          className="fill-rail-blue-dark"
        />
        <circle cx="526" cy="386" r="11" className="fill-rail-paper" />
        <circle cx="526" cy="386" r="6" className="fill-rail-blue-dark/60" />
        <circle cx="556" cy="386" r="11" className="fill-rail-paper" />
        <circle cx="556" cy="386" r="6" className="fill-rail-blue-dark/60" />
        <path
          d="M442 402Q560 374 678 402"
          className="stroke-rail-paper/60"
          strokeWidth="3"
          fill="none"
        />

        <path d="M445 424L560 498L675 424V458L560 532L445 458z" className="fill-rail-gold" />

        <circle cx="560" cy="480" r="38" className="fill-rail-red" />
        <circle cx="560" cy="480" r="30" className="fill-none stroke-rail-paper" strokeWidth="3" />
        <rect x="548" y="462" width="24" height="18" rx="4" className="fill-rail-paper" />
        <path
          d="M554 480v12M566 480v12M550 466h20"
          className="stroke-rail-red"
          strokeWidth="3"
          strokeLinecap="round"
        />

        <path
          d="M430 535H690V555Q690 580 665 580H455Q430 580 430 555z"
          className="fill-rail-blue-dark"
        />
        <circle cx="470" cy="553" r="13" className="fill-rail-gold" />
        <circle cx="470" cy="553" r="6" className="fill-rail-ink/40" />
        <circle cx="650" cy="553" r="13" className="fill-rail-gold" />
        <circle cx="650" cy="553" r="6" className="fill-rail-ink/40" />

        <path d="M470 580H650L620 620H500z" className="fill-rail-red" />
        <path d="M560 580V620" className="stroke-rail-red-dark" strokeWidth="4" />
      </g>
    </svg>
  );
}
