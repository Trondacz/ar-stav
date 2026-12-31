export type ServiceCategory =
  | 'zemni-vykopove'
  | 'inzenyrske-site'
  | 'zaklady'
  | 'teren-upravy'
  | 'bazeny'
  | 'demolice'
  | 'autodoprava';

export type InquiryServiceType = ServiceCategory | 'jine';

export type InquiryTimeframe = 'co-nejdrive' | 'do-mesice' | 'do-3-mesicu' | 'planuji';

export type InquiryStatus = 'nova' | 'v-reseni' | 'naceneno' | 'dokonceno';

export type EquipmentCategory = 'rypadla' | 'nakladace' | 'autodoprava' | 'hutneni';

export type ImageKey = 'hero' | 'foundations' | 'pool' | 'minibagr' | 'loader' | 'tipper';

export const IMAGE_MAP: Record<ImageKey, string> = {
  hero: '/src/assets/images/hero_excavator_liberec_1798724906385.jpg',
  foundations: '/src/assets/images/project_foundations_1798724907602.jpg',
  pool: '/src/assets/images/project_pool_landscaping_1798724907511.jpg',
  minibagr: '/src/assets/images/equip_minibagr_1798724906800.jpg',
  loader: '/src/assets/images/equip_wheel_loader_1798724907592.jpg',
  tipper: '/src/assets/images/equip_tipper_truck_1798724907573.jpg',
};

export const SERVICE_LABELS: Record<InquiryServiceType, string> = {
  'zemni-vykopove': 'Zemní a výkopové práce',
  'inzenyrske-site': 'Inženýrské sítě',
  zaklady: 'Výkopy pro základy',
  'teren-upravy': 'Terénní úpravy',
  bazeny: 'Bazény a jezírka',
  demolice: 'Bourací práce',
  autodoprava: 'Nákladní autodoprava',
  jine: 'Jiná poptávka',
};

export const TIMEFRAME_LABELS: Record<InquiryTimeframe, string> = {
  'co-nejdrive': 'Co nejdříve',
  'do-mesice': 'Do 1 měsíce',
  'do-3-mesicu': 'Do 3 měsíců',
  planuji: 'Zatím plánuji / nacenění',
};

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  nova: 'Nová',
  'v-reseni': 'V řešení',
  naceneno: 'Naceněno',
  dokonceno: 'Dokončeno',
};

export interface ServiceItem {
  id: ServiceCategory;
  index: string;
  title: string;
  summary: string;
  details: string[];
}

export const SERVICES: ServiceItem[] = [
  {
    id: 'zemni-vykopove',
    index: '01',
    title: 'Příprava staveniště',
    summary: 'Skrývka ornice, příprava podkladu, odvodnění a zpevnění příjezdových cest i ploch.',
    details: ['Skrývka a deponování ornice', 'Štěrkové podklady pod stavby', 'Drenáže a odvodnění'],
  },
  {
    id: 'inzenyrske-site',
    index: '02',
    title: 'Inženýrské sítě',
    summary: 'Přesné výkopy rýh pro vodovody, kanalizace, elektro, plyn a optické rozvody včetně zásypů.',
    details: ['Přípojky k rodinným domům', 'Pískové lože a hutnění vrstev', 'Šetrná práce u stávajících sítí'],
  },
  {
    id: 'zaklady',
    index: '03',
    title: 'Výkopy pro základy',
    summary: 'Hloubení základových pasů, desek i patek s kontrolou hloubky pomocí laserové nivelace.',
    details: ['Základové pasy a patky', 'Příprava pro základovou desku', 'Odvoz přebytečné výkopové zeminy'],
  },
  {
    id: 'teren-upravy',
    index: '04',
    title: 'Terénní úpravy',
    summary: 'Modelace svažitých pozemků, srovnání terénu pro zahrady, opěrné zdi a příjezdové plochy.',
    details: ['Svahování a terasování', 'Rozprostření ornice před setím', 'Příprava pro gabiony a ploty'],
  },
  {
    id: 'bazeny',
    index: '05',
    title: 'Bazény a jezírka',
    summary: 'Výkopy stavebních jam pro zapuštěné bazény, zahradní jezírka, jímky a retenční nádrže.',
    details: ['Přesné rozměry podle projektu', 'Zásypy štěrkem a betonem', 'Osazení plastových nádrží'],
  },
  {
    id: 'demolice',
    index: '06',
    title: 'Bourací práce a autodoprava',
    summary: 'Demolice starších objektů, nakládka suti a vnitrostátní přeprava sypkých i objemných materiálů.',
    details: ['Odvoz suti a zeminy na skládku', 'Dovoz štěrku, písku a recyklátu', 'Převoz stavební mechanizace'],
  },
];

