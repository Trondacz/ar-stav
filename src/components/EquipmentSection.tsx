import { X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  EQUIPMENT_CATEGORIES,
  EQUIPMENT_LIST,
  IMAGE_MAP,
  type EquipmentCategory,
  type EquipmentItem,
} from '../data/arStavData';
import { SafeImage, TechnicalSchematic } from './SafeImage';

interface EquipmentSectionProps {
  onRequestMachine: (machineName: string) => void;
}

export function EquipmentSection({ onRequestMachine }: EquipmentSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | EquipmentCategory>('all');
  const [inspected, setInspected] = useState<EquipmentItem | null>(null);

  const visibleItems = useMemo(() => {
    if (selectedCategory === 'all') return EQUIPMENT_LIST;
    return EQUIPMENT_LIST.filter((item) => item.category === selectedCategory);
  }, [selectedCategory]);

  const activeCategoryMeta = EQUIPMENT_CATEGORIES.find((c) => c.id === selectedCategory);

  const countFor = (cat: EquipmentCategory) =>
    EQUIPMENT_LIST.filter((item) => item.category === cat).length;

  return (
    <section id="technika" className="py-20 sm:py-24 bg-white border-t border-[#DDE2E8]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-sm font-medium text-[#D97706] mb-2">Strojový a vozový park</p>
          <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#11161B] mb-3">
            Technika přehledně rozdělená podle kategorií
          </h2>
          <p className="text-[15px] text-[#475569] leading-relaxed">
            Každý stroj vybíráme podle velikosti pozemku, přístupnosti a povahy terénu — od
            úzkých zahradních průjezdů po rozsáhlé výkopy a odvoz materiálu.
          </p>
        </div>

        {/* Clean segmented category selector */}
        <div
          role="tablist"
          aria-label="Kategorie použité techniky"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[#DDE2E8] mb-8 divide-y sm:divide-y-0 sm:divide-x divide-[#DDE2E8]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-3.5 text-left transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#11161B] text-white'
                : 'bg-[#F5F6F7] text-[#11161B] hover:bg-white'
            }`}
          >
            <div className="text-sm font-semibold whitespace-nowrap">Všechna technika</div>
            <div
              className={`text-xs font-mono tabular-nums mt-0.5 ${
                selectedCategory === 'all' ? 'text-slate-300' : 'text-[#475569]'
              }`}
            >
              {EQUIPMENT_LIST.length} položek
            </div>
          </button>

          {EQUIPMENT_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-3.5 text-left transition-colors ${
                  active
                    ? 'bg-[#11161B] text-white'
                    : 'bg-[#F5F6F7] text-[#11161B] hover:bg-white'
                }`}
              >
                <div className="text-sm font-semibold truncate">{cat.label}</div>
                <div
                  className={`text-xs font-mono tabular-nums mt-0.5 ${
                    active ? 'text-slate-300' : 'text-[#475569]'
                  }`}
                >
                  {countFor(cat.id)} položky
                </div>
              </button>
            );
          })}
        </div>

        {activeCategoryMeta && (
          <p className="text-sm text-[#475569] mb-8 pb-4 border-b border-[#DDE2E8]">
            <strong className="text-[#11161B] font-semibold">{activeCategoryMeta.label}:</strong>{' '}
            {activeCategoryMeta.description}
          </p>
        )}

        {/* Categorized equipment grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleItems.map((item) => {
            const catLabel =
              EQUIPMENT_CATEGORIES.find((c) => c.id === item.category)?.label || '';
            return (
              <article
                key={item.id}
                onClick={() => setInspected(item)}
                className="group cursor-pointer border border-[#DDE2E8] hover:border-[#94A3B8] transition-colors flex flex-col bg-white"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#151C23]">
                  {item.imageKey ? (
                    <SafeImage
                      src={IMAGE_MAP[item.imageKey]}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <TechnicalSchematic
                      type={item.blueprintType || 'hammer'}
                      title={item.name}
                    />
                  )}
                </div>

                <div className="p-6 flex flex-col flex-1 justify-between">
                  <div>
                    <p className="text-xs text-[#475569] mb-2">{catLabel}</p>
                    <h3 className="text-lg font-semibold text-[#11161B] tracking-tight mb-1.5 group-hover:text-[#D97706] transition-colors">
                      {item.name}
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed mb-5">{item.subtitle}</p>
                  </div>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 pt-4 border-t border-[#DDE2E8] text-xs">
                    {item.specs.slice(0, 4).map((spec) => (
                      <div key={spec.label}>
                        <dt className="text-[#475569]">{spec.label}</dt>
                        <dd className="font-mono font-medium text-[#11161B] tabular-nums mt-0.5">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Equipment inspection modal */}
      {inspected && (
        <div
          className="fixed inset-0 z-50 bg-[#11161B]/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="equip-modal-title"
          onClick={() => setInspected(null)}
        >
          <div
            className="bg-white w-full max-w-3xl max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="md:col-span-6 aspect-[4/3] md:aspect-auto bg-[#151C23]">
              {inspected.imageKey ? (
                <SafeImage
                  src={IMAGE_MAP[inspected.imageKey]}
                  alt={inspected.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <TechnicalSchematic
                  type={inspected.blueprintType || 'hammer'}
                  title={inspected.name}
                />
              )}
            </div>
            <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-4 mb-3">
                  <span className="text-xs text-[#475569]">
                    {EQUIPMENT_CATEGORIES.find((c) => c.id === inspected.category)?.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspected(null)}
                    aria-label="Zavřít detail techniky"
                    className="p-1.5 -mt-1.5 -mr-1.5 text-[#475569] hover:text-[#11161B] hover:bg-[#F5F6F7]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <h3
                  id="equip-modal-title"
                  className="text-2xl font-semibold text-[#11161B] tracking-tight mb-2"
                >
                  {inspected.name}
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed mb-5">{inspected.subtitle}</p>

                <dl className="divide-y divide-[#DDE2E8] border-t border-b border-[#DDE2E8] text-sm mb-5">
                  {inspected.specs.map((spec) => (
                    <div key={spec.label} className="py-2.5 flex justify-between gap-4">
                      <dt className="text-[#475569]">{spec.label}</dt>
                      <dd className="font-mono font-medium text-[#11161B] tabular-nums">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <p className="text-xs text-[#475569] leading-relaxed mb-6">
                  <strong className="text-[#11161B] font-semibold">Vhodné pro:</strong>{' '}
                  {inspected.bestFor}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const machineName = inspected.name;
                  setInspected(null);
                  onRequestMachine(machineName);
                }}
                className="w-full py-3 px-5 text-sm font-semibold bg-[#D97706] text-white hover:bg-[#B45309] transition-colors"
              >
                Poptat nasazení této techniky
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
