import { ArrowLeft, ArrowUpRight, Compass, MapPin } from 'lucide-react';
import { SriLankaLocation } from '../../locations';

interface DestinationPageProps {
  location: SriLankaLocation;
  onLaunch: () => void;
  onBack: () => void;
}

export function DestinationPage({ location, onLaunch, onBack }: DestinationPageProps) {
  return (
    <main className="min-h-screen bg-[#080e11] font-sans text-white">
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-slate-950/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">All destinations</span>
            <span className="sm:hidden">Back</span>
          </button>
          <span className="text-sm font-black tracking-[0.18em]">FLY VR</span>
          <button
            type="button"
            onClick={onLaunch}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-300 px-4 text-xs font-bold text-slate-950 transition hover:bg-emerald-200 sm:px-5 sm:text-sm"
          >
            <span className="hidden sm:inline">Launch FPV flight</span>
            <span className="sm:hidden">Fly</span>
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      <section className="relative isolate min-h-[440px] overflow-hidden sm:min-h-[560px]">
        <img
          src={location.image}
          alt={`${location.name}, Sri Lanka`}
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#080e11]/95 via-[#080e11]/65 to-[#080e11]/15" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#080e11] via-transparent to-[#080e11]/15" />
        <div className="mx-auto flex min-h-[440px] max-w-7xl items-end px-5 pb-12 pt-28 sm:min-h-[560px] sm:px-8 sm:pb-16 lg:px-12">
          <div className="max-w-3xl">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200/20 bg-slate-950/50 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-100 backdrop-blur">
              <MapPin className="h-3.5 w-3.5" />
              {location.region}
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-300">{location.landmark}</p>
            <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
              {location.name}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-200/85 sm:text-lg sm:leading-8">
              {location.description}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-2">
                <Compass className="h-4 w-4 text-emerald-300" />
                {location.elevation}
              </span>
              <span>Three image highlights · locally available</span>
            </div>
            <button
              type="button"
              onClick={onLaunch}
              className="mt-7 inline-flex min-h-12 items-center gap-2 rounded-full bg-emerald-300 px-6 text-sm font-bold text-slate-950 transition hover:bg-emerald-200"
            >
              Enter this FPV experience
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-14 lg:px-12">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-300">A closer look</p>
            <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Explore {location.name}</h2>
          </div>
          <p className="max-w-lg text-sm leading-6 text-slate-400">
            A few views of this place before you take flight. Photo creators and licenses are listed with each image.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {location.gallery.map((photo, index) => (
            <figure
              key={photo.image}
              className="group overflow-hidden rounded-2xl border border-white/10 bg-[#0d1518]"
            >
              <div className="aspect-[4/3] overflow-hidden bg-slate-800">
                <img
                  src={photo.image}
                  alt={`${location.name} — view ${index + 1}`}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
              </div>
              <figcaption className="flex min-h-14 items-center justify-between gap-3 px-4 py-3">
                <span className="min-w-0 text-[11px] leading-5 text-slate-400">
                  Photo: <span className="text-slate-200">{photo.credit}</span> · {photo.license}
                </span>
                <a
                  href={photo.source}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Open photo source for ${location.name}, image ${index + 1}`}
                  className="shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
                >
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </main>
  );
}
