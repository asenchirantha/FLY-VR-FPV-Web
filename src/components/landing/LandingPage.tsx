import { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUpRight, Compass, Headset, MapPin, Plane, Sparkles } from 'lucide-react';
import { SriLankaLocation } from '../../locations';
import { LocationId } from '../../types';
import { SriLankaMap } from './SriLankaMap';

interface LandingPageProps {
  locations: SriLankaLocation[];
  selectedLocationId: LocationId;
  vrSupported: boolean;
  onExplore: (locationId: LocationId) => void;
  onLaunch: (locationId: LocationId) => void;
}

export function LandingPage({ locations, selectedLocationId, vrSupported, onExplore, onLaunch }: LandingPageProps) {
  const [featuredIndex, setFeaturedIndex] = useState(() => {
    const sigiriyaIndex = locations.findIndex((location) => location.id === 'sigiriya');
    return sigiriyaIndex >= 0 ? sigiriyaIndex : 0;
  });
  const featuredLocation = locations[featuredIndex] ?? locations[0];

  useEffect(() => {
    if (locations.length < 2) return;

    const nextIndex = (featuredIndex + 1) % locations.length;
    const nextImage = new Image();
    nextImage.src = locations[nextIndex].image;
    const timeout = window.setTimeout(() => setFeaturedIndex(nextIndex), 5000);

    return () => window.clearTimeout(timeout);
  }, [featuredIndex, locations]);

  return (
    <main className="min-h-screen overflow-hidden bg-[#080e11] font-sans text-white selection:bg-emerald-300 selection:text-slate-950">
      <header className="absolute inset-x-0 top-0 z-30 border-b border-white/[0.08] bg-slate-950/25 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <a href="#" className="flex items-center gap-3" aria-label="FLY VR home">
            <span className="grid h-10 w-10 place-items-center rounded-xl border border-emerald-200/20 bg-emerald-200/10 text-emerald-200">
              <Plane className="h-5 w-5 -rotate-12" />
            </span>
            <span>
              <span className="block whitespace-nowrap text-lg font-black tracking-[0.16em]">FLY VR</span>
              <span className="block whitespace-nowrap text-[9px] font-semibold tracking-[0.23em] text-slate-400">SRI LANKA FLIGHT EXPERIENCES</span>
            </span>
          </a>

          <nav className="hidden items-center gap-5 text-sm text-slate-300 xl:flex 2xl:gap-8">
            <a href="#destinations" className="transition hover:text-white">Destinations</a>
            <a href="#map" className="transition hover:text-white">Flight map</a>
            <a href="#how-it-works" className="transition hover:text-white">How it works</a>
          </nav>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 whitespace-nowrap rounded-full border border-emerald-300/20 bg-emerald-300/[0.07] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-emerald-200 sm:flex">
              <Headset className="h-3.5 w-3.5" />
              {vrSupported ? 'Headset ready' : 'VR-ready'}
            </span>
            <button
              type="button"
              onClick={() => onLaunch(featuredLocation.id)}
              className="inline-flex h-10 flex-shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 text-xs font-bold text-slate-950 transition hover:bg-emerald-200 sm:px-5 sm:text-sm"
            >
              Enter FPV
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <section
        className="relative flex min-h-[760px] items-center bg-cover bg-center pt-20 sm:min-h-[820px]"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(5,12,15,.93) 0%, rgba(5,12,15,.77) 38%, rgba(5,12,15,.16) 76%), linear-gradient(0deg, #080e11 0%, rgba(8,14,17,0) 38%), url("${featuredLocation.image}")`,
        }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_68%_45%,rgba(16,185,129,.12),transparent_38%)]" />
        <div className="relative mx-auto grid w-full max-w-[1440px] grid-cols-1 items-end gap-12 px-5 pb-24 pt-16 sm:px-8 lg:px-12 lg:pb-32 xl:grid-cols-[1fr_auto]">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200/20 bg-slate-950/35 px-3.5 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              A new perspective on Sri Lanka
            </div>
            <h1 className="max-w-3xl text-5xl font-semibold leading-[0.98] tracking-[-0.055em] text-white sm:text-7xl lg:text-[88px]">
              The island is
              <br />
              your flight path.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-200/80 sm:text-lg sm:leading-8">
              From ancient kingdoms to misty tea country and turquoise shores, explore Sri Lanka
              in cinematic first-person flight.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#destinations"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-emerald-300 px-6 text-sm font-bold text-slate-950 transition hover:bg-emerald-200"
              >
                Choose your destination
                <ArrowDown className="h-4 w-4" />
              </a>
              <button
                type="button"
                onClick={() => onLaunch(featuredLocation.id)}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 bg-white/[0.06] px-6 text-sm font-semibold text-white backdrop-blur transition hover:border-white/50 hover:bg-white/10"
              >
                <Compass className="h-4 w-4" />
                Take off now
              </button>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                {vrSupported ? 'WebXR headset connected' : 'Desktop, mobile & WebXR headset ready'}
              </span>
              <span>{locations.length} destinations · no account needed</span>
            </div>
          </div>

          <div className="hidden w-[260px] rounded-2xl border border-white/15 bg-slate-950/40 p-4 backdrop-blur-md xl:block">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.17em] text-slate-300">
              <span>Featured flight</span>
              <span className="text-emerald-300">01 / {String(locations.length).padStart(2, '0')}</span>
            </div>
            <div className="mt-3 text-lg font-semibold">{featuredLocation.name}</div>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-400">
              <MapPin className="h-3.5 w-3.5 text-emerald-300" />
              {featuredLocation.region}
            </div>
            <button
              type="button"
              onClick={() => onLaunch(featuredLocation.id)}
              className="mt-4 flex w-full items-center justify-between border-t border-white/10 pt-3 text-xs font-semibold text-white hover:text-emerald-200"
            >
              Fly this landmark
              <ArrowRight className="h-4 w-4" />
            </button>
            <a
              href={featuredLocation.imageSource}
              target="_blank"
              rel="noreferrer"
              className="mt-3 block text-[9px] text-slate-500 hover:text-slate-300"
            >
              Photo: {featuredLocation.imageCredit} · {featuredLocation.imageLicense}
            </a>
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-300/30 to-transparent" />
      </section>

      <section id="how-it-works" className="mx-auto grid max-w-[1440px] gap-4 px-5 py-5 sm:grid-cols-3 sm:px-8 lg:px-12">
        {[
          { value: String(locations.length), label: 'places to discover', icon: <MapPin className="h-4 w-4" /> },
          { value: '360°', label: 'cinematic flight paths', icon: <Compass className="h-4 w-4" /> },
          { value: 'VR', label: 'headset-ready WebXR', icon: <Headset className="h-4 w-4" /> },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-5 py-4">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-300/10 text-emerald-200">{item.icon}</span>
            <div>
              <div className="text-xl font-semibold text-white">{item.value}</div>
              <div className="text-xs text-slate-400">{item.label}</div>
            </div>
          </div>
        ))}
      </section>

      <section id="destinations" className="scroll-mt-12 px-5 pb-8 pt-20 sm:px-8 lg:px-12 lg:pt-28">
        <div className="mx-auto max-w-[1440px]">
          <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <div className="mb-3 text-xs font-bold uppercase tracking-[0.24em] text-emerald-300">The destination collection</div>
              <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl">
                Where do you want to fly?
              </h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-slate-400">
              Every place has its own story, photo gallery and detailed 3D flight scene. Open a
              destination to explore before you take off.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {locations.map((location, index) => (
              <article
                key={location.id}
                className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0d1518] transition duration-300 hover:-translate-y-1 hover:border-emerald-200/30 hover:shadow-[0_20px_70px_rgba(0,0,0,.28)]"
              >
                <button
                  type="button"
                  onClick={() => onExplore(location.id)}
                  aria-label={`Explore ${location.name}`}
                  className="block w-full text-left"
                >
                  <div className="relative aspect-[1.55/1] overflow-hidden bg-slate-800">
                    <img
                      src={location.image}
                      alt={location.name}
                      loading={index < 4 ? 'eager' : 'lazy'}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />
                    <span className="absolute left-3 top-3 rounded-full border border-white/20 bg-slate-950/55 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-wider text-white backdrop-blur">
                      {location.region}
                    </span>
                    <span className="absolute bottom-3 left-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-200">
                      {location.landmark}
                    </span>
                  </div>
                  <div className="p-4 pb-2">
                    <h3 className="text-lg font-semibold text-white">{location.name}</h3>
                    <p className="mt-2 min-h-10 text-xs leading-5 text-slate-400">{location.description}</p>
                    <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-3 text-xs">
                      <span className="text-slate-500">{location.elevation}</span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-200 transition group-hover:text-emerald-100">
                        Explore place <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </button>
                <div className="px-4 pb-3">
                  <a
                    href={location.imageSource}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[9px] text-slate-600 underline decoration-slate-700 underline-offset-2 hover:text-slate-400"
                  >
                    Photo: {location.imageCredit} · {location.imageLicense}
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <SriLankaMap
        locations={locations}
        selectedLocationId={selectedLocationId}
        onExplore={onExplore}
        onLaunch={onLaunch}
      />

      <footer className="border-t border-white/[0.08] px-5 py-7 text-center text-xs text-slate-500 sm:px-8">
        <span className="font-bold tracking-[0.18em] text-slate-300">FLY VR</span>
        <span className="mx-2">·</span>
        A real-time, procedurally generated flight experience across Sri Lanka.
      </footer>
    </main>
  );
}