export interface PortfolioProject {
  id: string;
  title: string;
  category: ServiceCategory;
  location: string;
  year: string;
  summary: string;
  scopeMetric: string;
  durationMetric: string;
  machineUsed: string;
  imageKey: ImageKey;
  isDefault?: boolean;
}

export const DEFAULT_PROJECTS: PortfolioProject[] = [
  {
    id: 'proj_liberec_zaklady',
    title: 'Základové pasy a podkladní deska rodinného domu',
    category: 'zaklady',
    location: 'Liberec — Ruprechtice',
    year: '2026',
    summary:
      'Kompletní skrývka ornice na svažitém pozemku, vykopání základových pasů s přesností na 2 cm a položení hutněného štěrkového lože před betonáží.',
    scopeMetric: '240 m³ výkopu',
    durationMetric: '4 pracovní dny',
    machineUsed: 'Pásové rypadlo 14 t · Sklápěč 6×4',
    imageKey: 'hero',
    isDefault: true,
  },
  {
    id: 'proj_frydlant_bazen',
    title: 'Stavební jáma pro bazén a terasování zahrady',
    category: 'bazeny',
    location: 'Frýdlant v Čechách',
    year: '2025',
    summary:
      'Přesný výkop pro zapuštěný bazén 8 × 4 m, příprava štěrkového podloží pro terasu a vymodelování dvoustupňového terénu podél gabionové zdi.',
    scopeMetric: '165 m³ zeminy',
    durationMetric: '3 pracovní dny',
    machineUsed: 'Minibagr 2,7 t · Kolový nakladač',
    imageKey: 'pool',
    isDefault: true,
  },
  {
    id: 'proj_raspenava_deska',
    title: 'Příprava staveniště a odvodnění ve svahu',
    category: 'zemni-vykopove',
    location: 'Raspenava',
    year: '2025',
    summary:
      'Odstranění travního drnu, vybudování zpevněné příjezdové cesty pro domíchávače betonu, pasy pro novostavbu a obvodová drenáž.',
    scopeMetric: '310 m² plochy',
    durationMetric: '5 pracovních dnů',
    machineUsed: 'Pásové rypadlo · Sklápěč 6×4',
    imageKey: 'foundations',
    isDefault: true,
  },
  {
    id: 'proj_marenice_site',
    title: 'Přípojky vody, kanalizace a elektro',
    category: 'inzenyrske-site',
    location: 'Stráž nad Nisou',
    year: '2025',
    summary:
      'Výkopy rýh celkové délky 115 m v úzkém prostoru podél oplocení, obsyp potrubí pískem, položení výstražné fólie a postupné zhutnění po vrstvách.',
    scopeMetric: '115 m vedení',
    durationMetric: '3 pracovní dny',
    machineUsed: 'Minibagr 2,7 t · Vibrační deska',
    imageKey: 'minibagr',
    isDefault: true,
  },
  {
    id: 'proj_visnova_doprava',
    title: 'Dovoz kameniva a odvoz přebytečné zeminy',
    category: 'autodoprava',
    location: 'Višňová — Frýdlantsko',
    year: '2026',
    summary:
      'Plynulá logistika třídění a odvozu přebytečného jílu na řízenou deponii a zpětné navážení frakce 0–32 mm pro zpevnění dvora.',
    scopeMetric: '380 t materiálu',
    durationMetric: '2 pracovní dny',
    machineUsed: 'Tříosý sklápěč 6×4 · Kolový nakladač',
    imageKey: 'tipper',
    isDefault: true,
  },
  {
    id: 'proj_hejnise_nakladka',
    title: 'Demolice stodoly a úprava zpevněné plochy',
    category: 'demolice',
    location: 'Hejnice',
    year: '2025',
    summary:
      'Šetrné rozebrání zděné hospodářské stavby, naložení a vytřídění stavební suti, následné srovnání a zhutnění pozemku pro budoucí garáž.',
    scopeMetric: '290 t suti',
    durationMetric: '6 pracovních dnů',
    machineUsed: 'Kolový nakladač · Sklápěč 6×4',
    imageKey: 'loader',
    isDefault: true,
  },
];

export interface EquipmentCategoryMeta {
  id: EquipmentCategory;
  label: string;
  description: string;
}

