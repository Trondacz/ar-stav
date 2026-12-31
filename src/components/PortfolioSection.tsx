import { ArrowRight, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  IMAGE_MAP,
  SERVICE_LABELS,
  type PortfolioProject,
  type ServiceCategory,
} from '../data/arStavData';
import { SafeImage } from './SafeImage';

interface PortfolioSectionProps {
  projects: PortfolioProject[];
  onInquireSimilar: (category: ServiceCategory, projectTitle: string) => void;
}

const FILTER_OPTIONS: { id: 'all' | ServiceCategory; label: string }[] = [
  { id: 'all', label: 'Všechny realizace' },
  { id: 'zaklady', label: 'Základy' },
  { id: 'inzenyrske-site', label: 'Inženýrské sítě' },
  { id: 'bazeny', label: 'Bazény a terén' },
  { id: 'zemni-vykopove', label: 'Příprava staveniště' },
  { id: 'demolice', label: 'Demolice' },
  { id: 'autodoprava', label: 'Autodoprava' },
];

export function PortfolioSection({ projects, onInquireSimilar }: PortfolioSectionProps) {
  const [filter, setFilter] = useState<'all' | ServiceCategory>('all');
  const [selected, setSelected] = useState<PortfolioProject | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return projects;
    return projects.filter((project) => project.category === filter);
  }, [projects, filter]);

  const featured = filtered[0];
  const rest = filtered.slice(1);

  return (
    <section id="realizace" className="py-20 sm:py-24 bg-[#F5F6F7] border-t border-[#DDE2E8]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#D97706] mb-2">Portfolio realizací</p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#11161B]">
              Dokončené zakázky v regionu Liberec a Frýdlant
            </h2>
          </div>
          <p className="text-sm text-[#475569] tabular-nums shrink-0">
            Zobrazeno {filtered.length} z {projects.length} zakázek
          </p>
        </div>

        {/* Interactive category filter controls */}
        <div
          role="tablist"
          aria-label="Filtrovat realizace podle typu práce"
          className="flex flex-wrap items-center gap-2 mb-10"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(option.id)}
                className={`px-4 py-2 text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'bg-[#11161B] text-white border-[#11161B]'
                    : 'bg-white text-[#475569] border-[#DDE2E8] hover:text-[#11161B] hover:border-[#94A3B8]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-[#DDE2E8] p-12 text-center">
            <p className="text-base font-medium text-[#11161B] mb-2">
              V této kategorii zatím nejsou přidané realizace
            </p>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="text-sm font-medium text-[#D97706] hover:text-[#B45309] underline underline-offset-4"
            >
              Zobrazit všechny realizace
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Featured realization (asymmetric wide card) */}
            {featured && (
              <article
                onClick={() => setSelected(featured)}
                className="group cursor-pointer bg-white border border-[#DDE2E8] hover:border-[#94A3B8] transition-colors grid grid-cols-1 lg:grid-cols-12 items-stretch"
              >
                <div className="lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:min-h-[380px] overflow-hidden bg-[#1A222A]">
                  <SafeImage
                    src={IMAGE_MAP[featured.imageKey]}
                    alt={featured.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                </div>
                <div className="lg:col-span-5 p-7 sm:p-9 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569] mb-4">
                      <span>{SERVICE_LABELS[featured.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{featured.location}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{featured.year}</span>
                    </div>
                    <h3 className="text-2xl font-semibold text-[#11161B] tracking-tight mb-4 group-hover:text-[#D97706] transition-colors">
                      {featured.title}
                    </h3>
                    <p className="text-[15px] text-[#475569] leading-relaxed mb-6">
                      {featured.summary}
                    </p>
                  </div>

                  <div>
                    <div className="grid grid-cols-2 gap-4 py-4 border-t border-b border-[#DDE2E8] mb-5">
                      <div>
                        <p className="text-xs text-[#475569] mb-1">Rozsah prací</p>
                        <p className="font-mono text-sm font-medium text-[#11161B] tabular-nums">
                          {featured.scopeMetric || 'Na vyžádání'}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#475569] mb-1">Doba realizace</p>
                        <p className="font-mono text-sm font-medium text-[#11161B] tabular-nums">
                          {featured.durationMetric || 'Individuálně'}
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#11161B] group-hover:text-[#D97706] transition-colors">
                      Zobrazit detail zakázky
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </article>
            )}

            {/* Remaining realization grid */}
            {rest.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {rest.map((project) => (
                  <article
                    key={project.id}
                    onClick={() => setSelected(project)}
                    className="group cursor-pointer bg-white border border-[#DDE2E8] hover:border-[#94A3B8] transition-colors flex flex-col"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-[#1A222A]">
                      <SafeImage
                        src={IMAGE_MAP[project.imageKey]}
                        alt={project.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-6 flex flex-col flex-1 justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#475569] mb-2.5">
                          <span>{SERVICE_LABELS[project.category]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{project.location}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{project.year}</span>
                        </div>
                        <h3 className="text-lg font-semibold text-[#11161B] tracking-tight mb-2.5 group-hover:text-[#D97706] transition-colors">
                          {project.title}
                        </h3>
                        <p className="text-sm text-[#475569] leading-relaxed line-clamp-3 mb-5">
                          {project.summary}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#DDE2E8] flex items-center justify-between text-xs font-mono text-[#11161B] tabular-nums">
                        <span>{project.scopeMetric || SERVICE_LABELS[project.category]}</span>
                        <span className="text-[#475569]">{project.durationMetric || project.year}</span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Lightbox detail modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-[#11161B]/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-white w-full max-w-4xl max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="md:col-span-7 aspect-[4/3] md:aspect-auto bg-[#1A222A]">
              <SafeImage
                src={IMAGE_MAP[selected.imageKey]}
                alt={selected.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-5 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="text-xs text-[#475569]">
                    {SERVICE_LABELS[selected.category]} · {selected.year}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    aria-label="Zavřít detail realizace"
                    className="p-1.5 -mt-1.5 -mr-1.5 text-[#475569] hover:text-[#11161B] hover:bg-[#F5F6F7]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <h3
                  id="project-modal-title"
                  className="text-2xl font-semibold text-[#11161B] tracking-tight mb-4"
                >
                  {selected.title}
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed mb-6">{selected.summary}</p>

                <dl className="divide-y divide-[#DDE2E8] border-t border-b border-[#DDE2E8] text-sm mb-6">
                  <div className="py-3 flex justify-between gap-4">
                    <dt className="text-[#475569]">Lokalita</dt>
                    <dd className="font-medium text-[#11161B] text-right">{selected.location}</dd>
                  </div>
                  {selected.scopeMetric && (
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-[#475569]">Rozsah</dt>
                      <dd className="font-mono font-medium text-[#11161B] tabular-nums">
                        {selected.scopeMetric}
                      </dd>
                    </div>
                  )}
                  {selected.durationMetric && (
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-[#475569]">Trvání</dt>
                      <dd className="font-mono font-medium text-[#11161B] tabular-nums">
                        {selected.durationMetric}
                      </dd>
                    </div>
                  )}
                  {selected.machineUsed && (
                    <div className="py-3 flex justify-between gap-4">
                      <dt className="text-[#475569]">Použitá technika</dt>
                      <dd className="font-medium text-[#11161B] text-right">
                        {selected.machineUsed}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>

              <button
                type="button"
                onClick={() => {
                  const cat = selected.category;
                  const title = selected.title;
                  setSelected(null);
                  onInquireSimilar(cat, title);
                }}
                className="w-full py-3 px-5 text-sm font-semibold bg-[#D97706] text-white hover:bg-[#B45309] transition-colors"
              >
                Poptat podobnou realizaci
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
