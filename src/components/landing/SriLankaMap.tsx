import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, MapPin } from 'lucide-react';
import { SriLankaLocation } from '../../locations';

const SriLankaTerrainMap = lazy(() =>
  import('./SriLankaTerrainMap').then((module) => ({ default: module.SriLankaTerrainMap }))
);

interface SriLankaMapProps {
  locations: SriLankaLocation[];
  selectedLocationId: SriLankaLocation['id'];
  onExplore: (locationId: SriLankaLocation['id']) => void;
  onLaunch: (locationId: SriLankaLocation['id']) => void;
}

export function SriLankaMap({
  locations,
  selectedLocationId,
  onExplore,
  onLaunch,
}: SriLankaMapProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [mapVisible, setMapVisible] = useState(false);
  const [selectedId, setSelectedId] = useState<SriLankaLocation['id']>(selectedLocationId);
  const selectedLocation = locations.find((location) => location.id === selectedId) ?? locations[0];

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || mapVisible) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMapVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '220px' }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [mapVisible]);

  useEffect(() => setSelectedId(selectedLocationId), [selectedLocationId]);

  return (
    <section
      ref={sectionRef}
      id="map"
      className="scroll-mt-20 px-5 py-20 sm:px-8 lg:px-12 lg:py-28"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-emerald-300">
              <MapPin className="h-4 w-4" />
              A living terrain map
            </div>
            <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              Sri Lanka, in 3D.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-6 text-slate-400">
            Explore a raised relief model shaped from Sri Lanka&apos;s coastline and elevation data. Rotate the island and find destinations at their real locations.
          </p>
        </div>

        <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0d171a]">
          <div className="grid lg:grid-cols-[1.1fr_0.9fr]">
            <div className="min-w-0 p-2 sm:p-4">
              {mapVisible ? (
                <Suspense
                  fallback={
                    <div className="grid min-h-[480px] place-items-center rounded-2xl bg-[#0d1d25] text-sm text-emerald-100 sm:min-h-[600px]">
                      Building the island terrain…
                    </div>
                  }
                >
                  <SriLankaTerrainMap
                    locations={locations}
                    selectedLocationId={selectedId}
                    onSelect={setSelectedId}
                  />
                </Suspense>
              ) : (
                <div className="relative grid min-h-[480px] place-items-center overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_50%_42%,rgba(16,87,75,0.28),transparent_58%),linear-gradient(145deg,#10202a,#0b1318)] sm:min-h-[600px]">
                  <svg viewBox="0 0 360 640" className="h-[78%] max-h-[520px] opacity-70" aria-hidden="true">
                    <path
                      d="M182 16 C143 35 122 88 120 143 C117 203 134 251 146 298 C158 346 160 382 152 430 C144 481 153 527 164 568 C172 599 183 621 194 636 C207 617 221 589 230 552 C241 505 242 460 236 417 C229 366 235 319 250 270 C266 218 272 171 263 125 C252 75 225 33 182 16Z"
                      fill="#356d51"
                      stroke="#75e8c1"
                      strokeWidth="2"
                    />
                  </svg>
                  <span className="absolute bottom-5 rounded-full border border-white/10 bg-slate-950/70 px-4 py-2 text-xs text-emerald-100 backdrop-blur">
                    The interactive terrain loads as you reach the map
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-center border-t border-white/10 p-5 sm:p-8 lg:border-l lg:border-t-0 lg:p-10">
              <div className="relative mb-6 aspect-[16/9] overflow-hidden rounded-2xl bg-slate-800">
                <img
                  src={selectedLocation.image}
                  alt={selectedLocation.name}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-200">
                  {selectedLocation.region}
                </div>
              </div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
                {selectedLocation.landmark}
              </p>
              <h3 className="mt-2 text-2xl font-semibold text-white sm:text-3xl">
                {selectedLocation.name}
              </h3>
              <p className="mt-3 max-w-lg text-sm leading-6 text-slate-400">
                {selectedLocation.description}
              </p>
              <a
                className="mt-2 w-fit text-[10px] text-slate-500 underline decoration-slate-700 underline-offset-2 hover:text-slate-300"
                href={selectedLocation.imageSource}
                target="_blank"
                rel="noreferrer"
              >
                Photo: {selectedLocation.imageCredit} · {selectedLocation.imageLicense}
              </a>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onExplore(selectedLocation.id)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-slate-950 transition hover:bg-emerald-100"
                >
                  Explore place
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onLaunch(selectedLocation.id)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-emerald-200/30 px-4 text-sm font-semibold text-emerald-100 transition hover:bg-emerald-200/10"
                >
                  Fly now
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="border-t border-white/10 px-4 py-4 sm:px-6">
            <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
              Choose a place
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {locations.map((location) => (
                <button
                  key={location.id}
                  type="button"
                  onClick={() => setSelectedId(location.id)}
                  aria-pressed={selectedId === location.id}
                  className={`shrink-0 rounded-full border px-3 py-2 text-[11px] font-semibold transition ${
                    selectedId === location.id
                      ? 'border-emerald-200/60 bg-emerald-300/15 text-emerald-100'
                      : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white'
                  }`}
                >
                  {location.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