export const EQUIPMENT_CATEGORIES: EquipmentCategoryMeta[] = [
  {
    id: 'rypadla',
    label: 'Rypadla a minibagry',
    description: 'Výkopy základů, přípojek, bazénů i stísněných zahradních prostor.',
  },
  {
    id: 'nakladace',
    label: 'Nakladače a manipulace',
    description: 'Nakládka sypkých hmot, přesun kameniva a hrubé urovnání ploch.',
  },
  {
    id: 'autodoprava',
    label: 'Nákladní autodoprava',
    description: 'Odvoz zeminy a suti, dovoz štěrku, písku i přesun strojů.',
  },
  {
    id: 'hutneni',
    label: 'Hutnění a příprava',
    description: 'Kompaktní hutnicí a měřicí technika pro pevné podklady bez sedání.',
  },
];

export interface EquipmentItem {
  id: string;
  category: EquipmentCategory;
  name: string;
  subtitle: string;
  specs: { label: string; value: string }[];
  bestFor: string;
  imageKey?: ImageKey;
  blueprintType?: 'hammer' | 'skid' | 'container' | 'roller' | 'laser';
}

export const EQUIPMENT_LIST: EquipmentItem[] = [
  {
    id: 'eq_minibagr_27',
    category: 'rypadla',
    name: 'Pásový minibagr 2,7 t',
    subtitle: 'Gumové pásy šetrné k zámkové dlažbě a trávníku',
    imageKey: 'minibagr',
    specs: [
      { label: 'Hmotnost', value: '2,7 t' },
      { label: 'Průjezdná šířka', value: '1,55 m' },
      { label: 'Max. hloubka', value: '2,8 m' },
      { label: 'Příslušenství', value: '30 / 50 / 120 cm' },
    ],
    bestFor: 'Inženýrské sítě, plotové základy a práce v úzkých vjezdech.',
  },
  {
    id: 'eq_rypadlo_14',
    category: 'rypadla',
    name: 'Pásové rypadlo 14 t',
    subtitle: 'Vysoký výkon pro hluboké výkopy a větší stavební jámy',
    imageKey: 'hero',
    specs: [
      { label: 'Hmotnost', value: '14,2 t' },
      { label: 'Max. hloubka', value: '5,4 m' },
      { label: 'Objem lžíce', value: '0,65 m³' },
      { label: 'Svahovací lžíce', value: '180 cm' },
    ],
    bestFor: 'Základy domů, retenční nádrže, demolice a modelace svahů.',
  },
  {
    id: 'eq_kladivo',
    category: 'rypadla',
    name: 'Hydraulické bourací kladivo',
    subtitle: 'Rychlý nástavec pro betonové pasy, asfalt a skalnaté podloží',
    blueprintType: 'hammer',
    specs: [
      { label: 'Upínání', value: 'Rychloupínač' },
      { label: 'Použití', value: 'Beton / kámen' },
      { label: 'Frekvence', value: '750 úd./min' },
      { label: 'Kompatibilita', value: 'Minibagr i 14 t' },
    ],
    bestFor: 'Rozbíjení starých základů, zídek a tvrdých jílovitých vrstev.',
  },
  {
    id: 'eq_kolovy_nakladac',
    category: 'nakladace',
    name: 'Kolový čelní nakladač',
    subtitle: 'Velkoobjemová lžíce pro rychlou nakládku sklápěčů',
    imageKey: 'loader',
    specs: [
      { label: 'Hmotnost', value: '11,5 t' },
      { label: 'Objem lžíce', value: '2,1 m³' },
      { label: 'Nosnost', value: '4,2 t' },
      { label: 'Pohon', value: '4×4' },
    ],
    bestFor: 'Manipulace s kamenivem, nakládka suti, zeminy a recyklátu.',
  },
  {
    id: 'eq_smykovy_nakladac',
    category: 'nakladace',
    name: 'Smykový nakladač s vidlemi',
    subtitle: 'Obratný pomocník pro palety i úklid stavebního dvora',
    blueprintType: 'skid',
    specs: [
      { label: 'Šířka stroje', value: '1,72 m' },
      { label: 'Nosnost vidlí', value: '1,1 t' },
      { label: 'Výška zdvihu', value: '3,0 m' },
      { label: 'Přídavné zařízení', value: 'Hladká lžíce / vidle' },
    ],
    bestFor: 'Rozvoz štěrku kolem domu, urovnávání ornice a skládání palet.',
  },
  {
    id: 'eq_sklapec_6x4',
    category: 'autodoprava',
    name: 'Tříosý sklápěč 6×4',
    subtitle: 'Robustní sklápěcí korba do terénu i na silnici',
    imageKey: 'tipper',
    specs: [
      { label: 'Užitečná hmotnost', value: '14,5 t' },
      { label: 'Vyklápění', value: 'Třístranné' },
      { label: 'Konfigurace', value: '6×4 s uzávěrkou' },
      { label: 'Typ nákladu', value: 'Zemina, štěrk, suť' },
    ],
    bestFor: 'Odvoz výkopové zeminy a spolehlivé zásobování stavby kamenivem.',
  },
  {
    id: 'eq_kontejner',
    category: 'autodoprava',
    name: 'Kontejnerový nosič',
    subtitle: 'Přistavení velkoobjemových kontejnerů na suť a odpad',
    blueprintType: 'container',
    specs: [
      { label: 'Objemy van', value: '5 / 9 / 12 m³' },
      { label: 'Nosnost', value: '8,5 t' },
      { label: 'Nakládání', value: 'Hákový natahovač' },
      { label: 'Prostor', value: 'Vjezd 2,9 m' },
    ],
    bestFor: 'Vyklízení, postupné demolice a dlouhodobější stavební práce.',
  },
  {
    id: 'eq_valec_desky',
    category: 'hutneni',
    name: 'Vibrační desky a pěch',
    subtitle: 'Důkladné zhutnění rýh i rozsáhlých štěrkových podkladů',
    blueprintType: 'roller',
    specs: [
      { label: 'Deska lehká', value: '90 kg' },
      { label: 'Deska reverzní', value: '380 kg' },
      { label: 'Vibrační pěch', value: '68 kg' },
      { label: 'Gumová podložka', value: 'Pro dlažbu' },
    ],
    bestFor: 'Hutnění podsypů pod základové desky, zámkovou dlažbu a přípojky.',
  },
  {
    id: 'eq_laser_set',
    category: 'hutneni',
    name: 'Rotační laser a nivelace',
    subtitle: 'Přesné měření spádů pro kanalizaci i rovinnosti základů',
    blueprintType: 'laser',
    specs: [
      { label: 'Přesnost', value: '± 1,5 mm / 30 m' },
      { label: 'Dosah', value: 'Až 300 m' },
      { label: 'Funkce', value: 'Spádová rovina' },
      { label: 'Kontrola', value: 'Včetně latě a přijímače' },
    ],
    bestFor: 'Správné spádování odvodnění, příjezdů a přesné srovnání výkopů.',
  },
];

export interface CustomerReview {
  id: string;
  authorName: string;
  authorRole?: string;
  location: string;
  projectType: ServiceCategory;
  rating: number;
  comment: string;
  completedDate: string;
  approved: boolean;
  isDefault?: boolean;
}

export const DEFAULT_REVIEWS: CustomerReview[] = [
  {
    id: 'rev_novak',
    authorName: 'Tomáš Novák',
    authorRole: 'Soukromý investor',
    location: 'Liberec',
    projectType: 'zaklady',
    rating: 5,
    comment:
      'Potřebovali jsme rychle připravit základy ve svažitém terénu. Přijeli přesně v domluvený den, veškeré výškové úrovně si hlídali laserem a po odvozu zeminy nechali příjezd čistý. Betonáři nás pak pochválili za rovinnost podkladu.',
    completedDate: 'Podzim 2025',
    approved: true,
    isDefault: true,
  },
  {
    id: 'rev_dvorakova',
    authorName: 'Lenka Dvořáková',
    authorRole: 'Majitelka rodinného domu',
    location: 'Frýdlant',
    projectType: 'bazeny',
    rating: 5,
    comment:
      'Měli jsme obavy z průjezdu techniky kolem hotového plotu a dlažby. S minibagrem projeli bez jediného poškození, vykopali jámu na bazén a zároveň srovnali celou zadní zahradu do dvou pěkných teras.',
    completedDate: 'Léto 2025',
    approved: true,
    isDefault: true,
  },
  {
    id: 'rev_kral',
    authorName: 'Pavel Král',
    authorRole: 'Stavební dozor',
    location: 'Raspenava',
    projectType: 'inzenyrske-site',
    rating: 5,
    comment:
      'Oceňuji férovou komunikaci a dodržení rozpočtu. Výkopy pro vodu, kanalizaci a elektřinu včetně pískového lože a postupného hutnění proběhly bez zdržení přesně podle projektové dokumentace.',
    completedDate: 'Jaro 2026',
    approved: true,
    isDefault: true,
  },
  {
    id: 'rev_vesely',
    authorName: 'Martin Veselý',
    authorRole: 'Rekonstrukce chalupy',
    location: 'Hejnice',
    projectType: 'demolice',
    rating: 5,
    comment:
      'Od zbourání staré kůlny přes odvoz suti až po navážku štěrku pod novou garáž šlo všechno hladce přes jednu firmu. Nebylo třeba koordinovat zvlášť bagr a zvlášť dopravce.',
    completedDate: 'Podzim 2025',
    approved: true,
    isDefault: true,
  },
];
