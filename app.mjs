const STORAGE_KEYS = {
  state: "copyboy-apostilas-state-v1",
  config: "copyboy-apostilas-config-v1",
  configView: "copyboy-apostilas-config-view-v1",
  configSection: "copyboy-apostilas-config-section-v1",
};

const SESSION_KEYS = {
  configUnlocked: "graficalc-config-unlocked-v1",
  renderRecovery: "graficalc-render-recovery-v1",
};


const SHARED_API_PATH = "/api/shared-state";
const SHARED_SYNC_INTERVAL_MS = 20000;
const M2_LASER_CUT_FINISH_ID = "corte-lazer";
const INITIAL_BUDGET_ROWS = 2;

function raisePriceTenPercent(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return value;
  return Math.round(Math.round(value * 100) * 1.1 + Number.EPSILON) / 100;
}

function raiseConfiguredPricesTenPercent(config) {
  const priceKeys = new Set([
    "value", "total", "unitPrice", "price", "minimumPrice", "minimumOrderPrice",
    "minimumOrder", "minimumHalfMeter", "oneMeterTotal", "rate", "applicationRate",
    "rateUpTo3m", "rateAbove3m", "aboveFiveSheetsPerCut", "plainBadge", "roundWhite2mm",
  ]);
  const visit = (object, path = []) => {
    for (const [key, value] of Object.entries(object)) {
      if (value && typeof value === "object") visit(value, [...path, key]);
      else if (typeof value === "number" && (
        priceKeys.has(key)
        || (path[0] === "spiralPricing" && path.includes("rates"))
        || (path[0] === "resinPricing" && path.includes("pricingByMaterial") && /^tier\d+$/.test(key))
      )) object[key] = raisePriceTenPercent(value);
    }
  };
  visit(config);
  return config;
}

const OPTIONS = {
  apostilaProducts: ["Apostila", "Cardápio plastificado"],
  menuLaminationScopes: ["Todas as folhas", "Somente capas"],
  printTypes: ["Preto e branco", "Colorido jato de tinta", "Colorido laser"],
  sizes: ["A4", "A3", "A5", "A6"],
  colorPrintSizes: ["A4", "A3", "Tamanho personalizado"],
  printModes: ["Só frente", "Frente e verso"],
  finishing: ["Sem acabamento", "Encadernação espiral", "Encadernação wire-o", "Livreto"],
  coverTypes: ["Sem capa", "Colorida so frente", "Colorida frente e verso"],
  backCoverTypes: ["Sem contracapa", "Colorida so frente", "Colorida frente e verso"],
  coverPapers: ["Sulfite 75g", "Papel couche 170g", "Papel couche 250g", "Papel couche 300g"],
  colorPaperTypes: [
    "Sulfite 75g",
    "Offset 120g",
    "Couche 170g",
    "Offset 170g",
    "Reciclato 170g",
    "Couche 250g",
    "Offset 240g",
    "Reciclato 240g",
    "Couche 300g",
    "Metalizado branco",
    "Metalizado amarelo",
    "Ímã de geladeira",
    "Adesivo BOPP metalizado",
    "Adesivo vinil laser",
    "Adesivo papel",
  ],
  credentialMaterials: [
    "Couche 250g",
    "Couche 300g",
    "Offset 240g",
    "PS 1mm",
    "PS 2mm",
  ],
  credentialLamination: ["Sem laminação", "Com laminação"],
  readyProducts: [
    "Cordão de crachá liso",
    "Cordão estampado 20mm com jacaré",
    "Cordão estampado 20mm com mosquetão",
  ],
  businessCardProductions: ["Laser", "Offset"],
  businessCardPrintModes: ["Só frente", "Frente e verso"],
  businessCardExtraFinish: ["Sem acabamento adicional", "Com acabamento adicional"],
  flyerProductions: ["Laser", "Offset"],
  flyerPrintModes: ["Só frente", "Frente e verso"],
  flyerFolds: ["Sem dobra", "1 dobra", "2 dobras"],
  spiralOptions: ["Completa", "Sem capas plásticas"],
  calcModes: ["Independente", "Somar quantidades"],
  m2CalcModes: ["Independente", "Somar materiais iguais"],
  freeQuoteDiscountTypes: ["R$", "%"],
};

const SPECIAL_CUT_ONLY_PAPERS = ["Adesivo BOPP metalizado", "Adesivo vinil laser", "Adesivo papel"];
const APOSTILA_INNER_PAPERS = OPTIONS.colorPaperTypes.filter((paper) => paper !== "Ímã de geladeira" && !SPECIAL_CUT_ONLY_PAPERS.includes(paper));

const SPECIAL_CUT_PAPERS = [
  { key: "bopp-metalizado-a3", label: "Adesivo BOPP metalizado A3", size: "A3", papers: ["Adesivo BOPP metalizado"], values: [25, 18, 15, 16, 14, 12.5] },
  { key: "vinil-laser-a3", label: "Adesivo vinil laser branco/transparente A3", size: "A3", papers: ["Adesivo vinil laser"], values: [25, 17, 14, 13, 12, 11] },
  { key: "adesivo-papel-a3", label: "Adesivo papel A3", size: "A3", papers: ["Adesivo papel"], values: [20, 14, 13, 11, 10, 9.5] },
  { key: "papel-250-a3", label: "Couche 250g (305 x 457 mm) / Offset 240g (A3)", size: "A3", papers: ["Couche 250g", "Offset 240g"], values: [20, 14, 12, 10, 9, 8.5] },
  { key: "papel-300-a3", label: "Papel couche 300g (305 x 457 mm)", size: "A3", papers: ["Couche 300g"], values: [25, 15, 13, 12, 11, 10] },
  { key: "metalizado-a4", label: "Papel metalizado A4", size: "A4", papers: ["Metalizado branco", "Metalizado amarelo"], values: [20, 15, 13, 12, 11, 9] },
];
const SPECIAL_CUT_TIER_MINIMUMS = [1, 2, 6, 11, 31, 101];

function getSpecialCutPaper(paperType) {
  return SPECIAL_CUT_PAPERS.find((material) => material.papers.includes(paperType)) || null;
}

const BLOCK_CATALOG = Array.isArray(window.BLOCK_CATALOG) ? window.BLOCK_CATALOG : [];
const BLOCK_TAB_LABELS = {
  sulfite: "Blocos em papel sulfite 75g",
  autocopiativo: "Blocos em papel autocopiativo",
};

const M2_PRODUCTS = [
  {
    id: "adesivo-corte-especial",
    label: "Adesivo com corte especial",
    material: "Adesivo vinil branco",
    print: "Ecossolvente 4x0",
    finishing: "Corte especial",
    tiers: [
      { maxArea: 2, value: 90 },
      { maxArea: 4, value: 85 },
      { maxArea: 6, value: 75 },
      { maxArea: 10, value: 65 },
    ],
  },
  {
    id: "lona-bainha-ilhos",
    label: "Lona com bainha e ilhós",
    material: "Lona vinílica",
    print: "Ecossolvente 4x0",
    finishing: "Bainha e ilhós",
    tiers: [
      { maxArea: 2, value: 70 },
      { maxArea: 4, value: 65 },
      { maxArea: 6, value: 63 },
      { maxArea: 10, value: 60 },
      { maxArea: Infinity, value: 58 },
    ],
  },
  {
    id: "banner",
    label: "Banner",
    material: "Lona vinílica",
    print: "Ecossolvente 4x0",
    finishing: "Bastão de madeira e cordão",
    tiers: [
      { maxArea: 2, value: 70 },
      { maxArea: 4, value: 65 },
      { maxArea: 6, value: 63 },
      { maxArea: 10, value: 60 },
      { maxArea: Infinity, value: 58 },
    ],
  },
  {
    id: "adesivo-uv",
    label: "Rótulo UV",
    material: "Adesivo vinil branco",
    print: "UV 4x0",
    finishing: "Corte reto",
    tiers: [
      { maxArea: 2, value: 125 },
      { maxArea: 4, value: 115 },
      { maxArea: 6, value: 105 },
      { maxArea: 10, value: 100 },
      { maxArea: Infinity, value: 100 },
    ],
  },
  {
    id: "adesivo-uv-verniz",
    label: "Rótulo UV com branco/verniz",
    material: "BOPP branco",
    print: "UV 4x0 + branco/verniz",
    finishing: "Corte reto",
    tiers: [
      { maxArea: 2, value: 155 },
      { maxArea: 4, value: 145 },
      { maxArea: 6, value: 135 },
      { maxArea: 10, value: 128 },
      { maxArea: Infinity, value: 120 },
    ],
  },
  {
    id: "ps-2mm",
    label: "PS 2mm",
    material: "PS 2mm",
    print: "UV 4x0",
    finishing: "Laminação",
    tiers: [
      { maxArea: 1, value: 180 },
      { maxArea: 2, value: 174 },
      { maxArea: 4, value: 168 },
      { maxArea: 10, value: 162 },
      { maxArea: Infinity, value: 158 },
    ],
  },
  {
    id: "ps-1mm",
    label: "PS 1mm",
    material: "PS 1mm",
    print: "UV 4x0",
    finishing: "Laminação",
    tiers: [
      { maxArea: 1, value: 156 },
      { maxArea: 2, value: 144 },
      { maxArea: 4, value: 132 },
      { maxArea: 10, value: 126 },
      { maxArea: Infinity, value: 124 },
    ],
  },
].map((product) => ({ ...product, tiers: product.tiers.map((tier) => ({ ...tier, value: raisePriceTenPercent(tier.value) })) }));

const M2_CATALOG = [
  { id: "digital-cut", label: "Adesivo impressão digital com corte especial", configKey: "digitalCut", bleedMm: 2 },
  { id: "uv-cut", label: "Adesivo impressão UV com corte especial", configKey: "uvCut", bleedMm: 2 },
  { id: "uv-verniz", label: "Adesivo impressão UV com verniz ou tinta branca", configKey: "uvVerniz", bleedMm: 2 },
  { id: "flat-cut", label: "Adesivo corte reto/sem acabamento", configKey: "flatCut" },
  { id: "lona", label: "Lona", configKey: "lona" },
  { id: "banner", label: "Banner", configKey: "banner" },
  { id: "perfurado", label: "Adesivo perfurado", configKey: "perfurado" },
  { id: "ps1mm", label: "Chapa PS1mm", configKey: "ps1mm" },
  { id: "ps2mm", label: "Chapa PS 2mm", configKey: "ps2mm" },
];

const M2_PS_MEDIA = [
  { id: "chapa-ps-1mm", label: "Chapa PS 1mm" },
  { id: "chapa-ps-2mm", label: "Chapa PS 2mm" },
];

const DEFAULT_M2_MEDIA = [
  { id: "lona-brilho", label: "Lona brilho" },
  { id: "adesivo-branco-brilho", label: "Adesivo branco brilho" },
  { id: "adesivo-branco-fosco", label: "Adesivo branco fosco" },
  { id: "adesivo-blackout-brilho", label: "Adesivo blackout Brilho" },
  { id: "adesivo-transparente-brilho", label: "Adesivo transparente brilho" },
  { id: "adesivo-jateado", label: "Adesivo jateado" },
  ...M2_PS_MEDIA,
];

const DEFAULT_M2_DESCRIPTIONS = {
  "digital-cut": "Adesivo vinil com impressão digital",
  "flat-cut": "Adesivo vinil com impressão digital",
  lona: "Lona",
  perfurado: "Adesivo perfurado com impressão digital",
  "uv-cut": "Adesivo vinil com impressão UV",
  "uv-verniz": "Adesivo vinil com impressão UV",
  ps1mm: "Chapa de PS 1mm com impressão UV direto na chapa",
  ps2mm: "Chapa de PS 2mm com impressão UV direto na chapa",
};

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const POLASEAL_SIZES = [
  { id: "a4", label: "220 x 303 mm", width: 220, height: 303 },
  { id: "oficio", label: "223 x 336 mm", width: 223, height: 336 },
  { id: "a3", label: "303 x 426 mm", width: 303, height: 426 },
];
const COLOR_EXTRA_OPTIONS = {
  holes: ["Sem furo", "Furo 6mm", "Furo 4mm"],
  folds: ["Sem dobra", "1 dobra", "2 dobras"],
  lamination: [
    "Sem plastificação",
    "Com plastificação",
  ],
};
const A3_WIDTH_MM = 420;
const A3_HEIGHT_MM = 297;
const HEAVY_COUCHE_WIDTH_MM = 457;
const HEAVY_COUCHE_HEIGHT_MM = 305;
const HEAVY_COUCHE_SHEET_LABEL = "305 x 457 mm (12 x 18 pol.)";
const RESIN_MARGIN_MM = 3;

const RESIN_MATERIAL_LABELS = {
  white: "Adesivo branco",
  transparent: "Adesivo transparente",
  "holo-gold": "Adesivo holográfico dourado",
  "holo-silver": "Adesivo holográfico prateado",
};

const BUSINESS_CARD_CATALOG = [
  ...["Couche 300g", "Offset 240g", "Metalizado branco 250g"].map((label) => ({
    id: `laser-${label.toLowerCase().replaceAll(" ", "-")}`,
    label,
    production: "Laser",
    modes: {
      "Só frente": [
        { quantity: 100, total: 42.5 },
        { quantity: 200, total: 63 },
        { quantity: 300, total: 97 },
        { quantity: 400, total: 108 },
        { quantity: 500, total: 119 },
        { quantity: 1000, total: 206 },
      ],
      "Frente e verso": [
        { quantity: 100, total: 67 },
        { quantity: 200, total: 115 },
        { quantity: 300, total: 140 },
        { quantity: 400, total: 172 },
        { quantity: 500, total: 200 },
        { quantity: 1000, total: 345 },
      ],
    },
  })),
  {
    id: "offset-couche-300g-verniz-brilho-total-frente",
    label: "Couche 300g verniz brilho total frente",
    production: "Offset",
    modes: {
      "Só frente": [
        { quantity: 1000, total: 140 },
        { quantity: 2000, total: 266 },
        { quantity: 3000, total: 400 },
        { quantity: 5000, total: 505 },
      ],
      "Frente e verso": [
        { quantity: 1000, total: 167 },
        { quantity: 2000, total: 321 },
        { quantity: 3000, total: 483 },
        { quantity: 5000, total: 580 },
      ],
    },
  },
  {
    id: "offset-couche-250g-verniz-brilho-total-frente",
    label: "Couche 250g verniz brilho total frente",
    production: "Offset",
    modes: {
      "Só frente": [
        { quantity: 1000, total: 121 },
        { quantity: 2000, total: 231 },
        { quantity: 3000, total: 352 },
        { quantity: 5000, total: 480 },
      ],
      "Frente e verso": [
        { quantity: 1000, total: 145 },
        { quantity: 2000, total: 278 },
        { quantity: 3000, total: 424 },
        { quantity: 5000, total: 500 },
      ],
    },
  },
  {
    id: "offset-papel-supremo-300g",
    label: "Papel supremo 300g",
    production: "Offset",
    modes: {
      "Frente e verso": [
        { quantity: 1000, total: 231 },
        { quantity: 2000, total: 448 },
        { quantity: 3000, total: 519 },
        { quantity: 5000, total: 854 },
      ],
    },
  },
  {
    id: "offset-couche-300g-laminacao-fosca-verniz-localizado",
    label: "Couche 300g com laminação fosca e verniz localizado frente e verso",
    production: "Offset",
    modes: {
      "Frente e verso": [
        { quantity: 500, total: 212 },
        { quantity: 1000, total: 254 },
        { quantity: 2000, total: 496 },
        { quantity: 3000, total: 732 },
        { quantity: 5000, total: 902 },
      ],
    },
  },
  {
    id: "offset-couche-300g-laminacao-fosca-hotstamping",
    label: "Couche 300g com laminação fosca e hotstamping",
    production: "Offset",
    modes: {
      "Só frente": [
        { quantity: 500, total: 426 },
        { quantity: 1000, total: 603 },
      ],
      "Frente e verso": [
        { quantity: 500, total: 481 },
        { quantity: 1000, total: 654 },
      ],
    },
  },
].map((product) => ({
  ...product,
  modes: Object.fromEntries(Object.entries(product.modes).map(([mode, tiers]) => [
    mode, tiers.map((tier) => ({ ...tier, total: raisePriceTenPercent(tier.total) })),
  ])),
}));

const FLYER_CATALOG = [
  ...["Couche 120g", "Offset 120g"].flatMap((paper) => [
    { production: "Laser", paper, size: "10x7cm", modes: { "Só frente": [[500, 131], [1000, 235], [2000, 433], [5000, 1040]], "Frente e verso": [[500, 261], [1000, 450], [2000, 830], [5000, 1870]] } },
    { production: "Laser", paper, size: "10x14cm", modes: { "Só frente": [[200, 104], [500, 197], [1000, 362], [1500, 545], [2000, 709], [5000, 1573]], "Frente e verso": [[200, 205], [500, 393], [1000, 707], [1500, 1065], [2000, 1337], [5000, 2831]] } },
    { production: "Laser", paper, size: "14x20cm", modes: { "Só frente": [[100, 78], [200, 142], [300, 189], [500, 300], [750, 433], [1000, 591], [1500, 865], [2000, 1180], [3000, 1650]], "Frente e verso": [[100, 155], [200, 276], [300, 370], [500, 582], [750, 850], [1000, 1150], [1500, 1650], [2000, 2202], [3000, 3146]] } },
    { production: "Laser", paper, size: "9,5x20cm", modes: { "Só frente": [[200, 105], [500, 182], [750, 321], [1000, 432], [2000, 866], [3000, 1225], [5000, 2163]], "Frente e verso": [[200, 208], [500, 432], [750, 624], [1000, 840], [2000, 1644], [3000, 2508], [5000, 4152]] } },
    { production: "Laser", paper, size: "20x28,5cm", modes: { "Só frente": [[100, 138], [200, 268], [300, 398], [400, 519], [500, 657], [1000, 1297], [1500, 1947]], "Frente e verso": [[100, 288], [200, 514], [300, 796], [400, 1021], [500, 1297], [1000, 2561], [1500, 3875]] } },
  ]),
  { production: "Offset", paper: "Couche 90g", size: "10x14cm", modes: { "Só frente": [[2500, 290], [5000, 460], [10000, 684]], "Frente e verso": [[2500, 325], [5000, 470], [10000, 761]] } },
  { production: "Offset", paper: "Couche 90g", size: "14x20cm", modes: { "Só frente": [[2500, 455], [5000, 726], [10000, 1268]], "Frente e verso": [[2500, 510], [5000, 838], [10000, 1413]] } },
  { production: "Offset", paper: "Couche 90g", size: "20x28cm", modes: { "Só frente": [[2500, 891], [5000, 1345], [10000, 2344]], "Frente e verso": [[2500, 956], [5000, 1549], [10000, 2617]] } },
  { production: "Offset", paper: "Couche 90g", size: "28x40cm", modes: { "Só frente": [[2500, 1653], [5000, 2490]], "Frente e verso": [[2500, 1742], [5000, 2871]] } },
  { production: "Offset", paper: "Couche 115g", size: "10x15cm", modes: { "Só frente": [[2500, 379], [5000, 467], [10000, 924]], "Frente e verso": [[2500, 445], [5000, 527], [10000, 976]] } },
  { production: "Offset", paper: "Couche 115g", size: "10x20cm", modes: { "Só frente": [[2500, 440], [5000, 697]], "Frente e verso": [[2500, 531], [5000, 784]] } },
  { production: "Offset", paper: "Couche 115g", size: "15x20cm", modes: { "Só frente": [[2500, 597], [5000, 840], [10000, 1715]], "Frente e verso": [[2500, 702], [5000, 924], [10000, 1806]] } },
  { production: "Offset", paper: "Couche 115g", size: "20x30cm", modes: { "Só frente": [[2500, 1101], [5000, 1719], [10000, 3180]], "Frente e verso": [[2500, 1297], [5000, 1806], [10000, 3591]] } },
  { production: "Offset", paper: "Couche 115g", size: "30x40cm", modes: { "Só frente": [[2500, 2029], [5000, 3180]], "Frente e verso": [[2500, 2396], [5000, 3591]] } },
  { production: "Offset", paper: "Couche 150g", size: "10x15cm", modes: { "Só frente": [[2500, 440], [5000, 796], [10000, 1475]], "Frente e verso": [[2500, 458], [5000, 808], [10000, 1497]] } },
  { production: "Offset", paper: "Couche 150g", size: "10,5x21cm", modes: { "Só frente": [[2500, 796], [5000, 1475]], "Frente e verso": [[2500, 808], [5000, 1497]] } },
  { production: "Offset", paper: "Couche 150g", size: "15x21cm", modes: { "Só frente": [[2500, 796], [5000, 1475], [10000, 2484]], "Frente e verso": [[2500, 808], [5000, 1376], [10000, 2771]] } },
  { production: "Offset", paper: "Couche 150g", size: "20x29,7cm", modes: { "Só frente": [[2500, 1475], [5000, 2732], [10000, 5412]], "Frente e verso": [[2500, 1497], [5000, 2771], [10000, 5490]] } },
].map((item, index) => ({
  id: `flyer-${index + 1}`,
  ...item,
  modes: Object.fromEntries(Object.entries(item.modes).map(([mode, tiers]) => [
    mode,
    tiers.map(([quantity, total]) => ({ quantity, total: raisePriceTenPercent(total) })),
  ])),
}));

function createCatalogPricing(catalog) {
  return Object.fromEntries(catalog.map((product) => [
    product.id,
    Object.fromEntries(Object.entries(product.modes).map(([mode, tiers]) => [
      mode,
      Object.fromEntries(tiers.map((tier) => [tier.quantity, tier.total])),
    ])),
  ]));
}

function mergeCatalogPricing(defaultPricing, savedPricing) {
  const merged = deepClone(defaultPricing);
  if (!savedPricing || typeof savedPricing !== "object") return merged;
  for (const [productId, modes] of Object.entries(merged)) {
    for (const [mode, quantities] of Object.entries(modes)) {
      for (const quantity of Object.keys(quantities)) {
        const saved = savedPricing?.[productId]?.[mode]?.[quantity];
        if (saved !== "" && saved !== null && Number.isFinite(Number(saved)) && Number(saved) >= 0) {
          quantities[quantity] = Math.round(Number(saved) * 100) / 100;
        }
      }
    }
  }
  return merged;
}

function getCatalogTier(item, printMode, quantity, pricing) {
  const tier = item?.modes?.[printMode]?.find((entry) => entry.quantity === quantity);
  if (!tier) return null;
  return { ...tier, total: pricing?.[item.id]?.[printMode]?.[quantity] ?? tier.total };
}

const REMOVED_PROMOTIONAL_WIND_BANNER_ID = "Windbanner promocional 1,20m - tecido e haste";

const READY_PRODUCT_CATALOG = [
  {
    id: "Cordão de crachá liso",
    label: "Cordão de crachá liso",
    category: "Cordões",
    pricingMode: "plainBadge",
  },
  {
    id: "Cordão estampado 20mm com jacaré",
    label: "Cordão estampado 20mm com jacaré",
    category: "Cordões",
    pricingMode: "printedBadge",
  },
  {
    id: "Cordão estampado 20mm com mosquetão",
    label: "Cordão estampado 20mm com mosquetão",
    category: "Cordões",
    pricingMode: "printedBadge",
  },
  {
    id: "Crachá PVC 4x0",
    label: "Crachá PVC 4x0",
    category: "Crachás",
    pricingMode: "tieredUnit",
    tiers: [
      { min: 1, value: 12.1, label: "01 un" },
      { min: 6, value: 11, label: "Acima de 05" },
      { min: 11, value: 9.9, label: "Acima de 10" },
      { min: 21, value: 8.8, label: "Acima de 20" },
    ],
  },
  {
    id: "Crachá PVC 4x1",
    label: "Crachá PVC 4x1",
    category: "Crachás",
    pricingMode: "tieredUnit",
    tiers: [
      { min: 1, value: 13.2, label: "01 un" },
      { min: 6, value: 11.1, label: "Acima de 05" },
      { min: 11, value: 10.5, label: "Acima de 10" },
      { min: 21, value: 9.35, label: "Acima de 20" },
    ],
  },
  {
    id: "Crachá PVC 4x4",
    label: "Crachá PVC 4x4",
    category: "Crachás",
    pricingMode: "tieredUnit",
    tiers: [
      { min: 1, value: 16, label: "01 un" },
      { min: 6, value: 14.3, label: "Acima de 05" },
      { min: 11, value: 13.2, label: "Acima de 10" },
      { min: 21, value: 12.7, label: "Acima de 20" },
    ],
  },
  {
    id: "Caneca de cerâmica",
    label: "Caneca de cerâmica",
    category: "Canecas",
    pricingMode: "tieredUnit",
    tiers: [
      { min: 1, value: 35, label: "1 un" },
      { min: 2, value: 27.5, label: "2 un ou mais" },
    ],
  },
  {
    id: "Caneca de vidro",
    label: "Caneca de vidro",
    category: "Canecas",
    pricingMode: "tieredUnit",
    tiers: [
      { min: 1, value: 40, label: "1 un" },
      { min: 2, value: 32.5, label: "2 un ou mais" },
    ],
  },
  {
    id: "Windbanner 3x0,75m completo com base de concreto",
    label: "Windbanner 3x0,75m completo com base de concreto",
    category: "Windbanner",
    unitPrice: 190,
  },
  {
    id: "Windbanner 2x0,75m completo com base de concreto",
    label: "Windbanner 2x0,75m completo com base de concreto",
    category: "Windbanner",
    unitPrice: 170,
  },
  {
    id: "Windbanner 3x0,75m completo com base de plástico",
    label: "Windbanner 3x0,75m completo com base de plástico",
    category: "Windbanner",
    unitPrice: 205,
  },
  {
    id: "Windbanner 2x0,75m completo com base de plástico",
    label: "Windbanner 2x0,75m completo com base de plástico",
    category: "Windbanner",
    unitPrice: 190,
  },
  {
    id: "Wind banner promocional 2m",
    label: "Wind Banner Promocional 2,00m",
    category: "Windbanner promocional",
    unitPrice: 150,
    quoteDescription: "tecido promocional, mais fino, base de concreto, haste em alumínio",
  },
  {
    id: "Windbanner promocional 1,20m - somente tecido",
    label: "Wind Banner Promocional 1,50m - somente tecido",
    category: "Windbanner promocional",
    pricingMode: "tieredUnit",
    minQuantity: 5,
    quoteDescription: "tecido promocional, mais fino",
    tiers: [
      { min: 5, value: 60, label: "De 5 a 10" },
      { min: 11, value: 55, label: "Acima de 10" },
    ],
  },
  {
    id: "Windbanner promocional 1,20m - tecido, haste e base",
    label: "Wind Banner Promocional 1,50m",
    category: "Windbanner promocional",
    pricingMode: "tieredUnit",
    minQuantity: 1,
    quoteDescription: "tecido promocional, mais fino, base de concreto, haste em alumínio",
    tiers: [
      { min: 1, value: 95, label: "1 a 2 unidades" },
      { min: 3, value: 92, label: "3 a 9 unidades" },
      { min: 10, value: 85, label: "10 unidades ou mais" },
    ],
  },
  {
    id: "Base de concreto grande para windbanner",
    label: "Base de concreto grande para windbanner",
    category: "Windbanner",
    unitPrice: 30,
  },
  {
    id: "Base de concreto pequena para windbanner",
    label: "Base de concreto pequena para windbanner",
    category: "Windbanner",
    unitPrice: 25,
  },
  {
    id: "Ferro para windbanner",
    label: "Ferro para windbanner",
    category: "Windbanner",
    unitPrice: 66,
  },
  {
    id: "Só tecido windbanner 3x0,75m",
    label: "Só tecido windbanner 3x0,75m",
    category: "Windbanner",
    unitPrice: 130,
  },
  {
    id: "Só tecido windbanner 2x0,75m",
    label: "Só tecido windbanner 2x0,75m",
    category: "Windbanner",
    unitPrice: 160,
  },
  {
    id: "Base de plástico para windbanner",
    label: "Base de plástico para windbanner",
    category: "Windbanner",
    unitPrice: 55,
  },
  {
    id: "P10 | Área 10x27mm",
    label: "P10 | Área 10x27mm",
    category: "Carimbos automáticos",
    unitPrice: 39,
  },
  {
    id: "P20 | Área 38x14mm",
    label: "P20 | Área 38x14mm",
    category: "Carimbos automáticos",
    unitPrice: 40,
  },
  {
    id: "P30 | Área 47x18mm",
    label: "P30 | Área 47x18mm",
    category: "Carimbos automáticos",
    unitPrice: 45,
  },
  {
    id: "P40 | Área 58x22mm",
    label: "P40 | Área 58x22mm",
    category: "Carimbos automáticos",
    unitPrice: 49,
  },
  {
    id: "P15 | Área 69x10mm",
    label: "P15 | Área 69x10mm",
    category: "Carimbos automáticos",
    unitPrice: 63,
  },
  {
    id: "P25 | Área 75x15mm",
    label: "P25 | Área 75x15mm",
    category: "Carimbos automáticos",
    unitPrice: 63,
  },
  {
    id: "P60 | Área 60x40mm",
    label: "P60 | Área 60x40mm",
    category: "Carimbos automáticos",
    unitPrice: 83.6,
  },
  {
    id: "P50 | Área 75x37mm",
    label: "P50 | Área 75x37mm",
    category: "Carimbos automáticos",
    unitPrice: 83.6,
  },
  {
    id: "Automático | Área 76x37mm",
    label: "Automático | Área 76x37mm",
    category: "Carimbos automáticos",
    unitPrice: 83.6,
  },
  {
    id: "Madeira | Área 65x40mm",
    label: "Madeira | Área 65x40mm",
    category: "Carimbos de madeira",
    unitPrice: 21.5,
  },
  {
    id: "Madeira | Área 70x25mm",
    label: "Madeira | Área 70x25mm",
    category: "Carimbos de madeira",
    unitPrice: 21.5,
  },
  {
    id: "Madeira | Área 70x15mm",
    label: "Madeira | Área 70x15mm",
    category: "Carimbos de madeira",
    unitPrice: 20,
  },
  {
    id: "Madeira | Área 70x6mm",
    label: "Madeira | Área 70x6mm",
    category: "Carimbos de madeira",
    unitPrice: 20,
  },
  {
    id: "Madeira | Área 50x20mm",
    label: "Madeira | Área 50x20mm",
    category: "Carimbos de madeira",
    unitPrice: 17.5,
  },
  {
    id: "Madeira | Área 50x15mm",
    label: "Madeira | Área 50x15mm",
    category: "Carimbos de madeira",
    unitPrice: 17.5,
  },
  {
    id: "Madeira | Área 30x6mm",
    label: "Madeira | Área 30x6mm",
    category: "Carimbos de madeira",
    unitPrice: 16.5,
  },
  {
    id: "Carimbo redondo 15mm",
    label: "Carimbo redondo 15mm",
    category: "Carimbos redondos",
    unitPrice: 19,
  },
  {
    id: "Carimbo redondo 20mm",
    label: "Carimbo redondo 20mm",
    category: "Carimbos redondos",
    unitPrice: 19,
  },
  {
    id: "Carimbo redondo 30mm",
    label: "Carimbo redondo 30mm",
    category: "Carimbos redondos",
    unitPrice: 20,
  },
  {
    id: "Carimbo redondo 35mm",
    label: "Carimbo redondo 35mm",
    category: "Carimbos redondos",
    unitPrice: 20,
  },
  {
    id: "Carimbo redondo 45mm",
    label: "Carimbo redondo 45mm",
    category: "Carimbos redondos",
    unitPrice: 23,
  },
  {
    id: "Carimbo redondo 50mm",
    label: "Carimbo redondo 50mm",
    category: "Carimbos redondos",
    unitPrice: 23,
  },
  {
    id: "Carimbo redondo 55mm",
    label: "Carimbo redondo 55mm",
    category: "Carimbos redondos",
    unitPrice: 23,
  },
  {
    id: "Só película",
    label: "Só película",
    category: "Acessórios de carimbo",
    unitPrice: 13.5,
  },
  {
    id: "Almofada",
    label: "Almofada",
    category: "Acessórios de carimbo",
    unitPrice: 21,
  },
  {
    id: "Tinta",
    label: "Tinta",
    category: "Acessórios de carimbo",
    unitPrice: 16,
  },
];

function createDefaultReadyProductPricing() {
  return Object.fromEntries(
    READY_PRODUCT_CATALOG
      .filter((product) => product.pricingMode !== "plainBadge" && product.pricingMode !== "printedBadge")
      .map((product) => [product.id, {
        unitPrice: Number.isFinite(Number(product.unitPrice)) ? Number(product.unitPrice) : 0,
        minQuantity: toWholeNumber(product.minQuantity),
        quoteDescription: product.quoteDescription || "",
        tiers: Array.isArray(product.tiers) ? deepClone(product.tiers) : [],
      }])
  );
}

function createDefaultLinearMeterPricing() {
  return {
    dtfTextile: {
      widthLabel: "58 cm",
      variants: [
        { id: "2-dias", label: "Até 2 dias úteis", minimumOrder: 15, tiers: [{ upTo: 0.5, rate: 60, applicationRate: 0 }, { upTo: 1, rate: 50, applicationRate: 0 }, { upTo: 3, rate: 40, applicationRate: 0 }, { upTo: null, rate: 35, applicationRate: 0 }] },
        { id: "amanha", label: "Necessito pra amanhã", minimumOrder: 20, tiers: [{ upTo: 0.5, rate: 90, applicationRate: 0 }, { upTo: 1, rate: 70, applicationRate: 0 }, { upTo: 3, rate: 55, applicationRate: 0 }, { upTo: null, rate: 50, applicationRate: 0 }] },
        { id: "hoje", label: "Necessito pra hoje", minimumOrder: 40, tiers: [{ upTo: 0.5, rate: 110, applicationRate: 0 }, { upTo: 1, rate: 100, applicationRate: 0 }, { upTo: 3, rate: 90, applicationRate: 0 }, { upTo: null, rate: 85, applicationRate: 0 }] },
      ],
    },
    dtfUv: {
      widthLabel: "28 cm",
      variants: [
        { id: "padrao", label: "Tabela padrão", minimumHalfMeter: 65, oneMeterTotal: 80, rateUpTo3m: 75, rateAbove3m: 65 },
        { id: "urgente", label: "Tabela urgente", minimumHalfMeter: 110, oneMeterTotal: 170, rateUpTo3m: 165, rateAbove3m: 100 },
      ],
    },
    products: {
      canvas: { rate: 110, minimumOrder: 45 },
      "magneto-automotivo": { rate: 164, minimumOrder: 55, widthLabel: "60 cm" },
      "tecido-microfibra-extra": { rateUpTo3m: 71.5, rateAbove3m: 60.5, minimumOrder: 25 },
      "papel-glossy": { rate: 90, minimumOrder: 32 },
      "couche-210g": { rate: 39, minimumOrder: 39 },
      "couche-170g": { rate: 34, minimumOrder: 34 },
      "papel-65g": { rate: 34, minimumOrder: 34 },
    },
  };
}

const DEFAULT_SERVICE_ORDER_TEMPLATE = {
  title: "Ordem de Serviço",
  continuation: "Continuação",
  attendance: "Atendimento:",
  finishing: "Acabamento:",
  number: "Nº",
  client: "Cliente:",
  phone: "Fone:",
  taxId: "CNPJ/CPF:",
  date: "Data:",
  delivery: "Entrega:",
  hours: "Horas:",
  employee: "Funcionário:",
  materials: "Descrição dos materiais:",
  notes: "Observação:",
  total: "total",
  paid: "pago",
  balance: "falta pagar",
  notice: "Confirmo ter conferido todo o pedido retirado na presente data. Não obstante, abdico o direito de reclamações quanto à cor, tamanho, quantidade ou quaisquer outros possíveis motivos para solicitação de re-produção após a retirada deste material.",
  signatureName: "Nome:",
  signature: "Ass:",
  signatureDate: "Data:",
};

function normalizeServiceOrderTemplate(candidate) {
  const template = { ...DEFAULT_SERVICE_ORDER_TEMPLATE };
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return template;
  for (const key of Object.keys(template)) {
    if (typeof candidate[key] === "string") template[key] = repairBrokenText(candidate[key]).slice(0, key === "notice" ? 380 : 80);
  }
  return template;
}

function createDefaultConfig() {
  const config = raiseConfiguredPricesTenPercent({
    printPricing: {
      blackWhite: [
        { min: 1, value: 2.0, mode: "fixed" },
        { min: 2, value: 3.0, mode: "fixed" },
        { min: 3, value: 1.0, mode: "unit" },
        { min: 6, value: 0.6, mode: "unit" },
        { min: 11, value: 0.3, mode: "unit" },
        { min: 51, value: 0.2, mode: "unit" },
        { min: 100, value: 0.18, mode: "unit" },
        { min: 1000, value: 0.13, mode: "unit" },
        { min: 10000, value: 0.12, mode: "unit" },
      ],
      blackWhiteA3: [
        { min: 1, value: 2.5, label: "1 unidade" },
        { min: 2, value: 1.8, label: "2 a 10" },
        { min: 11, value: 0.8, label: "11 a 50" },
        { min: 51, value: 0.55, label: "51 a 100" },
        { min: 101, value: 0.5, label: "101 a 200" },
        { min: 201, value: 0.45, label: "Acima de 200" },
      ],
      inkjet: [
        { min: 1, value: 2.0, label: "1 a 10" },
        { min: 11, value: 1.5, label: "11 a 20" },
        { min: 21, value: 1.0, label: "21 a 50" },
        { min: 51, value: 0.6, label: "51 a 99" },
        { min: 100, value: 0.4, label: "100 a 500" },
        { min: 501, value: 0.3, label: "501 a 1000" },
        { min: 1001, value: 0.25, label: "1001 a 5000" },
        { min: 5001, value: 0.2, label: "Acima de 5000" },
      ],
      laser: [
        { min: 1, value: 4.0, label: "1 a 5" },
        { min: 6, value: 3.5, label: "6 a 10" },
        { min: 11, value: 2.0, label: "11 a 50" },
        { min: 51, value: 1.9, label: "51 a 100" },
        { min: 101, value: 1.75, label: "101 a 300" },
        { min: 301, value: 1.5, label: "Acima de 300" },
      ],
    },
    coverPricing: {
      "Sulfite 75g": [
        { min: 1, value: 4.0, label: "1 a 5" },
        { min: 6, value: 3.5, label: "6 a 10" },
        { min: 11, value: 2.0, label: "11 a 50" },
        { min: 51, value: 1.9, label: "51 a 100" },
        { min: 101, value: 1.75, label: "101 a 300" },
        { min: 301, value: 1.5, label: "Acima de 300" },
      ],
      "Papel couche 170g": [
        { min: 1, value: 5.0, label: "1 a 5" },
        { min: 6, value: 4.0, label: "6 a 10" },
        { min: 11, value: 2.75, label: "11 a 50" },
        { min: 51, value: 2.4, label: "51 a 100" },
        { min: 101, value: 2.2, label: "101 a 300" },
        { min: 301, value: 2.0, label: "Acima de 300" },
      ],
      "Papel couche 250g": [
        { min: 1, value: 5.0, label: "1 a 5" },
        { min: 6, value: 4.0, label: "6 a 10" },
        { min: 11, value: 3.2, label: "11 a 50" },
        { min: 51, value: 2.85, label: "51 a 100" },
        { min: 101, value: 2.75, label: "101 a 300" },
        { min: 301, value: 2.45, label: "Acima de 300" },
      ],
      "Papel couche 300g": [
        { min: 1, value: 9.0, label: "1 a 5" },
        { min: 6, value: 8.0, label: "6 a 10" },
        { min: 11, value: 5.05, label: "11 a 50" },
        { min: 51, value: 4.9, label: "51 a 100" },
        { min: 101, value: 4.4, label: "101 a 300" },
        { min: 301, value: 4.4, label: "Acima de 300 (assumido)" },
      ],
    },
    spiralPricing: [
      { maxSheets: 50, rates: { "1": 4.5, "21": 3.8, "51": 3.7, "101": 3.3 } },
      { maxSheets: 100, rates: { "1": 5.0, "21": 4.3, "51": 4.2, "101": 3.8 } },
      { maxSheets: 200, rates: { "1": 8.2, "21": 6.3, "51": 5.9, "101": 5.7 } },
      { maxSheets: 300, rates: { "1": 18.0, "21": 18.0, "51": 18.0, "101": 18.0 } },
      { maxSheets: 500, rates: { "1": 30.0, "21": 30.0, "51": 30.0, "101": 30.0 } },
    ],
    bookletPricing: [
      { min: 1, value: 2.0, label: "Ate 10" },
      { min: 11, value: 1.5, label: "10 a 20" },
      { min: 21, value: 0.5, label: "Acima de 21" },
    ],
    colorPrintPricing: {
      "Sulfite 75g": [
        { min: 1, value: 4.0, label: "1 a 5" },
        { min: 6, value: 3.5, label: "6 a 10" },
        { min: 11, value: 2.0, label: "11 a 50" },
        { min: 51, value: 1.9, label: "51 a 100" },
        { min: 101, value: 1.75, label: "101 a 300" },
        { min: 301, value: 1.5, label: "Acima de 300" },
      ],
      "Offset 120g": [
        { min: 1, value: 5.0, label: "1 a 5" },
        { min: 6, value: 4.0, label: "6 a 10" },
        { min: 11, value: 2.45, label: "11 a 50" },
        { min: 51, value: 2.3, label: "51 a 100" },
        { min: 101, value: 2.2, label: "101 a 300" },
        { min: 301, value: 1.95, label: "Acima de 300" },
      ],
      "170g": [
        { min: 1, value: 5.0, label: "1 a 5" },
        { min: 6, value: 4.0, label: "6 a 10" },
        { min: 11, value: 2.75, label: "11 a 50" },
        { min: 51, value: 2.4, label: "51 a 100" },
        { min: 101, value: 2.2, label: "101 a 300" },
        { min: 301, value: 2.0, label: "Acima de 300" },
      ],
      "250g": [
        { min: 1, value: 5.0, label: "1 a 5" },
        { min: 6, value: 4.0, label: "6 a 10" },
        { min: 11, value: 3.2, label: "11 a 50" },
        { min: 51, value: 2.85, label: "51 a 100" },
        { min: 101, value: 2.75, label: "101 a 300" },
        { min: 301, value: 2.45, label: "Acima de 300" },
      ],
      "300g": [
        { min: 1, value: 9.0, label: "1 a 5" },
        { min: 6, value: 8.0, label: "6 a 10" },
        { min: 11, value: 5.05, label: "11 a 50" },
        { min: 51, value: 4.9, label: "51 a 100" },
        { min: 101, value: 4.4, label: "101 a 300" },
        { min: 301, value: 4.4, label: "Acima de 300 (assumido)" },
      ],
    },
    colorPrintPricingA3: {
      "Sulfite 75g": [
        { min: 1, value: 7.0, label: "1 a 5" },
        { min: 6, value: 5.0, label: "6 a 10" },
        { min: 11, value: 3.95, label: "11 a 50" },
        { min: 51, value: 3.75, label: "51 a 100" },
        { min: 101, value: 3.5, label: "101 a 300" },
        { min: 301, value: 3.05, label: "Acima de 300" },
      ],
      "Offset 120g": [
        { min: 1, value: 8.0, label: "1 a 5" },
        { min: 6, value: 7.0, label: "6 a 10" },
        { min: 11, value: 4.8, label: "11 a 50" },
        { min: 51, value: 4.55, label: "51 a 100" },
        { min: 101, value: 4.15, label: "101 a 300" },
        { min: 301, value: 3.75, label: "Acima de 300" },
      ],
      "170g": [
        { min: 1, value: 8.0, label: "1 a 5" },
        { min: 6, value: 7.0, label: "6 a 10" },
        { min: 11, value: 5.5, label: "11 a 30" },
        { min: 31, value: 4.8, label: "31 a 100" },
        { min: 101, value: 4.4, label: "101 a 300" },
        { min: 301, value: 3.95, label: "Acima de 300" },
      ],
      "250g": [
        { min: 1, value: 8.0, label: "1 a 5" },
        { min: 6, value: 7.0, label: "6 a 10" },
        { min: 11, value: 5.95, label: "11 a 30" },
        { min: 31, value: 5.4, label: "31 a 100" },
        { min: 101, value: 5.15, label: "101 a 300" },
        { min: 301, value: 4.8, label: "Acima de 300" },
      ],
      "300g": [
        { min: 1, value: 14.0, label: "1 a 5" },
        { min: 6, value: 13.0, label: "6 a 10" },
        { min: 11, value: 9.2, label: "11 a 30" },
        { min: 31, value: 8.55, label: "31 a 100" },
        { min: 101, value: 7.85, label: "101 a 300" },
      ],
    },
    colorPrintSheetArea: {
      widthMm: 210,
      heightMm: 297,
    },
    colorPrintExtras: {
      holes: [
        { min: 1, value: 10.0, label: "Até 100" },
        { min: 101, value: 3.0, label: "A cada 100" },
      ],
      folds: [
        { min: 1, value: 10.0, label: "Até 100" },
        { min: 101, value: 5.0, label: "A cada 100" },
      ],
      laminationWhole: {
        a4: [
          { min: 1, value: 4.65, label: "A4" },
          { min: 11, value: 4.10, label: "Acima de 10" },
          { min: 51, value: 3.85, label: "Acima de 50" },
          { min: 101, value: 3.70, label: "Acima de 100" },
        ],
        a3: [
          { min: 1, value: 10.40, label: "A3" },
          { min: 6, value: 8.70, label: "Acima de 5" },
          { min: 51, value: 8.10, label: "Acima de 50" },
        ],
      },
      laminationCombo: [
        { quantity: 2, total: 8.0, label: "02 por folha" },
        { quantity: 4, total: 10.0, label: "04 por folha" },
        { quantity: 6, total: 12.0, label: "06 por folha" },
        { quantity: 8, total: 14.0, label: "08 por folha" },
      ],
    },
    credentialLanyardPricing: {
      roundWhite2mm: 0.75,
      plainBadge: 2.75,
      printed: [
        { min: 1, value: 8.0, label: "Até 19" },
        { min: 20, value: 6.5, label: "20 a 29" },
        { min: 30, value: 5.0, label: "30 a 49" },
        { min: 50, value: 4.0, label: "50 ou mais" },
      ],
      printedPackages: [
        { quantity: 10, total: 80, label: "10 un" },
        { quantity: 20, total: 130, label: "20 un" },
        { quantity: 30, total: 150, label: "30 un" },
        { quantity: 40, total: 200, label: "40 un" },
        { quantity: 50, total: 200, label: "50 un" },
      ],
    },
    readyProductPricing: createDefaultReadyProductPricing(),
    customReadyProducts: [],
    cutPricing: {
      upToFiveSheets: [
        { minUp: 1, value: 2.0, label: "Ate 11 por folha" },
        { minUp: 12, value: 2.5, label: "Acima de 11 por folha" },
        { minUp: 21, value: 3.0, label: "Acima de 20 por folha" },
        { minUp: 51, value: 10.0, label: "Acima de 50 por folha" },
      ],
      aboveFiveSheetsPerCut: 1.0,
    },
    resinPricing: {
      minimumOrderPrice: 35,
      markupPercent: 0,
      pricingByMaterial: {
        standard: {
          tier1: 32,
          tier2: 30,
          tier5: 28,
          tier10: 24,
        },
        special: {
          tier1: 45,
          tier2: 40,
          tier5: 38,
          tier10: 35,
        },
      },
    },
    linearMeterPricing: createDefaultLinearMeterPricing(),
    m2Pricing: {
      digitalCut: [
        { min: 1, value: 30, label: "Valor minimo" },
        { min: 2, value: 90, label: "até 2 m²" },
        { min: 4, value: 85, label: "de 2 até 4 m²" },
        { min: 6, value: 80, label: "de 4 até 6 m²" },
        { min: 10, value: 75, label: "de 6 até 10 m²" },
        { min: 1000000, value: 65, label: "acima de 10 m²" },
      ],
      uvCut: [
        { min: 1, value: 30, label: "Valor minimo" },
        { min: 2, value: 125, label: "até 2 m²" },
        { min: 4, value: 115, label: "de 2 até 4 m²" },
        { min: 6, value: 110, label: "de 4 até 6 m²" },
        { min: 10, value: 105, label: "de 6 até 10 m²" },
        { min: 1000000, value: 100, label: "acima de 10 m²" },
      ],
      uvVerniz: [
        { min: 1, value: 30, label: "Valor minimo" },
        { min: 2, value: 155, label: "até 2 m²" },
        { min: 4, value: 145, label: "de 2 até 4 m²" },
        { min: 6, value: 140, label: "de 4 até 6 m²" },
        { min: 10, value: 135, label: "de 6 até 10 m²" },
        { min: 1000000, value: 130, label: "acima de 10 m²" },
      ],
      flatCut: [
        { min: 1, value: 30, label: "Valor minimo" },
        { min: 2, value: 70, label: "até 2 m²" },
        { min: 4, value: 65, label: "de 2 até 4 m²" },
        { min: 6, value: 63, label: "de 4 até 6 m²" },
        { min: 10, value: 60, label: "de 6 até 10 m²" },
        { min: 1000000, value: 58, label: "acima de 10 m²" },
      ],
      lona: [
        { min: 1, value: 30, label: "Valor mínimo" },
        { min: 2, value: 70, label: "até 2 m²" },
        { min: 4, value: 65, label: "de 2 até 4 m²" },
        { min: 6, value: 63, label: "de 4 até 6 m²" },
        { min: 10, value: 60, label: "de 6 até 10 m²" },
        { min: 1000000, value: 58, label: "acima de 10 m²" },
      ],
      banner: [
        { min: 1, value: 35, label: "Valor minimo" },
        { min: 2, value: 80, label: "até 2 m²" },
        { min: 4, value: 75, label: "de 2 até 4 m²" },
        { min: 6, value: 73, label: "de 4 até 6 m²" },
        { min: 10, value: 70, label: "de 6 até 10 m²" },
        { min: 1000000, value: 68, label: "acima de 10 m²" },
      ],
      perfurado: [
        { min: 1, value: 45, label: "Valor minimo" },
        { min: 5, value: 88, label: "de 1 até 5 m²" },
        { min: 1000000, value: 75, label: "acima de 5 m²" },
      ],
      ps1mm: [
        { min: 1, value: 39, label: "Valor minimo" },
        { min: 1, value: 176, label: "até 1 m²" },
        { min: 2, value: 164, label: "de 1 até 2 m²" },
        { min: 4, value: 152, label: "de 2 até 4 m²" },
        { min: 10, value: 146, label: "de 4 até 10 m²" },
        { min: 1000000, value: 144, label: "acima de 10 m²" },
      ],
      ps2mm: [
        { min: 1, value: 39, label: "Valor minimo" },
        { min: 1, value: 200, label: "até 1 m²" },
        { min: 2, value: 194, label: "de 1 até 2 m²" },
        { min: 4, value: 188, label: "de 2 até 4 m²" },
        { min: 10, value: 182, label: "de 4 até 10 m²" },
        { min: 1000000, value: 178, label: "acima de 10 m²" },
      ],
    },
    m2Finishes: [
      { id: "ilhós-simples", label: "Ilhós Simples", type: "eyelet", price: 0.9, spacingCm: 20 },
      { id: "ilhós-latão", label: "Ilhós Latão", type: "eyelet", price: 1.5, spacingCm: 20 },
      { id: "bainha-corda", label: "Bainha com corda", type: "perimeter", price: 5.0 },
      { id: "laminacao", label: "Laminação", type: "area", price: 25.0, minimumPrice: 10.0 },
      { id: "verniz-laka", label: "Verniz laka", type: "area", price: 5.0 },
      { id: M2_LASER_CUT_FINISH_ID, label: "Corte lazer", type: "area", price: 10.0 },
    ],
    m2Media: DEFAULT_M2_MEDIA.map((media) => ({ ...media })),
    m2MediaPsVersion: 1,
    catalogSections: [],
    spiralPlasticDiscount: 1.5,
    windbannerPromotionPricingVersion: 2,
  });
  config.businessCardPricing = createCatalogPricing(BUSINESS_CARD_CATALOG);
  config.flyerPricing = createCatalogPricing(FLYER_CATALOG);
  config.readyProductPricing["Wind banner promocional 2m"].unitPrice = 150;
  config.readyProductPricing["Windbanner promocional 1,20m - tecido, haste e base"].tiers = [
    { min: 1, value: 95, label: "1 a 2 unidades" },
    { min: 3, value: 92, label: "3 a 9 unidades" },
    { min: 10, value: 85, label: "10 unidades ou mais" },
  ];
  config.colorPrintPricing["Ímã de geladeira"] = [
    { min: 1, value: 17.6, label: "1 a 10 folhas" },
    { min: 11, value: 16, label: "Acima de 10 folhas" },
  ];
  config.colorSpecialCutPricing = Object.fromEntries(SPECIAL_CUT_PAPERS.map((material) => [
    material.key,
    material.values.map((value, index) => ({ min: SPECIAL_CUT_TIER_MINIMUMS[index], value })),
  ]));
  config.wireOPricing = {
    upTo100: 14.4,
    above10UpTo100: 12.65,
    from101To150: 19.8,
    from151To250: 29,
  };
  config.serviceOrderTemplate = normalizeServiceOrderTemplate();
  return config;
}

function createDefaultRow(index) {
  return {
    id: `row-${index + 1}`,
    description: "",
    productType: "Apostila",
    menuLaminationScope: "Todas as folhas",
    printType: "Preto e branco",
    innerPaper: "Sulfite 75g",
    size: "A4",
  printMode: "Só frente",
    finishing: "Sem acabamento",
    bindingGroup: "",
    quantity: 0,
    pages: 0,
    pagesPerSheet: 1,
    colorPages: 0,
    coverType: "Sem capa",
    coverPaper: "Sulfite 75g",
    backCoverType: "Sem contracapa",
    backCoverPaper: "Sulfite 75g",
    spiralOption: "Completa",
    artCreationFee: 0,
    discountType: "R$",
    discountValue: 0,
  };
}

function createDefaultColorPrintRow(index) {
  return {
    id: `color-row-${index + 1}`,
    description: "",
    widthMm: 0,
    heightMm: 0,
    size: "A4",
    bleedMm: 0,
    printMode: "Só frente",
    paperType: "Sulfite 75g",
    quantity: 0,
    cutPriceOverride: "",
    specialCut: false,
    holeOption: "Sem furo",
    foldOption: "Sem dobra",
    laminationOption: "Sem plastificação",
    polasealSize: "auto",
    artCreationFee: 0,
    discountType: "R$",
    discountValue: 0,
  };
}

function createDefaultM2Row(index) {
  return {
    id: `m2-row-${index + 1}`,
    productId: M2_CATALOG[0].id,
    mediaId: "",
    mediaLabel: "",
    description: DEFAULT_M2_DESCRIPTIONS[M2_CATALOG[0].id] || "",
    measureUnit: "cm",
    widthMm: 0,
    heightMm: 0,
    quantity: 0,
    finishIds: [],
    finishOverrides: {},
    extraCharge: 0,
    artCreationFee: 0,
    discountType: "R$",
    discountValue: 0,
  };
}

function createDefaultCredentialRow(index) {
  return {
    id: `credential-row-${index + 1}`,
    description: "",
    materialType: "Couche 250g",
    printMode: "Só frente",
    lamination: "Sem laminação",
    lanyardType: "none",
    widthCm: "",
    heightCm: "",
    quantity: "",
    artCreationFee: 0,
    discountType: "R$",
    discountValue: 0,
  };
}

function createDefaultReadyProductRow(index) {
  return {
    id: `ready-product-row-${index + 1}`,
    productType: READY_PRODUCT_CATALOG[0]?.id || "",
    description: "",
    quantity: 0,
    artCreationFee: 0,
    discountType: "R$",
    discountValue: 0,
  };
}

function createDefaultResinRow(index) {
  return {
    id: `resin-row-${index + 1}`,
    description: "Adesivo resinado",
    materialType: "white",
    widthMm: 0,
    heightMm: 0,
    quantity: 0,
    artCreationFee: 0,
    discountType: "R$",
    discountValue: 0,
  };
}

function createDefaultLinearMeterRow(index) {
  return {
    id: `linear-meter-row-${index + 1}`,
    productType: "dtf-textil",
    variantType: "2-dias",
    description: "",
    widthCm: 0,
    heightCm: 0,
    quantity: 0,
    linearMeters: 0,
    artCreationFee: 0,
    discountType: "R$",
    discountValue: 0,
  };
}

const LINEAR_METER_CATALOG = [
  {
    id: "dtf-textil",
    label: "DTF têxtil",
    widthLabel: "58 cm",
    variants: [
      {
        id: "2-dias",
        label: "Até 2 dias úteis",
        minimumOrder: 15,
        tiers: [
          { upTo: 0.5, rate: 60 },
          { upTo: 1, rate: 50 },
          { upTo: 3, rate: 40 },
          { upTo: Number.POSITIVE_INFINITY, rate: 35 },
        ],
      },
      {
        id: "amanha",
        label: "Necessito pra amanhã",
        minimumOrder: 20,
        tiers: [
          { upTo: 0.5, rate: 90 },
          { upTo: 1, rate: 70 },
          { upTo: 3, rate: 55 },
          { upTo: Number.POSITIVE_INFINITY, rate: 50 },
        ],
      },
      {
        id: "hoje",
        label: "Necessito pra hoje",
        minimumOrder: 40,
        tiers: [
          { upTo: 0.5, rate: 110 },
          { upTo: 1, rate: 100 },
          { upTo: 3, rate: 90 },
          { upTo: Number.POSITIVE_INFINITY, rate: 85 },
        ],
      },
    ],
  },
  {
    id: "dtf-uv",
    label: "DTF UV",
    widthLabel: "28 cm",
    variants: [
      {
        id: "padrao",
        label: "Tabela padrão",
        minimumHalfMeter: 65,
        oneMeterTotal: 80,
        rateUpTo3m: 75,
        rateAbove3m: 65,
      },
      {
        id: "urgente",
        label: "Tabela urgente",
        minimumHalfMeter: 110,
        oneMeterTotal: 170,
        rateUpTo3m: 165,
        rateAbove3m: 100,
      },
    ],
  },
  {
    id: "canvas",
    label: "Canvas",
    widthLabel: "1,24 m",
    rate: 110,
    minimumOrder: 45,
  },
  {
    id: "magneto-automotivo",
    label: "Magneto automotivo",
    widthLabel: "60 cm",
    rate: 164,
    minimumOrder: 55,
  },
  {
    id: "tecido-microfibra-extra",
    label: "Tecido microfibra extra 155g/m",
    widthLabel: "1,55 m",
    rateUpTo3m: 71.5,
    rateAbove3m: 60.5,
    minimumOrder: 25,
  },
  {
    id: "papel-glossy",
    label: "Papel glossy",
    widthLabel: "1,24 m",
    rate: 90,
    minimumOrder: 32,
  },
  {
    id: "couche-210g",
    label: "Couche 210g",
    widthLabel: "95 cm",
    rate: 39,
    minimumOrder: 39,
  },
  {
    id: "couche-170g",
    label: "Couche 170g",
    widthLabel: "95 cm",
    rate: 34,
    minimumOrder: 34,
  },
  {
    id: "papel-65g",
    label: "Papel 65g",
    widthLabel: "1,4 m",
    rate: 34,
    minimumOrder: 34,
  },
].map((product) => raiseConfiguredPricesTenPercent(product));

function createDefaultBusinessCardRow(index) {
  return {
    id: `business-card-row-${index + 1}`,
    description: "",
    productionType: "Laser",
    materialId: BUSINESS_CARD_CATALOG[0]?.id || "",
    printMode: "Só frente",
    quantity: 0,
    extraFinish: "Sem acabamento adicional",
    artCreationFee: 0,
    discountType: "R$",
    discountValue: 0,
  };
}

function createDefaultFlyerRow(index) {
  return {
    id: `flyer-row-${index + 1}`,
    description: "",
    productionType: "Laser",
    catalogId: FLYER_CATALOG[0]?.id || "",
    printMode: "Só frente",
    quantity: 0,
    foldType: "Sem dobra",
    artCreationFee: 0,
    discountType: "R$",
    discountValue: 0,
  };
}

function createDefaultFreeQuoteRow(index) {
  return {
    id: `free-quote-row-${index + 1}`,
    itemName: "",
    description: "",
    quantity: 1,
    unitValue: 0,
    totalValue: 0,
    priceMode: "unit",
  };
}

function calculateFreeQuotePricing(row) {
  const quantity = toWholeNumber(row.quantity);
  const priceMode = row.priceMode === "total" ? "total" : "unit";
  const unitValue = toMoneyNumber(row.unitValue);
  const totalValue = priceMode === "total"
    ? Math.round(toMoneyNumber(row.totalValue) * 100) / 100
    : Math.round(quantity * unitValue * 100) / 100;
  return {
    quantity,
    unitValue: priceMode === "total" ? (quantity > 0 ? totalValue / quantity : 0) : unitValue,
    totalValue,
    priceMode,
  };
}

function normalizeFreeQuoteRow(row, index) {
  const modern = Object.prototype.hasOwnProperty.call(row, "itemName");
  const legacySubtotal = toWholeNumber(row.quantity) * toMoneyNumber(row.unitValue) + toMoneyNumber(row.artCreationFee);
  const oldTotal = Object.prototype.hasOwnProperty.call(row, "value")
    ? toMoneyNumber(row.value)
    : calculateDiscount(legacySubtotal, row.discountType, row.discountValue).total;
  const hasCurrentPrice = modern && Object.prototype.hasOwnProperty.call(row, "unitValue");
  const pricing = calculateFreeQuotePricing({
    quantity: hasCurrentPrice ? row.quantity : 1,
    unitValue: hasCurrentPrice ? row.unitValue : oldTotal,
    totalValue: row.totalValue,
    priceMode: hasCurrentPrice && Object.prototype.hasOwnProperty.call(row, "totalValue") ? row.priceMode : "unit",
  });
  return {
    id: row.id || `free-quote-row-${index + 1}`,
    itemName: modern ? String(row.itemName || "") : String(row.description || ""),
    description: modern ? String(row.description || "") : "",
    ...pricing,
  };
}

function createDefaultBlockRow(index, tab = "sulfite") {
  const first = BLOCK_CATALOG.find((item) => item.tab === tab) || BLOCK_CATALOG[0] || {};
  return {
    id: `block-${tab}-row-${index + 1}`,
    description: "",
    format: first.format || "",
    vias: first.vias || 1,
    quantity: 0,
    artCreationFee: 0,
    discountType: "R$",
    discountValue: 0,
  };
}

function getDefaultM2Description(productId) {
  return DEFAULT_M2_DESCRIPTIONS[productId] || "";
}

function getM2RowDescription(row) {
  return (row.description || "").trim() || getDefaultM2Description(row.productId) || row.productLabel || "";
}

const CORELDRAW_TABS = Object.freeze({
  "m2": { label: "Cálculo de m²", list: "m2Items", rowAttr: "m2", factory: createDefaultM2Row },
  "metro-linear": { label: "Metro linear", list: "linearMeterItems", rowAttr: "linear-meter", factory: createDefaultLinearMeterRow },
  "impressos": { label: "Impressos coloridos", list: "colorPrintItems", rowAttr: "color", factory: createDefaultColorPrintRow },
  "credenciais": { label: "Credenciais", list: "credentialItems", rowAttr: "credential", factory: createDefaultCredentialRow },
  "resinados": { label: "Resinados", list: "resinItems", rowAttr: "resin", factory: createDefaultResinRow },
});

function parseCorelDrawHandoff(hash) {
  const prefix = "#corel?";
  if (typeof hash !== "string" || !hash.startsWith(prefix)) return null;
  if (hash.length > 240) throw new Error("Link do CorelDRAW inválido.");
  const query = new URLSearchParams(hash.slice(prefix.length));
  const fields = ["v", "tab", "w", "h", "q", "id"];
  if (Array.from(query.keys()).length !== fields.length || fields.some((field) => query.getAll(field).length !== 1)) {
    throw new Error("Link do CorelDRAW incompleto. Envie a arte de novo.");
  }
  const tab = query.get("tab");
  const id = query.get("id");
  if (query.get("v") !== "1" || !Object.hasOwn(CORELDRAW_TABS, tab) || !/^[a-f0-9]{32}$/i.test(id)) {
    throw new Error("Esta importação do CorelDRAW não é compatível.");
  }
  const measure = (key) => {
    const raw = query.get(key);
    const value = Number(raw);
    if (!/^[0-9]{1,6}(?:\.[0-9]{1,2})?$/.test(raw) || value < 0.01 || value > 100000) {
      throw new Error("Confira as medidas da arte no CorelDRAW e envie novamente.");
    }
    return value;
  };
  const rawQuantity = query.get("q");
  if (!/^[1-9][0-9]{0,5}$/.test(rawQuantity)) throw new Error("A quantidade precisa ser um inteiro entre 1 e 999.999.");
  return { tab, id: id.toLowerCase(), widthMm: measure("w"), heightMm: measure("h"), quantity: Number(rawQuantity) };
}

// Only untouched placeholders are safe to reuse. Preserve partial entries, custom
// selections, extras and previous Corel IDs (including cleared imported rows).
function corelIsUnusedRow(row, fallback) {
  if (!row || typeof row !== "object" || String(row.id).startsWith("corel-")) return false;
  const keys = new Set([...Object.keys(row), ...Object.keys(fallback)]);
  keys.delete("id");
  return [...keys].every((key) => {
    if (fallback[key] === "" && ["widthCm", "heightCm", "quantity"].includes(key)
        && /^0+(?:[.,]0+)?$/.test(String(row[key]).trim())) return true;
    return JSON.stringify(row[key]) === JSON.stringify(fallback[key]);
  });
}

function appendCorelDrawDraft(state, data) {
  const { list, factory, rowAttr } = CORELDRAW_TABS[data.tab];
  const rows = state[list];
  const id = `corel-${data.id}`;
  const existing = rows.findIndex((row) => row.id === id);
  if (existing !== -1) return { index: existing, rowAttr, added: false };
  const widthCm = Math.round(data.widthMm * 100) / 1000;
  const heightCm = Math.round(data.heightMm * 100) / 1000;
  // "widthMm" in Color and m² is a historical property name: it stores the UI unit (cm here).
  const geometry = {
    "m2": { measureUnit: "cm", widthMm: widthCm, heightMm: heightCm },
    "impressos": { size: "Tamanho personalizado", widthMm: widthCm, heightMm: heightCm },
    "metro-linear": { widthCm, heightCm, linearMeters: 0 },
    "credenciais": { widthCm: String(widthCm), heightCm: String(heightCm), quantity: String(data.quantity) },
    "resinados": { widthMm: data.widthMm, heightMm: data.heightMm },
  }[data.tab];
  const vacant = rows.findIndex((row, index) => corelIsUnusedRow(row, factory(index)));
  const index = vacant < 0 ? rows.length : vacant;
  rows[index] = { ...factory(index), id, quantity: data.quantity, ...geometry };
  return { index, rowAttr, added: true };
}

const COREL_BOOK_KEY = "copyboy-corel-drafts-v2";
const COREL_ID = /^[a-f0-9]{32}$/;
const COREL_BOOK_MAX = 100;
const COREL_RECEIPT_MAX = 3000;

function corelNewId() {
  return globalThis.crypto.randomUUID().replaceAll("-", "");
}

function corelDraftRecord(source, id = corelNewId()) {
  return { id, snapshot: createQuoteHistorySnapshot(source), quoteId: source.editingQuoteId || "", received: [], updatedAt: Date.now() };
}

function corelReadBook(raw) {
  if (!raw) return null;
  const data = JSON.parse(raw);
  if (data.version !== 2 || !COREL_ID.test(data.workspace) || !COREL_ID.test(data.active)
      || !Array.isArray(data.drafts) || !data.drafts.some((draft) => draft.id === data.active)) {
    throw new Error("Rascunhos locais indisponíveis. Nenhum dado foi substituído.");
  }
  return data;
}

function corelSaveDraftInBook(book, state) {
  const target = book.drafts.find((draft) => draft.id === book.active);
  const snap = createQuoteHistorySnapshot(state);
  const id = state.editingQuoteId || "";
  if (id !== target.quoteId || JSON.stringify(snap) !== JSON.stringify(target.snapshot)) {
    target.snapshot = snap;
    target.quoteId = id;
    target.updatedAt = Date.now();
  }
  return target;
}

function corelParseSpool(name, raw) {
  const match = /^envio-([a-f0-9]{32})\.txt$/.exec(name);
  if (!match || typeof raw !== "string" || raw.length > 600) throw new Error("Envio inválido.");
  const data = JSON.parse(raw);
  if (!data || !["current", "new"].includes(data.mode) || !COREL_ID.test(data.draft)
      || !COREL_ID.test(data.from) || typeof data.payload !== "string"
      || (data.mode === "current" && data.from !== data.draft)
      || (data.mode === "new" && data.from === data.draft)) throw new Error("Destino inválido.");
  const handoff = parseCorelDrawHandoff(data.payload);
  if (!handoff || handoff.id !== match[1]) throw new Error("Identificador inválido.");
  return { mode: data.mode, draft: data.draft, from: data.from, handoff };
}

function corelApplySpool(book, item) {
  let target = book.drafts.find((draft) => draft.id === item.draft);
  if (!target) {
    if (item.mode !== "new" || !book.drafts.some((draft) => draft.id === item.from)
        || book.drafts.length >= COREL_BOOK_MAX) return null;
    const blank = createDefaultState();
    blank.company = deepClone(book.drafts.find((draft) => draft.id === item.from).snapshot.company);
    target = corelDraftRecord(blank, item.draft);
    book.drafts.push(target);
    if (book.active === item.from) book.active = target.id;
  }
  if (target.received.includes(item.handoff.id)) return { target, added: false };
  if (target.received.length >= COREL_RECEIPT_MAX) return null;
  const rebuilt = mergeState(target.snapshot);
  const result = appendCorelDrawDraft(rebuilt, item.handoff);
  target.snapshot = createQuoteHistorySnapshot(rebuilt);
  target.received.push(item.handoff.id);
  target.updatedAt = Date.now();
  return { target, added: result.added };
}

const COREL_REVIEW_TOKEN = "graficalc-corel-review-token-v3";
function corelReviewCatalog(config) {
  const rows=[];
  const put=(tab,field,id,label=id,parent="")=>{
    if ([id,label].some(x=>typeof x!=="string" || !x.length || x.length>120 || /[\u0000-\u001f\u007f]/.test(x))) return;
    if (!rows.some(x=>x.tab===tab&&x.field===field&&x.id===id&&x.parent===parent)) rows.push({tab,field,id,label,parent});
  };
  for(const p of getM2Catalog(config)) put("m2","product",p.id,p.label);
  for(const m of (config.m2Media || DEFAULT_M2_MEDIA)) put("m2","media",m.id,m.label);
  for(const p of getLinearMeterCatalog(config)) {
    put("metro-linear","product",p.id,p.label);
    for(const m of p.variants||[]) put("metro-linear","media",m.id,m.label,p.id);
  }
  for(const m of OPTIONS.colorPaperTypes) put("impressos","media",m);
  for(const m of OPTIONS.credentialMaterials) put("credenciais","media",m);
  for(const [id,label] of Object.entries(RESIN_MATERIAL_LABELS)) put("resinados","media",id,label);
  return rows;
}
function corelReviewJob(item,catalog) {
  if (!item || !/^[a-f0-9]{32}$/.test(item.id || "")) throw new Error("Envio inválido.");
  const parsed = parseCorelDrawHandoff("#corel?" + new URLSearchParams({
    v:"1",tab:item.tab,w:item.w,h:item.h,q:item.q,id:item.id
  }));
  const get=(field,id,parent="")=>catalog.find(x=>x.tab===item.tab && x.field===field && x.id===id && x.parent===parent);
  const hasProduct = ["m2","metro-linear"].includes(item.tab);
  const product=get("product",item.product);
  const parent=item.tab==="metro-linear"?item.product:"";
  const hasMedia=catalog.some(x=>x.tab===item.tab&&x.field==="media"&&x.parent===parent);
  const media=get("media",item.media,parent);
  if ((hasProduct?!product:Boolean(item.product)) || (item.media?!media:(hasMedia&&item.tab!=="m2"))) {
    throw new Error("Produto ou mídia não estão mais no catálogo. Reenvie a peça com a opção atual.");
  }
  return {...parsed, product, media};
}
function corelReviewHasDraft(state) {
  const current=createQuoteHistorySnapshot(state);
  const blank=createQuoteHistorySnapshot(mergeState(createDefaultState()));
  delete current.company;
  delete blank.company;
  return Boolean(state.editingQuoteId) || JSON.stringify(current)!==JSON.stringify(blank);
}
function corelApplyReviewBatch(book,state,jobs,mode,config,newId) {
  if (!["current","new"].includes(mode) || !jobs.length) throw new Error("Selecione as medidas antes de continuar.");
  const next=deepClone(book);
  const seen=new Set(next.reviewReceipts || []);
  const items=jobs.filter(x=>!seen.has(x.id));
  if (!items.length) return {next,added:0,ids:jobs.map(x=>x.id)};
  // Validate every selection before touching the editor or writing the draft.
  const parsed=items.map(item=>corelReviewJob(item,corelReviewCatalog(config)));
  let target;
  if (mode==="new") {
    if (!COREL_ID.test(newId) || next.drafts.some(x=>x.id===newId)) throw new Error("Novo rascunho inválido.");
    const fresh=createDefaultState();
    fresh.company=deepClone(state.company);
    target=corelDraftRecord(fresh,newId);
    // Discard only the current local draft, never any saved quote or other draft.
    next.drafts=next.drafts.filter(draft=>draft.id!==next.active);
    next.active=newId;
    next.drafts.push(target);
  } else {
    target=corelSaveDraftInBook(next,state);
  }
  const rebuilt=mergeState(target.snapshot);
  let added=0;
  for(const data of parsed) {
    if(seen.has(data.id))continue;
    const result=appendCorelDrawDraft(rebuilt,data);
    if(result.added) {
      const row=rebuilt[CORELDRAW_TABS[data.tab].list][result.index];
      if(data.tab==="m2") {
        row.productId=data.product.id;
        row.description=getDefaultM2Description(row.productId);
        row.mediaId=data.media?.id||"";
        row.mediaLabel=data.media?.label||"";
      } else if(data.tab==="metro-linear") {
        row.productType=data.product.id;
        row.variantType=data.media?.id||"";
      } else if(data.tab==="impressos") row.paperType=data.media.id;
      else row.materialType=data.media.id;
      added++;
    }
    seen.add(data.id);
  }
  target.snapshot=createQuoteHistorySnapshot(rebuilt);
  target.updatedAt=Date.now();
  next.reviewReceipts=[...seen].slice(-2500);
  return {next,added,ids:jobs.map(x=>x.id)};
}

function createDefaultState() {
  return {
    budgetRowsVersion: 4,
    calcMode: "Independente",
    colorPrintCalcMode: "Independente",
    m2CalcMode: "Independente",
    linearMeterCalcMode: "Independente",
    presets: {
      productType: "Apostila",
      menuLaminationScope: "Todas as folhas",
      printType: "Preto e branco",
      innerPaper: "Sulfite 75g",
      size: "A4",
      printMode: "Só frente",
      pagesPerSheet: 1,
      finishing: "Sem acabamento",
      coverType: "Sem capa",
      coverPaper: "Sulfite 75g",
      backCoverType: "Sem contracapa",
      backCoverPaper: "Sulfite 75g",
      spiralOption: "Completa",
    },
    rows: Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultRow(index)),
    colorPrintItems: Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultColorPrintRow(index)),
    credentialItems: Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultCredentialRow(index)),
    readyProductItems: Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultReadyProductRow(index)),
    freeQuoteItems: Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultFreeQuoteRow(index)),
    m2Items: Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultM2Row(index)),
    resinItems: Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultResinRow(index)),
    linearMeterItems: Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultLinearMeterRow(index)),
    businessCardItems: Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultBusinessCardRow(index)),
    flyerItems: Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultFlyerRow(index)),
    blockItems: {
      sulfite: Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultBlockRow(index, "sulfite")),
      autocopiativo: Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultBlockRow(index, "autocopiativo")),
    },
    client: {
      id: "",
      name: "",
      contact: "",
      cnpj: "",
    },
    company: {
      name: "Copy Boy Copias e Servicos Ltda ME",
      cnpj: "04.516.832/0001-16",
      contact: "",
      address: "Rua Coronel Pedro Demoro, 1793 - Galeria Alecio - Estreito - Fpolis",
      logoDataUrl: "",
    },
    clients: [],
    quoteHistory: [],
    editingQuoteId: "",
    serviceOrders: [],
    paymentTerms: "",
    productionDeadline: "",
    quoteTotalVisibility: "show",
    quoteNotes: "",
    quoteDiscountType: "R$",
    quoteDiscountValue: 0,
    quoteUrgency: {
      scope: "all",
      selectedItemKeys: [],
      tomorrow: { type: "R$", value: 0 },
      today: { type: "R$", value: 0 },
    },
  };
}

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function createQuoteHistorySnapshot(state) {
  return deepClone({
    budgetRowsVersion: state.budgetRowsVersion,
    calcMode: state.calcMode,
    colorPrintCalcMode: state.colorPrintCalcMode,
    m2CalcMode: state.m2CalcMode,
    linearMeterCalcMode: state.linearMeterCalcMode,
    presets: state.presets,
    rows: state.rows,
    colorPrintItems: state.colorPrintItems,
    credentialItems: state.credentialItems,
    readyProductItems: state.readyProductItems,
    freeQuoteItems: state.freeQuoteItems,
    m2Items: state.m2Items,
    resinItems: state.resinItems,
    linearMeterItems: state.linearMeterItems,
    businessCardItems: state.businessCardItems,
    flyerItems: state.flyerItems,
    blockItems: state.blockItems,
    client: state.client,
    company: { ...state.company, logoDataUrl: "" },
    paymentTerms: state.paymentTerms,
    productionDeadline: state.productionDeadline,
    quoteTotalVisibility: state.quoteTotalVisibility,
    quoteNotes: state.quoteNotes,
    quoteDiscountType: state.quoteDiscountType,
    quoteDiscountValue: state.quoteDiscountValue,
    quoteUrgency: state.quoteUrgency,
  });
}

function getQuoteHistorySnapshot(item) {
  if (!item || typeof item !== "object") {
    return null;
  }
  if (item.snapshot && typeof item.snapshot === "object") {
    return item.snapshot;
  }
  if (item.fullState && typeof item.fullState === "object") {
    return item.fullState;
  }
  if (item.state && typeof item.state === "object") {
    return item.state;
  }
  return null;
}

function updateLinkedServiceOrderFromQuote(order, quote, clients, date) {
  const client = getQuoteClient(quote, clients);
  const snapshot = getQuoteHistorySnapshot(quote) || {};
  const snapshotClient = snapshot.client || {};
  Object.assign(order, {
    quoteTitle: quote.title || "Orçamento aprovado",
    clientId: quote.clientId || client?.id || "",
    clientName: quote.clientName || snapshotClient.name || client?.name || "",
    clientContact: String(snapshotClient.contact ?? client?.contact ?? ""),
    clientCnpj: String(snapshotClient.cnpj ?? client?.cnpj ?? ""),
    items: getQuoteHistoryItems(quote).map((item) => ({
      description: String(item.description || ""),
      detail: String(item.detail || ""),
      extraDetail: String(item.extraDetail || ""),
      total: toMoneyNumber(item.total),
    })),
    total: toMoneyNumber(quote.total),
    productionDeadline: String(snapshot.productionDeadline || ""),
    notes: String(snapshot.quoteNotes || ""),
    updatedAt: date.toISOString(),
  });
}

function saveQuoteHistoryRecord(state, record, { mode = "new", quoteId = "", now = new Date() } = {}) {
  const savedAt = now.toISOString();
  if (mode === "replace") {
    const index = state.quoteHistory.findIndex((item) => item.id === quoteId);
    if (index < 0) return null;
    const linkedOrder = state.serviceOrders.find((order) => order.quoteId === quoteId);
    if (linkedOrder && (!String(record.clientName || "").trim() || toMoneyNumber(record.total) < toMoneyNumber(linkedOrder.paidAmount))) return null;
    const previous = state.quoteHistory[index];
    const updated = {
      ...previous,
      ...record,
      id: previous.id,
      createdAt: previous.createdAt,
      status: previous.status,
      approvedAt: previous.approvedAt,
      updatedAt: savedAt,
    };
    state.quoteHistory[index] = updated;
    if (linkedOrder) updateLinkedServiceOrderFromQuote(linkedOrder, updated, state.clients, now);
    state.editingQuoteId = updated.id;
    return updated;
  }
  const created = {
    ...record,
    id: `quote-${now.getTime()}`,
    status: "Pendente",
    approvedAt: "",
    createdAt: savedAt,
  };
  state.quoteHistory.unshift(created);
  state.editingQuoteId = created.id;
  return created;
}

function normalizeQuoteStatus(value) {
  return value === "Aprovado" || value === "Recusado" ? value : "Pendente";
}

function normalizeClientMatchValue(value) {
  return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase().replace(/\s+/g, " ");
}

function filterServiceOrders(orders, { search = "", client = "", employee = "", status = "all" } = {}, teamMembers = []) {
  const searchTerm = normalizeClientMatchValue(search);
  const clientTerm = normalizeClientMatchValue(client);
  const employeeTerm = normalizeClientMatchValue(employee);
  const matchingMemberIds = new Set(employeeTerm
    ? teamMembers.filter((member) => normalizeClientMatchValue(member.name).includes(employeeTerm)).map((member) => member.id)
    : []);
  return orders.filter((order) => {
    if (status !== "all" && normalizeServiceOrderStatus(order.status) !== status) return false;
    if (clientTerm && !normalizeClientMatchValue(order.clientName).includes(clientTerm)) return false;
    if (employeeTerm && !normalizeClientMatchValue(order.employeeName).includes(employeeTerm) && !matchingMemberIds.has(order.assignedMemberId)) return false;
    const searchable = `${order.number} ${order.clientName} ${order.employeeName} ${order.quoteTitle} ${(order.items || []).map((item) => `${item.description} ${item.detail}`).join(" ")}`;
    return normalizeClientMatchValue(searchable).includes(searchTerm);
  });
}

function findUniqueClientMatch(clients, clientData) {
  const cnpj = String(clientData?.cnpj || "").replace(/\D/g, "");
  const name = normalizeClientMatchValue(clientData?.name);
  const candidates = cnpj.length >= 11
    ? clients.filter((client) => String(client.cnpj || "").replace(/\D/g, "") === cnpj)
    : [];
  if (candidates.length === 1) return candidates[0];
  const nameMatches = name ? clients.filter((client) => normalizeClientMatchValue(client.name) === name) : [];
  return nameMatches.length === 1 ? nameMatches[0] : null;
}

function getQuoteClient(quote, clients) {
  if (quote.clientId) return clients.find((client) => client.id === quote.clientId) || null;
  return findUniqueClientMatch(clients, {
    name: quote.clientName || quote.snapshot?.client?.name,
    cnpj: quote.snapshot?.client?.cnpj,
  });
}

function getQuoteHistoryItems(quote) {
  if (Array.isArray(quote.items) && quote.items.length > 0) return quote.items;
  const snapshot = getQuoteHistorySnapshot(quote);
  if (!snapshot) return [];
  const sources = [
    [snapshot.rows, "Apostila"],
    [snapshot.colorPrintItems, "Impresso colorido"],
    [snapshot.credentialItems, "Credencial"],
    [snapshot.readyProductItems, "Produto pronto"],
    [snapshot.freeQuoteItems, "Item livre"],
    [snapshot.businessCardItems, "Cartão de visita"],
    [snapshot.flyerItems, "Panfleto/folder"],
    [snapshot.blockItems?.sulfite, "Bloco sulfite"],
    [snapshot.blockItems?.autocopiativo, "Bloco autocopiativo"],
    [snapshot.linearMeterItems, "Metro linear"],
    [snapshot.m2Items, "Material por m²"],
    [snapshot.resinItems, "Resinado"],
  ];
  return sources.flatMap(([rows, fallback]) => (Array.isArray(rows) ? rows : []).flatMap((row) => {
    const quantity = toDecimalNumber(row?.quantity || row?.quantityValue || row?.linearMeters);
    if (!row || quantity <= 0) return [];
    return [{
      description: String(row.itemName || row.description || row.productLabel || row.productId || row.productType || fallback),
      detail: `${formatMeasure(quantity)} ${row.linearMeters > 0 && !row.quantity ? "m" : "unidade(s)"}`,
      extraDetail: "",
      total: 0,
    }];
  }));
}

function getClientQuoteStats(client, quoteHistory, clients, serviceOrders = []) {
  const quotes = quoteHistory.filter((quote) => getQuoteClient(quote, clients)?.id === client.id)
    .sort((first, second) => (Date.parse(second.approvedAt || second.createdAt) || 0) - (Date.parse(first.approvedAt || first.createdAt) || 0));
  const approvedQuotes = quotes.filter((quote) => normalizeQuoteStatus(quote.status) === "Aprovado");
  const ordersByQuoteId = new Map(serviceOrders.map((order) => [order.quoteId, order]));
  return {
    quotes,
    quoteCount: quotes.length,
    approvedCount: approvedQuotes.length,
    spent: approvedQuotes.reduce((sum, quote) => sum + Math.round(toMoneyNumber(quote.total) * 100), 0) / 100,
    purchaseRecords: approvedQuotes.map((quote) => ({
      quoteId: quote.id,
      title: quote.title || "Orçamento aprovado",
      date: quote.approvedAt || quote.createdAt,
      total: toMoneyNumber(quote.total),
      items: getQuoteHistoryItems(quote),
      serviceOrder: ordersByQuoteId.get(quote.id) || null,
    })),
    purchases: approvedQuotes.flatMap((quote) => getQuoteHistoryItems(quote).map((item) => ({ ...item, quoteId: quote.id, date: quote.approvedAt || quote.createdAt }))),
  };
}

const SERVICE_ORDER_STATUSES = ["Em produção", "Pronto pra entrega", "Retirado"];

function normalizeServiceOrderStatus(value) {
  return SERVICE_ORDER_STATUSES.includes(value) ? value : SERVICE_ORDER_STATUSES[0];
}

function getServiceOrderPayment(order) {
  const total = Math.round(toMoneyNumber(order?.total) * 100) / 100;
  const paidAmount = Math.min(total, Math.round(toMoneyNumber(order?.paidAmount) * 100) / 100);
  return { total, paidAmount, balanceDue: Math.max(0, Math.round((total - paidAmount) * 100) / 100) };
}

function updateServiceOrderPayment(order, value, date = new Date()) {
  const amount = value === "" ? 0 : Number(value);
  const total = getServiceOrderPayment(order).total;
  if (!Number.isFinite(amount) || amount < 0 || amount > total) return false;
  order.paidAmount = Math.round(amount * 100) / 100;
  order.updatedAt = date.toISOString();
  return true;
}

function formatClientContact(value) {
  const text = String(value || "");
  if (/[a-z@]/i.test(text)) return text;
  let digits = text.replace(/\D/g, "");
  if (/^55\d{10,11}$/.test(digits)) digits = digits.slice(2);
  digits = digits.slice(0, 11);
  if (digits.length <= 2) return digits;
  const local = digits.slice(2);
  const firstGroupLength = digits.length === 11 || digits[2] === "9" ? 5 : 4;
  return `${digits.slice(0, 2)} ${local.slice(0, firstGroupLength)}${local.length > firstGroupLength ? `.${local.slice(firstGroupLength)}` : ""}`;
}

function maskClientContactInput(input) {
  const current = input.value;
  const formatted = formatClientContact(current);
  if (formatted === current) return;
  const digitsBeforeCursor = current.slice(0, input.selectionStart ?? current.length).replace(/\D/g, "").length;
  input.value = formatted;
  let cursor = 0;
  let seenDigits = 0;
  while (cursor < formatted.length && seenDigits < digitsBeforeCursor) {
    if (/\d/.test(formatted[cursor])) seenDigits += 1;
    cursor += 1;
  }
  input.setSelectionRange(cursor, cursor);
}

function parseCurrencyCentsInput(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits ? Number(digits) / 100 : 0;
}

function formatCurrencyCentsInput(value) {
  return formatCurrency(parseCurrencyCentsInput(value));
}

function createServiceOrderFromQuote(quote, clients, orders, employeeName, date = new Date(), reservedNumber = "") {
  const employee = String(employeeName || "").trim();
  if (!quote || normalizeQuoteStatus(quote.status) !== "Aprovado" || !employee || orders.some((order) => order.quoteId === quote.id)) return null;
  const client = getQuoteClient(quote, clients);
  const snapshotClient = getQuoteHistorySnapshot(quote)?.client || {};
  const clientName = String(client?.name || quote.clientName || snapshotClient.name || "").trim();
  if (!clientName) return null;
  const createdAt = date.toISOString();
  return {
    id: `service-order-${quote.id}`,
    number: typeof reservedNumber === "string" && /^\d{5,}-\d{4}$/.test(reservedNumber) ? reservedNumber : "",
    quoteId: quote.id,
    quoteTitle: quote.title || "Orçamento aprovado",
    clientId: client?.id || quote.clientId || "",
    clientName,
    clientContact: client?.contact || snapshotClient.contact || "",
    clientCnpj: client?.cnpj || snapshotClient.cnpj || "",
    employeeName: employee,
    items: getQuoteHistoryItems(quote).map((item) => ({
      description: String(item.description || ""),
      detail: String(item.detail || ""),
      extraDetail: String(item.extraDetail || ""),
      total: toMoneyNumber(item.total),
    })),
    total: toMoneyNumber(quote.total),
    paidAmount: 0,
    productionDeadline: String(getQuoteHistorySnapshot(quote)?.productionDeadline || ""),
    notes: String(getQuoteHistorySnapshot(quote)?.quoteNotes || ""),
    status: SERVICE_ORDER_STATUSES[0],
    createdAt,
    updatedAt: createdAt,
    readyAt: "",
    collectedAt: "",
  };
}

function updateServiceOrderStatus(order, status, date = new Date()) {
  const next = normalizeServiceOrderStatus(status);
  if (next === order.status) return false;
  order.status = next;
  order.updatedAt = date.toISOString();
  if (next === "Em produção") {
    order.readyAt = "";
    order.collectedAt = "";
  } else if (next === "Pronto pra entrega") {
    order.readyAt = order.readyAt || order.updatedAt;
    order.collectedAt = "";
  } else {
    order.readyAt = order.readyAt || order.updatedAt;
    order.collectedAt = order.updatedAt;
  }
  return true;
}

function buildTeamMemberOptions(members, selectedId = "") {
  return `<option value="">Selecione um colaborador</option>${members.filter((member) => member.active !== false)
    .map((member) => `<option value="${escapeHtml(member.id)}"${member.id === selectedId ? " selected" : ""}>${escapeHtml(member.name)}</option>`).join("")}`;
}

function createClientPurchaseHistoryMarkup(purchaseRecords) {
  if (!purchaseRecords.length) return '<p class="list-meta">Nenhum orçamento aprovado para este cliente.</p>';
  return `<div class="client-purchase-records">${purchaseRecords.map((purchase) => `
    <article class="client-purchase-record">
      <div class="client-purchase-heading"><div><strong>${escapeHtml(purchase.title)}</strong><small>Aprovado em ${escapeHtml(formatDateTime(purchase.date) || "data indisponível")}</small></div><strong>${formatCurrency(purchase.total)}</strong></div>
      ${purchase.serviceOrder ? `<p class="list-meta">O.S. nº ${escapeHtml(purchase.serviceOrder.number)} · ${escapeHtml(normalizeServiceOrderStatus(purchase.serviceOrder.status))}</p>` : ""}
      ${purchase.items.length ? `<ul class="client-purchase-list">${purchase.items.map((item) => `<li><strong>${escapeHtml(item.description || "Material")}</strong>${item.detail ? `<small>${escapeHtml(item.detail)}</small>` : ""}${item.extraDetail ? `<small>${escapeHtml(item.extraDetail)}</small>` : ""}</li>`).join("")}</ul>` : '<p class="list-meta">Este orçamento antigo não tem materiais detalhados.</p>'}
    </article>`).join("")}</div>`;
}

function formatSalesMonth(month) {
  const [year, number] = String(month || "").split("-").map(Number);
  if (!year || !number || number < 1 || number > 12) return String(month || "");
  return new Date(Date.UTC(year, number - 1, 1)).toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
}

function createTeamSalesDashboardMarkup(report) {
  const selected = report.selected || {};
  const team = Array.isArray(report.team) ? report.team : [];
  const entries = Array.isArray(report.entries) ? report.entries : [];
  const months = Array.isArray(report.months) ? report.months : [];
  const requests = Array.isArray(report.pendingDeletionRequests) ? report.pendingDeletionRequests : [];
  const reviewed = Array.isArray(report.reviewedDeletions) ? report.reviewedDeletions : [];
  const saleEntry = (entry) => {
    const request = entry.deletionRequest;
    const canRequest = report.mode === "member" && entry.source === "Balcão" && !request;
    return `<div class="team-sales-entry"><div><strong>${escapeHtml(entry.description)}</strong><small>${escapeHtml(entry.date.split("-").reverse().join("/"))} · ${escapeHtml(entry.source)}${entry.clientName ? ` · ${escapeHtml(entry.clientName)}` : ""}${entry.orderNumber ? ` · O.S. ${escapeHtml(entry.orderNumber)}` : ""}${report.mode === "admin" ? ` · ${escapeHtml(entry.memberName)}` : ""}</small></div><strong>${formatCurrency(entry.amount)}</strong>
      ${canRequest ? `<div class="team-sale-action"><input type="text" data-counter-sale-reason="${escapeHtml(entry.id)}" maxlength="300" placeholder="Motivo da exclusão (obrigatório)" aria-label="Motivo para excluir ${escapeHtml(entry.description)}"><button class="button" type="button" data-counter-sale-request="${escapeHtml(entry.id)}">Solicitar exclusão</button></div>` : ""}
      ${request?.status === "pending" ? '<span class="team-sale-review-status">Exclusão solicitada · aguardando ADM</span>' : ""}
      ${request?.status === "kept" ? '<span class="team-sale-review-status">Venda mantida pelo ADM</span>' : ""}
    </div>`;
  };
  return `
    <div class="summary-grid">
      <article class="summary-card"><span class="summary-label">Vendas do GrafiCalc</span><strong>${formatCurrency(selected.systemTotal)}</strong></article>
      <article class="summary-card"><span class="summary-label">Vendas de balcão</span><strong>${formatCurrency(selected.counterTotal)}</strong></article>
      <article class="summary-card"><span class="summary-label">Total de ${escapeHtml(formatSalesMonth(report.month))}</span><strong>${formatCurrency(selected.total)}</strong></article>
      <article class="summary-card"><span class="summary-label">Vendas no mês</span><strong>${formatInteger(selected.count || 0)}</strong></article>
    </div>
    ${report.mode === "admin" ? `<h3>Solicitações de exclusão (${formatInteger(requests.length)})</h3><p class="list-meta">As vendas solicitadas continuam nos totais até a decisão do ADM. Solicitações de todos os meses aparecem aqui.</p><div class="team-sales-requests">${requests.length ? requests.map((request) => `<article class="team-sales-request"><div><strong>${escapeHtml(request.description)}</strong><small>${escapeHtml(request.date.split("-").reverse().join("/"))} · ${escapeHtml(request.requestedByName)}${request.customerName ? ` · ${escapeHtml(request.customerName)}` : ""} · ${formatCurrency(request.amount)}</small><small>Solicitado em ${escapeHtml(formatDateTime(request.requestedAt) || "data indisponível")}</small><p>Motivo: ${escapeHtml(request.reason)}</p></div><div class="list-actions"><button class="button button-danger" type="button" data-counter-review="delete" data-sale-id="${escapeHtml(request.id)}">Excluir venda</button><button class="button" type="button" data-counter-review="keep" data-sale-id="${escapeHtml(request.id)}">Manter venda</button></div></article>`).join("") : '<p class="list-meta">Nenhuma solicitação pendente.</p>'}</div>` : ""}
    ${report.mode === "admin" ? `<h3>Equipe no mês</h3><div class="team-sales-members">${team.map((member) => `<div class="team-sales-member-row"><span>${escapeHtml(member.name)}</span><small>${formatInteger(member.count)} vendas · GrafiCalc ${formatCurrency(member.systemTotal)} · Balcão ${formatCurrency(member.counterTotal)}</small><strong>${formatCurrency(member.total)}</strong></div>`).join("")}</div>` : ""}
    <h3>Evolução mês a mês</h3>
    <div class="team-sales-months">${months.map((item) => `<button class="button team-sales-month-row" type="button" data-sales-month="${escapeHtml(item.month)}"><span>${escapeHtml(formatSalesMonth(item.month))}<small>${formatInteger(item.count)} vendas · GrafiCalc ${formatCurrency(item.systemTotal)} · Balcão ${formatCurrency(item.counterTotal)}</small></span><strong>${formatCurrency(item.total)}</strong></button>`).join("")}</div>
    <h3>Vendas de ${escapeHtml(formatSalesMonth(report.month))}</h3>
    <div class="team-sales-entries">${entries.length ? entries.map(saleEntry).join("") : '<p class="list-meta">Nenhuma venda registrada neste mês.</p>'}</div>
    ${reviewed.length ? `<h3>Exclusões aprovadas neste mês</h3><div class="team-sales-entries">${reviewed.map((sale) => `<div class="team-sales-entry"><div><strong>${escapeHtml(sale.description)}</strong><small>${escapeHtml(sale.date.split("-").reverse().join("/"))} · ${escapeHtml(sale.requestedByName)} · Motivo: ${escapeHtml(sale.reason)}</small></div><span>Excluída do total: ${formatCurrency(sale.amount)}</span></div>`).join("")}</div>` : ""}`;
}

function createQuoteRecordMarkup(quote, clients, { compact = false, serviceOrders = [], employeeDraft = "", teamMembers = [] } = {}) {
  const items = getQuoteHistoryItems(quote);
  const client = getQuoteClient(quote, clients);
  const status = normalizeQuoteStatus(quote.status);
  const hasFullSnapshot = Boolean(getQuoteHistorySnapshot(quote));
  const serviceOrder = serviceOrders.find((order) => order.quoteId === quote.id);
  const statusOptions = ["Pendente", "Aprovado", "Recusado"].map((option) => `<option value="${option}"${option === status ? " selected" : ""}>${option}</option>`).join("");
  return `
    <article class="list-card quote-record-card" data-quote-id="${escapeHtml(quote.id)}">
      <div class="quote-record-body">
        <div class="quote-record-heading"><h3>${escapeHtml(quote.title || "Orçamento salvo")}</h3><span class="quote-status-badge" data-status="${status}">${status}</span></div>
        <p class="list-meta">${escapeHtml(client?.name || quote.clientName || "Cliente não informado")} · ${escapeHtml(formatDateTime(quote.createdAt) || "data indisponível")}</p>
        ${quote.updatedAt ? `<p class="list-meta">Atualizado em ${escapeHtml(formatDateTime(quote.updatedAt))}</p>` : ""}
        <strong class="quote-record-total">${formatCurrency(quote.total)}</strong>
        ${serviceOrder ? `<p class="list-meta">O.S. vinculada: <strong>${escapeHtml(serviceOrder.number)}</strong></p>` : ""}
        ${items.length ? `<details class="quote-record-details"${compact ? "" : " open"}><summary>${items.length} ${items.length === 1 ? "item" : "itens"} do orçamento</summary><ul>${items.map((entry) => `<li><strong>${escapeHtml(entry.description)}</strong>${entry.detail ? `<small>${escapeHtml(entry.detail)}</small>` : ""}${entry.extraDetail ? `<small>${escapeHtml(entry.extraDetail)}</small>` : ""}</li>`).join("")}</ul></details>` : quote.summary ? `<p class="list-notes">${escapeHtml(quote.summary)}</p>` : ""}
        ${hasFullSnapshot ? "" : `<p class="list-meta">Registro antigo: somente os dados salvos estão disponíveis.</p>`}
      </div>
      ${compact ? "" : `<div class="quote-record-controls">
        <label><span>Situação</span><select data-quote-status="${escapeHtml(quote.id)}"${serviceOrder ? " disabled" : ""}>${statusOptions}</select></label>
        ${status === "Aprovado" && !serviceOrder ? `<div class="service-order-create"><label><span>Colaborador responsável</span><select data-os-employee-for="${escapeHtml(quote.id)}">${buildTeamMemberOptions(teamMembers, employeeDraft)}</select></label><button class="button button-primary" type="button" data-history-action="generate-os" data-quote-id="${escapeHtml(quote.id)}"${teamMembers.some((member) => member.active !== false) ? "" : " disabled"}>Gerar O.S.</button>${teamMembers.some((member) => member.active !== false) ? "" : '<small>Cadastre um colaborador na aba Equipe para gerar a O.S.</small>'}</div>` : ""}
        ${serviceOrder ? `<button class="button" type="button" data-history-action="open-os" data-quote-id="${escapeHtml(quote.id)}">Abrir O.S.</button>` : ""}
        <div class="list-actions">
          <button class="button button-primary" type="button" data-history-action="load-full" data-quote-id="${escapeHtml(quote.id)}" ${hasFullSnapshot ? "" : "disabled"}>${hasFullSnapshot ? "Abrir orçamento" : "Somente resumo"}</button>
          <button class="button" type="button" data-history-action="load-client" data-quote-id="${escapeHtml(quote.id)}">Usar cliente</button>
          <button class="button" type="button" data-history-action="copy" data-quote-id="${escapeHtml(quote.id)}">Copiar resumo</button>
          <button class="button button-danger" type="button" data-history-action="delete" data-quote-id="${escapeHtml(quote.id)}"${serviceOrder ? " disabled title=\"Este orçamento possui uma O.S. vinculada\"" : ""}>Excluir</button>
        </div>
      </div>`}
    </article>`;
}

function createServiceOrderMarkup(order, { employeeDraft = order.assignedMemberId || "", selectedForPrint = false, teamMembers = [] } = {}) {
  const status = normalizeServiceOrderStatus(order.status);
  const payment = getServiceOrderPayment(order);
  const statusOptions = SERVICE_ORDER_STATUSES.map((option) => `<option value="${option}"${option === status ? " selected" : ""}>${option}</option>`).join("");
  return `
    <article class="list-card service-order-card" data-order-id="${escapeHtml(order.id)}">
      <div class="service-order-main">
        <div class="quote-record-heading"><label class="service-order-select"><input type="checkbox" data-os-select="${escapeHtml(order.id)}" aria-label="Selecionar O.S. nº ${escapeHtml(order.number)}"${selectedForPrint ? " checked" : ""}></label><h3>O.S. nº ${escapeHtml(order.number)}</h3><span class="service-order-badge" data-status="${escapeHtml(status)}">${escapeHtml(status)}</span></div>
        <p class="list-meta">Gerada em ${escapeHtml(formatDateTime(order.createdAt) || "data indisponível")} · Orçamento: ${escapeHtml(order.quoteTitle || order.quoteId)}</p>
        <div class="service-order-info">
          <div><strong>Cliente</strong><span>${escapeHtml(order.clientName || "Cliente não informado")}</span>${order.clientContact ? `<span>${escapeHtml(order.clientContact)}</span>` : ""}${order.clientCnpj ? `<span>CNPJ: ${escapeHtml(order.clientCnpj)}</span>` : ""}</div>
          <div><strong>Funcionário responsável</strong><span>${escapeHtml(order.employeeName || "Não informado")}</span><small>Criado por: ${escapeHtml(order.createdByName || order.employeeName || "Não informado")}</small>${order.productionDeadline ? `<small>Prazo informado: ${escapeHtml(order.productionDeadline)}</small>` : ""}</div>
        </div>
        <div class="service-order-items"><strong>Itens do pedido</strong>${order.items.length ? `<ul>${order.items.map((item) => `<li><strong>${escapeHtml(item.description)}</strong>${item.detail ? `<span>${escapeHtml(item.detail)}</span>` : ""}${item.extraDetail ? `<small>${escapeHtml(item.extraDetail)}</small>` : ""}</li>`).join("")}</ul>` : `<p class="list-meta">Consulte o orçamento original para os detalhes dos itens.</p>`}</div>
        <div class="service-order-payment-summary">
          <div><span>Total aprovado</span><strong>${formatCurrency(payment.total)}</strong></div>
          <div><span>Já pago</span><strong data-os-paid-display="${escapeHtml(order.id)}">${formatCurrency(payment.paidAmount)}</strong></div>
          <div><span>Falta pagar</span><strong data-os-balance-display="${escapeHtml(order.id)}">${formatCurrency(payment.balanceDue)}</strong></div>
        </div>
        ${order.readyAt ? `<p class="list-meta">Pronto em ${escapeHtml(formatDateTime(order.readyAt))}</p>` : ""}
        ${order.collectedAt ? `<p class="list-meta">Retirado em ${escapeHtml(formatDateTime(order.collectedAt))}</p>` : ""}
      </div>
      <div class="service-order-controls">
        <label><span>Etapa da O.S.</span><select data-os-status="${escapeHtml(order.id)}">${statusOptions}</select></label>
        <label><span>Novo responsável</span><select data-os-employee="${escapeHtml(order.id)}">${buildTeamMemberOptions(teamMembers, employeeDraft)}</select></label>
        <label><span>Senha de quem criou a O.S. (${escapeHtml(order.createdByName || order.employeeName || "responsável original")})</span><input type="password" data-os-creator-password autocomplete="off"></label>
        <label><span>Valor já pago (R$)</span><input type="text" inputmode="numeric" data-os-paid="${escapeHtml(order.id)}" value="${formatCurrency(payment.paidAmount)}" aria-label="Valor já pago em reais"></label>
        <p class="list-meta">Falta pagar: <output data-os-balance="${escapeHtml(order.id)}">${formatCurrency(payment.balanceDue)}</output></p>
        <div class="list-actions"><button class="button" type="button" data-os-action="save-employee" data-order-id="${escapeHtml(order.id)}">Alterar responsável</button><button class="button" type="button" data-os-action="open-quote" data-order-id="${escapeHtml(order.id)}">Abrir orçamento</button><button class="button button-primary" type="button" data-os-action="print" data-order-id="${escapeHtml(order.id)}">Imprimir O.S.</button></div>
      </div>
    </article>`;
}

function formatServiceOrderDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat("pt-BR").format(date);
}

function createServiceOrderSlipMarkup(order, company = {}, template = DEFAULT_SERVICE_ORDER_TEMPLATE) {
  const payment = getServiceOrderPayment(order);
  const logo = company.logoDataUrl
    ? `<img class="os-slip-logo" src="${escapeHtml(company.logoDataUrl)}" alt="${escapeHtml(company.name || "Logo da empresa")}">`
    : `<span class="os-slip-company">${escapeHtml(company.name || "Copy Boy")}</span>`;
  const columns = order.printColumns?.length ? order.printColumns : [order.items || []];
  const materials = order.items?.length
    ? columns.map((items) => `<div class="os-slip-material-column">${items.map((item) => `<div class="os-slip-material"><strong>${escapeHtml(item.description || "Material")}</strong>${item.detail ? ` · ${escapeHtml(item.detail)}` : ""}${item.extraDetail ? ` · ${escapeHtml(item.extraDetail)}` : ""}</div>`).join("")}</div>`).join("")
    : `<div class="os-slip-material-column"><div class="os-slip-material">${escapeHtml(order.quoteTitle || "Consultar orçamento vinculado")}</div></div>`;
  return `<article class="os-slip" data-slip-order-id="${escapeHtml(order.id)}">
    <div class="os-slip-left">
      <header class="os-slip-header"><div class="os-slip-brand">${logo}</div><div class="os-slip-title"><h2>${escapeHtml(template.title)}</h2>${order.printPart ? `<small>${escapeHtml(template.continuation)} ${order.printPart} de ${order.printPartCount}</small>` : ""}</div></header>
      <div class="os-slip-strip"><span><b>${escapeHtml(template.attendance)}</b> ${escapeHtml(order.employeeName || "")}</span><span><b>${escapeHtml(template.finishing)}</b> <i class="os-slip-blank"></i></span><span><b>${escapeHtml(template.number)}</b> ${escapeHtml(order.number)}</span></div>
      <div class="os-slip-customer"><span><b>${escapeHtml(template.client)}</b> ${escapeHtml(order.clientName || "")}</span><span><b>${escapeHtml(template.phone)}</b> ${escapeHtml(order.clientContact || "")}</span></div>
      <div class="os-slip-cnpj"><b>${escapeHtml(template.taxId)}</b> ${escapeHtml(order.clientCnpj || "")}</div>
      <div class="os-slip-dates"><span><b>${escapeHtml(template.date)}</b> ${escapeHtml(formatServiceOrderDate(order.createdAt))}</span><span><b>${escapeHtml(template.delivery)}</b> ${escapeHtml(order.productionDeadline || "")}</span><span><b>${escapeHtml(template.hours)}</b> ______</span></div>
      <div class="os-slip-employee"><b>${escapeHtml(template.employee)}</b> ${escapeHtml(order.employeeName || "")}</div>
      <div class="os-slip-description"><b>${escapeHtml(template.materials)}</b><div class="os-slip-materials" data-columns="${columns.length}">${materials}</div></div>
      <div class="os-slip-notes"><b>${escapeHtml(template.notes)}</b> ${escapeHtml(order.notes || "")}</div>
      <div class="os-slip-payments"><span><b>${escapeHtml(template.total)}</b><strong>${formatCurrency(payment.total)}</strong></span><span><b>${escapeHtml(template.paid)}</b><strong>${formatCurrency(payment.paidAmount)}</strong></span><span><b>${escapeHtml(template.balance)}</b><strong>${formatCurrency(payment.balanceDue)}</strong></span></div>
    </div>
    <aside class="os-slip-right"><p>${escapeHtml(template.notice)}</p><div class="os-slip-signatures"><div>${escapeHtml(template.signatureName)} <i></i></div><div>${escapeHtml(template.signature)} <i></i></div><div>${escapeHtml(template.signatureDate)} <i></i></div></div></aside>
  </article>`;
}

function splitServiceOrderItemsForPrint(items) {
  const blocks = [];
  for (const item of items || []) {
    const text = [item.description, item.detail, item.extraDetail].filter(Boolean).join(" · ");
    if (text.length <= 350) {
      blocks.push(item);
      continue;
    }
    let remaining = text;
    while (remaining.length > 350) {
      const lastSpace = remaining.lastIndexOf(" ", 350);
      const cut = lastSpace > 220 ? lastSpace : 350;
      blocks.push({ description: remaining.slice(0, cut).trim(), detail: "", extraDetail: "" });
      remaining = remaining.slice(cut).trim();
    }
    if (remaining) blocks.push({ description: remaining, detail: "", extraDetail: "" });
  }
  if (!blocks.length) return [{ items: [], columns: [[]] }];
  const oneColumnLines = blocks.reduce((sum, item) => {
    const text = [item.description, item.detail, item.extraDetail].filter(Boolean).join(" · ");
    return sum + Math.max(1, Math.ceil(text.length / 75));
  }, 0) + Math.max(0, blocks.length - 1) * 0.25;
  if (oneColumnLines <= 12) return [{ items: blocks, columns: [blocks] }];

  const chunks = [];
  let columns = [[], []];
  let columnLines = [0, 0];
  let columnIndex = 0;
  for (const item of blocks) {
    const text = [item.description, item.detail, item.extraDetail].filter(Boolean).join(" · ");
    const lines = Math.max(1, Math.ceil(text.length / 52));
    if (columns[columnIndex].length && columnLines[columnIndex] + lines > 12) columnIndex += 1;
    if (columnIndex > 1) {
      chunks.push({ items: columns.flat(), columns });
      columns = [[], []];
      columnLines = [0, 0];
      columnIndex = 0;
    }
    columns[columnIndex].push(item);
    columnLines[columnIndex] += lines;
  }
  if (columns[0].length || columns[1].length) chunks.push({ items: columns.flat(), columns: columns[1].length ? columns : [columns[0]] });
  return chunks;
}

function createServiceOrderPrintMarkup(orders, company = {}, template = DEFAULT_SERVICE_ORDER_TEMPLATE) {
  const slips = orders.flatMap((order) => {
    const chunks = splitServiceOrderItemsForPrint(order.items);
    return chunks.map((chunk, index) => ({
      ...order,
      items: chunk.items,
      printColumns: chunk.columns,
      printPart: chunks.length > 1 ? index + 1 : 0,
      printPartCount: chunks.length,
    }));
  });
  const pages = [];
  for (let index = 0; index < slips.length; index += 3) {
    pages.push(`<div class="os-print-page">${slips.slice(index, index + 3).map((order) => createServiceOrderSlipMarkup(order, company, template)).join("")}</div>`);
  }
  return pages.join("");
}

function applyQuoteHistorySnapshot(state, snapshot) {
  if (!snapshot || typeof snapshot !== "object") {
    return false;
  }

  const restored = mergeState(snapshot);
  const currentLogo = state.company.logoDataUrl;
  state.calcMode = restored.calcMode;
  state.colorPrintCalcMode = restored.colorPrintCalcMode;
  state.m2CalcMode = restored.m2CalcMode;
  state.linearMeterCalcMode = restored.linearMeterCalcMode;
  state.presets = deepClone(restored.presets);
  state.rows = deepClone(restored.rows);
  state.colorPrintItems = deepClone(restored.colorPrintItems);
  state.credentialItems = deepClone(restored.credentialItems);
  state.readyProductItems = deepClone(restored.readyProductItems);
  state.freeQuoteItems = deepClone(restored.freeQuoteItems);
  state.m2Items = deepClone(restored.m2Items);
  state.resinItems = deepClone(restored.resinItems);
  state.linearMeterItems = deepClone(restored.linearMeterItems);
  state.businessCardItems = deepClone(restored.businessCardItems);
  state.flyerItems = deepClone(restored.flyerItems);
  state.blockItems = deepClone(restored.blockItems);
  state.client = deepClone(restored.client);
  state.company = deepClone(restored.company);
  if (!state.company.logoDataUrl) state.company.logoDataUrl = currentLogo;
  state.paymentTerms = restored.paymentTerms;
  state.productionDeadline = restored.productionDeadline;
  state.quoteTotalVisibility = restored.quoteTotalVisibility;
  state.quoteNotes = restored.quoteNotes;
  state.quoteDiscountType = restored.quoteDiscountType;
  state.quoteDiscountValue = restored.quoteDiscountValue;
  state.quoteUrgency = deepClone(restored.quoteUrgency);
  return true;
}

function repairBrokenText(value) {
  if (typeof value !== "string" || !value) {
    return value;
  }

  const replacements = [
    ["Ilh?s", "Ilhós"],
    ["Ilh�s", "Ilhós"],
    ["Lat?o", "Latão"],
    ["Lat�o", "Latão"],
    ["Lamina??o", "Laminação"],
    ["Lamina��o", "Laminação"],
    ["plastifica??o", "plastificação"],
    ["plastifica��o", "plastificação"],
    ["Configura??o", "Configuração"],
    ["Configura��o", "Configuração"],
    ["cora??o", "coração"],
    ["cora��o", "coração"],
  ];

  let normalized = value;
  for (const [broken, fixed] of replacements) {
    normalized = normalized.replaceAll(broken, fixed);
  }
  return normalized;
}

function normalizeCatalogSections(list) {
  if (!Array.isArray(list)) {
    return [];
  }

  const normalized = [];
  for (const item of list) {
    if (!item || typeof item !== "object") {
      continue;
    }
    if (Array.isArray(item.products)) {
      const tab = item.tab === "calculo" || item.tab === "impressos" || item.tab === "credenciais" || item.tab === "produtos-prontos" || item.tab === "cartoes" || item.tab === "panfletos" || item.tab === "m2" ? item.tab : "m2";
      for (const product of item.products) {
        if (!product || typeof product !== "object") {
          continue;
        }
        normalized.push({
          id: product.id || `produto-${Date.now()}`,
          label: repairBrokenText(product.label || "Novo produto"),
          tab,
          note: repairBrokenText(product.note || ""),
        });
      }
      continue;
    }
    if (item.tab === "calculo" || item.tab === "impressos" || item.tab === "credenciais" || item.tab === "produtos-prontos" || item.tab === "cartoes" || item.tab === "panfletos" || item.tab === "m2") {
      normalized.push({
        id: item.id || `produto-${Date.now()}`,
        label: repairBrokenText(item.label || item.name || "Novo produto"),
        tab: item.tab,
        pricingKey: item.tab === "m2" ? (item.pricingKey || "banner") : "",
        note: repairBrokenText(item.note || ""),
      });
    }
  }
  return normalized;
}

function normalizeM2Media(list) {
  if (!Array.isArray(list)) return [];
  const usedIds = new Set();
  return list.flatMap((item) => {
    const id = typeof item?.id === "string" ? item.id.trim() : "";
    const label = typeof item?.label === "string" ? repairBrokenText(item.label.trim()) : "";
    if (!id || !label || usedIds.has(id)) return [];
    usedIds.add(id);
    return [{ id, label }];
  });
}

function createUniqueM2PricingKey(baseKey, existingKeys) {
  const base = `custom-${baseKey}`.toLowerCase().replace(/[^a-z0-9-]/g, "-");
  let candidate = base;
  let counter = 1;
  while (existingKeys.has(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  existingKeys.add(candidate);
  return candidate;
}

function normalizeM2Finishes(candidateFinishes, defaultFinishes) {
  const defaults = Array.isArray(defaultFinishes) ? defaultFinishes : [];
  const defaultsById = new Map(defaults.map((finish) => [finish.id, finish]));
  if (!Array.isArray(candidateFinishes) || candidateFinishes.length === 0) {
    return deepClone(defaults);
  }

  const normalized = candidateFinishes
    .filter((item) => item && typeof item === "object")
    .map((item, index) => ({
      id: item.id || `acabamento-${Date.now()}-${index}`,
      label: repairBrokenText(item.label || "Novo acabamento"),
      type: item.type || "area",
      price: Number.isFinite(Number(item.price)) ? Number(item.price) : 0,
      minimumPrice: Math.max(0, toMoneyNumber(item.minimumPrice ?? defaultsById.get(item.id)?.minimumPrice ?? 0)),
      spacingCm: item.spacingCm === "" || item.spacingCm == null ? "" : Number(item.spacingCm),
    }));

  const existingIds = new Set(normalized.map((item) => String(item.id || "").trim().toLowerCase()));

  for (const finish of defaults) {
    if (!existingIds.has(String(finish.id || "").trim().toLowerCase())) {
      normalized.push(deepClone(finish));
    }
  }

  return normalized;
}

function normalizeCustomReadyProducts(products) {
  if (!Array.isArray(products)) return [];
  const usedIds = new Set(READY_PRODUCT_CATALOG.map((product) => product.id));
  return products.flatMap((product, index) => {
    if (!product || typeof product !== "object") return [];
    const label = String(product.label || "").trim();
    const unitPrice = toMoneyNumber(product.unitPrice);
    const id = String(product.id || `custom-ready-${index + 1}`).trim();
    if (!label || unitPrice <= 0 || !id || usedIds.has(id)) return [];
    usedIds.add(id);
    return [{
      id,
      label,
      category: "Itens personalizados",
      unitPrice,
      quoteDescription: String(product.quoteDescription || "").trim(),
    }];
  });
}

function saveFreeQuoteProduct(config, row) {
  const label = String(row.itemName || "").trim();
  const unitPrice = toMoneyNumber(row.unitValue);
  if (!label || unitPrice <= 0) return null;
  const products = normalizeCustomReadyProducts(config.customReadyProducts);
  const existing = products.find((product) => product.label.toLocaleLowerCase("pt-BR") === label.toLocaleLowerCase("pt-BR"));
  let id = existing?.id || "";
  if (!id) {
    let next = 1;
    const usedIds = new Set([...READY_PRODUCT_CATALOG, ...products].map((product) => product.id));
    while (usedIds.has(`custom-ready-${next}`)) next += 1;
    id = `custom-ready-${next}`;
  }
  const product = {
    id,
    label,
    category: "Itens personalizados",
    unitPrice,
    quoteDescription: String(row.description || "").trim(),
  };
  config.customReadyProducts = existing
    ? products.map((item) => item.id === id ? product : item)
    : [...products, product];
  return { product, updated: Boolean(existing) };
}

function mergeConfig(candidate) {
  const defaults = createDefaultConfig();
  if (!candidate || typeof candidate !== "object") {
    return defaults;
  }

  const sanitizeValue = (value) => {
    if (typeof value === "string") {
      return repairBrokenText(value);
    }
    if (Array.isArray(value)) {
      return value.map((entry) => sanitizeValue(entry));
    }
    if (value && typeof value === "object") {
      return Object.fromEntries(
        Object.entries(value).map(([key, entry]) => [key, sanitizeValue(entry)])
      );
    }
    return value;
  };

  const merged = deepClone(defaults);
  merged.serviceOrderTemplate = normalizeServiceOrderTemplate(candidate.serviceOrderTemplate);
  merged.businessCardPricing = mergeCatalogPricing(defaults.businessCardPricing, candidate.businessCardPricing);
  merged.flyerPricing = mergeCatalogPricing(defaults.flyerPricing, candidate.flyerPricing);
  if (Array.isArray(candidate.customReadyProducts)) {
    merged.customReadyProducts = normalizeCustomReadyProducts(candidate.customReadyProducts);
  }
  if (candidate.printPricing) {
    merged.printPricing = {
      blackWhite: Array.isArray(candidate.printPricing.blackWhite) ? sanitizeValue(candidate.printPricing.blackWhite) : merged.printPricing.blackWhite,
      blackWhiteA3: Array.isArray(candidate.printPricing.blackWhiteA3) ? sanitizeValue(candidate.printPricing.blackWhiteA3) : merged.printPricing.blackWhiteA3,
      inkjet: Array.isArray(candidate.printPricing.inkjet) ? sanitizeValue(candidate.printPricing.inkjet) : merged.printPricing.inkjet,
      laser: Array.isArray(candidate.printPricing.laser) ? sanitizeValue(candidate.printPricing.laser) : merged.printPricing.laser,
    };
  }

  if (candidate.coverPricing && typeof candidate.coverPricing === "object") {
    for (const paper of OPTIONS.coverPapers) {
      if (Array.isArray(candidate.coverPricing[paper])) {
        merged.coverPricing[paper] = sanitizeValue(candidate.coverPricing[paper]);
      }
    }
  }

  if (Array.isArray(candidate.spiralPricing)) {
    merged.spiralPricing = sanitizeValue(candidate.spiralPricing);
  }

  if (candidate.wireOPricing && typeof candidate.wireOPricing === "object") {
    for (const key of Object.keys(defaults.wireOPricing)) {
      const value = Number(candidate.wireOPricing[key]);
      if (Number.isFinite(value) && value >= 0) merged.wireOPricing[key] = value;
    }
  }

  if (Array.isArray(candidate.bookletPricing)) {
    merged.bookletPricing = sanitizeValue(candidate.bookletPricing);
  }

  if (candidate.colorPrintPricing && typeof candidate.colorPrintPricing === "object") {
    for (const key of Object.keys(merged.colorPrintPricing)) {
      if (Array.isArray(candidate.colorPrintPricing[key])) {
        merged.colorPrintPricing[key] = sanitizeValue(candidate.colorPrintPricing[key]);
      }
    }
  }

  if (candidate.colorPrintPricingA3 && typeof candidate.colorPrintPricingA3 === "object") {
    for (const key of Object.keys(merged.colorPrintPricingA3)) {
      if (Array.isArray(candidate.colorPrintPricingA3[key])) {
        merged.colorPrintPricingA3[key] = sanitizeValue(candidate.colorPrintPricingA3[key]);
      }
    }
  }

  if (candidate.colorSpecialCutPricing && typeof candidate.colorSpecialCutPricing === "object") {
    for (const material of SPECIAL_CUT_PAPERS) {
      const savedTiers = candidate.colorSpecialCutPricing[material.key];
      if (!Array.isArray(savedTiers)) continue;
      merged.colorSpecialCutPricing[material.key] = SPECIAL_CUT_TIER_MINIMUMS.map((min, index) => ({
        min,
        value: Number.isFinite(Number(savedTiers[index]?.value)) && Number(savedTiers[index].value) >= 0
          ? Number(savedTiers[index].value)
          : defaults.colorSpecialCutPricing[material.key][index].value,
      }));
    }
  }

  if (candidate.colorPrintSheetArea && typeof candidate.colorPrintSheetArea === "object") {
    merged.colorPrintSheetArea = {
      ...merged.colorPrintSheetArea,
      ...candidate.colorPrintSheetArea,
      widthMm: Number.isFinite(Number(candidate.colorPrintSheetArea.widthMm)) ? Number(candidate.colorPrintSheetArea.widthMm) : merged.colorPrintSheetArea.widthMm,
      heightMm: Number.isFinite(Number(candidate.colorPrintSheetArea.heightMm)) ? Number(candidate.colorPrintSheetArea.heightMm) : merged.colorPrintSheetArea.heightMm,
    };
  }

  if (candidate.colorPrintExtras && typeof candidate.colorPrintExtras === "object") {
    merged.colorPrintExtras = {
      ...merged.colorPrintExtras,
      ...sanitizeValue(candidate.colorPrintExtras),
      holes: Array.isArray(candidate.colorPrintExtras.holes) ? sanitizeValue(candidate.colorPrintExtras.holes) : merged.colorPrintExtras.holes,
      folds: Array.isArray(candidate.colorPrintExtras.folds) ? sanitizeValue(candidate.colorPrintExtras.folds) : merged.colorPrintExtras.folds,
      laminationWhole: {
        ...merged.colorPrintExtras.laminationWhole,
        ...sanitizeValue(candidate.colorPrintExtras.laminationWhole || {}),
      },
      laminationCombo: Array.isArray(candidate.colorPrintExtras.laminationCombo)
        ? sanitizeValue(candidate.colorPrintExtras.laminationCombo)
        : merged.colorPrintExtras.laminationCombo,
    };
  }

  if (candidate.credentialLanyardPricing && typeof candidate.credentialLanyardPricing === "object") {
    merged.credentialLanyardPricing = {
      ...merged.credentialLanyardPricing,
      ...sanitizeValue(candidate.credentialLanyardPricing),
      printed: Array.isArray(candidate.credentialLanyardPricing.printed)
        ? sanitizeValue(candidate.credentialLanyardPricing.printed)
        : merged.credentialLanyardPricing.printed,
      printedPackages: Array.isArray(candidate.credentialLanyardPricing.printedPackages)
        ? sanitizeValue(candidate.credentialLanyardPricing.printedPackages)
        : merged.credentialLanyardPricing.printedPackages,
    };
  }

  if (candidate.readyProductPricing && typeof candidate.readyProductPricing === "object") {
    for (const [productId, defaultPricing] of Object.entries(merged.readyProductPricing)) {
      const candidatePricing = candidate.readyProductPricing[productId];
      if (!candidatePricing || typeof candidatePricing !== "object") {
        continue;
      }
      merged.readyProductPricing[productId] = {
        ...defaultPricing,
        ...sanitizeValue(candidatePricing),
        unitPrice: Number.isFinite(Number(candidatePricing.unitPrice))
          ? Number(candidatePricing.unitPrice)
          : defaultPricing.unitPrice,
        minQuantity: Number.isFinite(Number(candidatePricing.minQuantity))
          ? Number(candidatePricing.minQuantity)
          : defaultPricing.minQuantity,
        tiers: Array.isArray(candidatePricing.tiers)
          ? sanitizeValue(candidatePricing.tiers)
          : defaultPricing.tiers,
      };
    }
  }

  if (candidate.windbannerPromotionPricingVersion !== 2) {
    merged.readyProductPricing["Wind banner promocional 2m"].unitPrice = 150;
    const completeId = "Windbanner promocional 1,20m - tecido, haste e base";
    merged.readyProductPricing[completeId].minQuantity = 1;
    merged.readyProductPricing[completeId].tiers = deepClone(defaults.readyProductPricing[completeId].tiers);
  }

  if (candidate.cutPricing && typeof candidate.cutPricing === "object") {
    if (Array.isArray(candidate.cutPricing.upToFiveSheets)) {
      merged.cutPricing.upToFiveSheets = sanitizeValue(candidate.cutPricing.upToFiveSheets);
    }
    if (Number.isFinite(Number(candidate.cutPricing.aboveFiveSheetsPerCut))) {
      merged.cutPricing.aboveFiveSheetsPerCut = Number(candidate.cutPricing.aboveFiveSheetsPerCut);
    }
  }

  if (candidate.resinPricing && typeof candidate.resinPricing === "object") {
    merged.resinPricing = {
      ...sanitizeValue(merged.resinPricing),
      ...sanitizeValue(candidate.resinPricing),
      pricingByMaterial: {
        standard: {
          ...merged.resinPricing.pricingByMaterial.standard,
          ...sanitizeValue(candidate.resinPricing.pricingByMaterial?.standard || {}),
        },
        special: {
          ...merged.resinPricing.pricingByMaterial.special,
          ...sanitizeValue(candidate.resinPricing.pricingByMaterial?.special || {}),
        },
      },
    };
  }

  if (candidate.linearMeterPricing && typeof candidate.linearMeterPricing === "object") {
    const pricing = sanitizeValue(candidate.linearMeterPricing);
    merged.linearMeterPricing = {
      ...merged.linearMeterPricing,
      ...pricing,
      dtfTextile: {
        ...merged.linearMeterPricing.dtfTextile,
        ...pricing.dtfTextile,
        variants: Array.isArray(pricing.dtfTextile?.variants)
          ? merged.linearMeterPricing.dtfTextile.variants.map((defaultVariant, variantIndex) => {
              const savedVariant = pricing.dtfTextile.variants[variantIndex] || {};
              return {
                ...defaultVariant,
                ...savedVariant,
                tiers: defaultVariant.tiers.map((defaultTier, tierIndex) => ({
                  ...defaultTier,
                  ...(savedVariant.tiers?.[tierIndex] || {}),
                })),
              };
            })
          : merged.linearMeterPricing.dtfTextile.variants,
      },
      dtfUv: {
        ...merged.linearMeterPricing.dtfUv,
        ...pricing.dtfUv,
        variants: Array.isArray(pricing.dtfUv?.variants)
          ? merged.linearMeterPricing.dtfUv.variants.map((defaultVariant, variantIndex) => ({
              ...defaultVariant,
              ...(pricing.dtfUv.variants[variantIndex] || {}),
            }))
          : merged.linearMeterPricing.dtfUv.variants,
      },
      products: {
        ...merged.linearMeterPricing.products,
        ...(pricing.products || {}),
      },
    };
  }

  const magnetoPricing = merged.linearMeterPricing.products["magneto-automotivo"];
  if (magnetoPricing && !String(magnetoPricing.widthLabel || "").trim()) {
    magnetoPricing.widthLabel = "60 cm";
  }

  merged.m2Finishes = normalizeM2Finishes(candidate.m2Finishes, defaults.m2Finishes);

  if (Array.isArray(candidate.m2Media)) {
    const media = normalizeM2Media(candidate.m2Media);
    if (candidate.m2MediaPsVersion !== 1) {
      const mediaName = (label) => normalizeClientMatchValue(label).replace(/[^a-z0-9]/g, "");
      for (const psMedia of M2_PS_MEDIA) {
        if (!media.some((item) => item.id === psMedia.id || mediaName(item.label) === mediaName(psMedia.label))) {
          media.push({ ...psMedia });
        }
      }
    }
    merged.m2Media = media;
  }

  if (Array.isArray(candidate.catalogSections)) {
    merged.catalogSections = normalizeCatalogSections(candidate.catalogSections);
  }

  if (candidate.m2Pricing && typeof candidate.m2Pricing === "object") {
    for (const key of Object.keys(merged.m2Pricing)) {
      if (Array.isArray(candidate.m2Pricing[key])) {
        merged.m2Pricing[key] = sanitizeValue(candidate.m2Pricing[key]);
      }
    }
    for (const key of Object.keys(candidate.m2Pricing)) {
      if (!(key in merged.m2Pricing) && Array.isArray(candidate.m2Pricing[key])) {
        merged.m2Pricing[key] = sanitizeValue(candidate.m2Pricing[key]);
      }
    }
  }

  if (Number.isFinite(Number(candidate.spiralPlasticDiscount))) {
    merged.spiralPlasticDiscount = Number(candidate.spiralPlasticDiscount);
  }

  return merged;
}

function mergeState(candidate) {
  const defaults = createDefaultState();
  if (!candidate || typeof candidate !== "object") {
    return defaults;
  }

  const state = deepClone(defaults);
  state.editingQuoteId = typeof candidate.editingQuoteId === "string" ? candidate.editingQuoteId : "";
  state.calcMode = OPTIONS.calcModes.includes(candidate.calcMode) ? candidate.calcMode : state.calcMode;
  state.colorPrintCalcMode = candidate.colorPrintCalcMode === "Somar mesmo papel" ? "Somar mesmo papel" : "Independente";
  state.m2CalcMode = OPTIONS.m2CalcModes.includes(candidate.m2CalcMode) ? candidate.m2CalcMode : state.m2CalcMode;
  state.linearMeterCalcMode = candidate.linearMeterCalcMode === "Juntar mesma base" ? "Juntar mesma base" : "Independente";
  state.presets = { ...state.presets, ...(candidate.presets || {}) };
  state.presets.productType = OPTIONS.apostilaProducts.includes(state.presets.productType) ? state.presets.productType : "Apostila";
  state.presets.menuLaminationScope = OPTIONS.menuLaminationScopes.includes(state.presets.menuLaminationScope) ? state.presets.menuLaminationScope : "Todas as folhas";
  state.presets.size = getValidApostilaSize(state.presets.printType, state.presets.size, state.presets.productType);
  state.presets.innerPaper = getValidApostilaInnerPaper(state.presets.innerPaper);
  state.presets.pagesPerSheet = [1, 2, 4, 6].includes(toWholeNumber(state.presets.pagesPerSheet))
    ? toWholeNumber(state.presets.pagesPerSheet) : 1;
  state.client = { ...state.client, ...(candidate.client || {}) };
  state.client.id = typeof state.client.id === "string" ? state.client.id : "";
  state.company = { ...state.company, ...(candidate.company || {}) };
  state.clients = Array.isArray(candidate.clients)
    ? candidate.clients
        .filter((client) => client && typeof client === "object")
        .map((client, index) => ({
          id: client.id || `client-${index + 1}`,
          name: typeof client.name === "string" ? client.name : "",
          contact: typeof client.contact === "string" ? client.contact : "",
          cnpj: typeof client.cnpj === "string" ? client.cnpj : "",
          notes: typeof client.notes === "string" ? client.notes : "",
          createdAt: typeof client.createdAt === "string" ? client.createdAt : new Date().toISOString(),
        }))
    : state.clients;
  state.quoteHistory = Array.isArray(candidate.quoteHistory)
    ? candidate.quoteHistory
        .filter((item) => item && typeof item === "object")
        .map((item, index) => ({
          id: item.id || `quote-${index + 1}`,
          title: typeof item.title === "string" ? item.title : "",
          clientId: typeof item.clientId === "string" ? item.clientId : "",
          clientName: typeof item.clientName === "string" ? item.clientName : "",
          status: normalizeQuoteStatus(item.status),
          approvedAt: typeof item.approvedAt === "string" ? item.approvedAt : "",
          total: Number.isFinite(Number(item.total)) ? Number(item.total) : 0,
          summary: typeof item.summary === "string" ? item.summary : "",
          items: Array.isArray(item.items) ? item.items.filter((entry) => entry && typeof entry === "object").map((entry) => ({
            description: String(entry.description || ""),
            detail: String(entry.detail || ""),
            extraDetail: String(entry.extraDetail || ""),
            total: toMoneyNumber(entry.total),
          })) : [],
          createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
          updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : "",
          snapshot: getQuoteHistorySnapshot(item) ? deepClone(getQuoteHistorySnapshot(item)) : null,
        }))
    : state.quoteHistory;
  state.serviceOrders = Array.isArray(candidate.serviceOrders)
    ? candidate.serviceOrders
        .filter((order) => order && typeof order === "object" && order.id && order.quoteId)
        .map((order) => ({
          id: String(order.id),
          number: String(order.number || ""),
          quoteId: String(order.quoteId),
          quoteTitle: String(order.quoteTitle || ""),
          clientId: String(order.clientId || ""),
          clientName: String(order.clientName || ""),
          clientContact: String(order.clientContact || ""),
          clientCnpj: String(order.clientCnpj || ""),
          employeeName: String(order.employeeName || ""),
          createdByMemberId: String(order.createdByMemberId || ""),
          createdByName: String(order.createdByName || order.employeeName || ""),
          assignedMemberId: String(order.assignedMemberId || ""),
          items: Array.isArray(order.items) ? order.items.filter((item) => item && typeof item === "object").map((item) => ({
            description: String(item.description || ""),
            detail: String(item.detail || ""),
            extraDetail: String(item.extraDetail || ""),
            total: toMoneyNumber(item.total),
          })) : [],
          total: toMoneyNumber(order.total),
          paidAmount: Math.min(toMoneyNumber(order.total), toMoneyNumber(order.paidAmount)),
          productionDeadline: String(order.productionDeadline || ""),
          notes: String(order.notes || ""),
          status: normalizeServiceOrderStatus(order.status),
          createdAt: String(order.createdAt || ""),
          updatedAt: String(order.updatedAt || ""),
          readyAt: String(order.readyAt || ""),
          collectedAt: String(order.collectedAt || ""),
        }))
    : state.serviceOrders;
  state.paymentTerms = typeof candidate.paymentTerms === "string" ? candidate.paymentTerms : state.paymentTerms;
  state.productionDeadline = typeof candidate.productionDeadline === "string" ? candidate.productionDeadline : state.productionDeadline;
  state.quoteTotalVisibility = candidate.quoteTotalVisibility === "hide" ? "hide" : "show";
  state.quoteNotes = typeof candidate.quoteNotes === "string" ? candidate.quoteNotes : state.quoteNotes;
  state.quoteDiscountType = normalizeDiscountType(candidate.quoteDiscountType);
  state.quoteDiscountValue = toMoneyNumber(candidate.quoteDiscountValue);
  const urgency = candidate.quoteUrgency && typeof candidate.quoteUrgency === "object" ? candidate.quoteUrgency : {};
  state.quoteUrgency.scope = urgency.scope === "selected" ? "selected" : "all";
  state.quoteUrgency.selectedItemKeys = Array.isArray(urgency.selectedItemKeys)
    ? [...new Set(urgency.selectedItemKeys.filter((key) => typeof key === "string"))]
    : [];
  for (const option of ["tomorrow", "today"]) {
    const saved = urgency[option] && typeof urgency[option] === "object" ? urgency[option] : {};
    state.quoteUrgency[option] = { type: normalizeDiscountType(saved.type), value: toMoneyNumber(saved.value) };
  }

  if (Array.isArray(candidate.rows) && candidate.rows.length > 0) {
    state.rows = candidate.rows.map((row, index) => ({
      ...createDefaultRow(index),
      ...row,
      productType: row?.productType === "Cardápio plastificado" ? "Cardápio plastificado" : "Apostila",
      menuLaminationScope: OPTIONS.menuLaminationScopes.includes(row?.menuLaminationScope) ? row.menuLaminationScope : "Todas as folhas",
      size: getValidApostilaSize(row?.printType, row?.size, row?.productType),
      finishing: row?.productType === "Cardápio plastificado" ? "Encadernação espiral" : row?.finishing || "Sem acabamento",
      innerPaper: getValidApostilaInnerPaper(row?.innerPaper),
      quantity: toWholeNumber(row?.quantity),
      pages: toWholeNumber(row?.pages),
      pagesPerSheet: [1, 2, 4, 6].includes(toWholeNumber(row?.pagesPerSheet))
        ? toWholeNumber(row.pagesPerSheet)
        : 1,
      colorPages: toWholeNumber(row?.colorPages),
      artCreationFee: toMoneyNumber(row?.artCreationFee),
      discountType: normalizeDiscountType(row?.discountType),
      discountValue: toMoneyNumber(row?.discountValue),
      id: row?.id || `row-${index + 1}`,
    }));
  }

  if (Array.isArray(candidate.colorPrintItems) && candidate.colorPrintItems.length > 0) {
    state.colorPrintItems = candidate.colorPrintItems.map((row, index) => normalizeColorPrintRowBySize({
      ...createDefaultColorPrintRow(index),
      ...row,
      widthMm: toDecimalNumber(row?.widthMm),
      heightMm: toDecimalNumber(row?.heightMm),
      bleedMm: typeof row?.bleedMm !== "undefined"
        ? toDecimalNumber(row?.bleedMm)
        : row?.bleedMode === "Com sangra"
          ? 2
          : 0,
      quantity: toWholeNumber(row?.quantity),
      cutPriceOverride: row?.cutPriceOverride === "" || row?.cutPriceOverride === null || typeof row?.cutPriceOverride === "undefined"
        ? ""
        : toMoneyNumber(row?.cutPriceOverride),
      specialCut: row?.specialCut === true,
      holeOption: COLOR_EXTRA_OPTIONS.holes.includes(row?.holeOption) ? row.holeOption : "Sem furo",
      foldOption: row?.foldOption === "Dobra"
        ? "1 dobra"
        : COLOR_EXTRA_OPTIONS.folds.includes(row?.foldOption) ? row.foldOption : "Sem dobra",
      laminationOption: normalizeColorLaminationOption(row?.laminationOption),
      polasealSize: ["auto", ...POLASEAL_SIZES.map((sheet) => sheet.id)].includes(row?.polasealSize) ? row.polasealSize : "auto",
      artCreationFee: toMoneyNumber(row?.artCreationFee),
      discountType: normalizeDiscountType(row?.discountType),
      discountValue: toMoneyNumber(row?.discountValue),
      id: row?.id || `color-row-${index + 1}`,
    }));
  }

  if (Array.isArray(candidate.credentialItems) && candidate.credentialItems.length > 0) {
    state.credentialItems = candidate.credentialItems.map((row, index) => ({
      ...createDefaultCredentialRow(index),
      ...row,
      widthCm: typeof row?.widthCm === "string" ? row.widthCm : String(row?.widthCm ?? ""),
      heightCm: typeof row?.heightCm === "string" ? row.heightCm : String(row?.heightCm ?? ""),
      quantity: typeof row?.quantity === "string" ? row.quantity : String(row?.quantity ?? ""),
      artCreationFee: toMoneyNumber(row?.artCreationFee),
      discountType: normalizeDiscountType(row?.discountType),
      discountValue: toMoneyNumber(row?.discountValue),
      id: row?.id || `credential-row-${index + 1}`,
    }));
  }

  if (Array.isArray(candidate.readyProductItems) && candidate.readyProductItems.length > 0) {
    state.readyProductItems = candidate.readyProductItems.map((row, index) => ({
      ...createDefaultReadyProductRow(index),
      ...row,
      quantity: toWholeNumber(row?.quantity),
      artCreationFee: toMoneyNumber(row?.artCreationFee),
      discountType: normalizeDiscountType(row?.discountType),
      discountValue: toMoneyNumber(row?.discountValue),
      id: row?.id || `ready-product-row-${index + 1}`,
    }));
  }

  if (Array.isArray(candidate.freeQuoteItems) && candidate.freeQuoteItems.length > 0) {
    state.freeQuoteItems = candidate.freeQuoteItems
      .filter((row) => row && typeof row === "object")
      .map(normalizeFreeQuoteRow);
    if (state.freeQuoteItems.length === 0) state.freeQuoteItems = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultFreeQuoteRow(index));
  }

  if (Array.isArray(candidate.m2Items) && candidate.m2Items.length > 0) {
    const normalizedCatalogSections = normalizeCatalogSections(candidate.catalogSections);
    const validM2Catalog = new Set(getM2Catalog({ catalogSections: normalizedCatalogSections }).map((product) => product.id));
    state.catalogSections = normalizedCatalogSections;
    state.m2Items = candidate.m2Items.map((row, index) => ({
      ...createDefaultM2Row(index),
      ...row,
      mediaId: typeof row?.mediaId === "string" ? row.mediaId : "",
      mediaLabel: typeof row?.mediaLabel === "string" ? row.mediaLabel : "",
      widthMm: toDecimalNumber(row?.widthMm),
      heightMm: toDecimalNumber(row?.heightMm),
      measureUnit: row?.measureUnit === "m" ? "m" : "cm",
      quantity: toWholeNumber(row?.quantity),
      finishIds: Array.isArray(row?.finishIds) ? row.finishIds.filter((item) => typeof item === "string") : [],
      finishOverrides: row?.finishOverrides && typeof row.finishOverrides === "object" && !Array.isArray(row.finishOverrides)
        ? Object.fromEntries(
            Object.entries(row.finishOverrides)
              .filter(([key]) => typeof key === "string")
              .map(([key, value]) => [key, value === "" || value === null ? "" : toWholeNumber(value)])
          )
        : {},
      extraCharge: toMoneyNumber(
        typeof row?.extraCharge !== "undefined" ? row.extraCharge : row?.finishingExtra
      ),
      artCreationFee: toMoneyNumber(row?.artCreationFee),
      discountType: normalizeDiscountType(row?.discountType),
      discountValue: toMoneyNumber(row?.discountValue),
      productId: validM2Catalog.has(row?.productId) ? row.productId : M2_CATALOG[0].id,
      id: row?.id || `m2-row-${index + 1}`,
    }));
  }

  if (Array.isArray(candidate.resinItems) && candidate.resinItems.length > 0) {
    state.resinItems = candidate.resinItems.map((row, index) => ({
      ...createDefaultResinRow(index),
      ...row,
      widthMm: toDecimalNumber(row?.widthMm),
      heightMm: toDecimalNumber(row?.heightMm),
      quantity: toWholeNumber(row?.quantity),
      artCreationFee: toMoneyNumber(row?.artCreationFee),
      discountType: normalizeDiscountType(row?.discountType),
      discountValue: toMoneyNumber(row?.discountValue),
      id: row?.id || `resin-row-${index + 1}`,
    }));
  } else if (candidate.resinItem && typeof candidate.resinItem === "object") {
    state.resinItems = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultResinRow(index));
    state.resinItems[0] = {
      ...state.resinItems[0],
      ...candidate.resinItem,
      widthMm: toDecimalNumber(candidate.resinItem.widthMm),
      heightMm: toDecimalNumber(candidate.resinItem.heightMm),
      quantity: toWholeNumber(candidate.resinItem.quantity),
      artCreationFee: toMoneyNumber(candidate.resinItem.artCreationFee),
      discountType: normalizeDiscountType(candidate.resinItem.discountType),
      discountValue: toMoneyNumber(candidate.resinItem.discountValue),
      id: "resin-row-1",
    };
  }

  if (Array.isArray(candidate.linearMeterItems) && candidate.linearMeterItems.length > 0) {
    state.linearMeterItems = candidate.linearMeterItems.map((row, index) => ({
      ...createDefaultLinearMeterRow(index),
      ...row,
      widthCm: toDecimalNumber(row?.widthCm),
      heightCm: toDecimalNumber(row?.heightCm),
      quantity: toWholeNumber(row?.quantity),
      linearMeters: toDecimalNumber(row?.linearMeters),
      artCreationFee: toMoneyNumber(row?.artCreationFee),
      discountType: normalizeDiscountType(row?.discountType),
      discountValue: toMoneyNumber(row?.discountValue),
      id: row?.id || `linear-meter-row-${index + 1}`,
    }));
  }

  if (Array.isArray(candidate.businessCardItems) && candidate.businessCardItems.length > 0) {
    state.businessCardItems = candidate.businessCardItems.map((row, index) => ({
      ...createDefaultBusinessCardRow(index),
      ...row,
      productionType: OPTIONS.businessCardProductions.includes(row?.productionType) ? row.productionType : "Laser",
      printMode: OPTIONS.businessCardPrintModes.includes(row?.printMode) ? row.printMode : "Só frente",
      quantity: toWholeNumber(row?.quantity),
      extraFinish: OPTIONS.businessCardExtraFinish.includes(row?.extraFinish) ? row.extraFinish : "Sem acabamento adicional",
      artCreationFee: toMoneyNumber(row?.artCreationFee),
      discountType: normalizeDiscountType(row?.discountType),
      discountValue: toMoneyNumber(row?.discountValue),
      id: row?.id || `business-card-row-${index + 1}`,
    }));
  }

  if (Array.isArray(candidate.flyerItems) && candidate.flyerItems.length > 0) {
    state.flyerItems = candidate.flyerItems.map((row, index) => ({
      ...createDefaultFlyerRow(index),
      ...row,
      productionType: OPTIONS.flyerProductions.includes(row?.productionType) ? row.productionType : "Laser",
      printMode: OPTIONS.flyerPrintModes.includes(row?.printMode) ? row.printMode : "Só frente",
      quantity: toWholeNumber(row?.quantity),
      foldType: OPTIONS.flyerFolds.includes(row?.foldType) ? row.foldType : "Sem dobra",
      artCreationFee: toMoneyNumber(row?.artCreationFee),
      discountType: normalizeDiscountType(row?.discountType),
      discountValue: toMoneyNumber(row?.discountValue),
      id: row?.id || `flyer-row-${index + 1}`,
    }));
  }

  if (candidate.blockItems && typeof candidate.blockItems === "object") {
    state.blockItems = {
      sulfite: Array.isArray(candidate.blockItems.sulfite) && candidate.blockItems.sulfite.length > 0
        ? candidate.blockItems.sulfite.map((row, index) => ({
            ...createDefaultBlockRow(index, "sulfite"),
            ...row,
            vias: toWholeNumber(row?.vias) || 1,
            quantity: toWholeNumber(row?.quantity),
            artCreationFee: toMoneyNumber(row?.artCreationFee),
            discountType: normalizeDiscountType(row?.discountType),
            discountValue: toMoneyNumber(row?.discountValue),
            id: row?.id || `block-sulfite-row-${index + 1}`,
          }))
        : state.blockItems.sulfite,
      autocopiativo: Array.isArray(candidate.blockItems.autocopiativo) && candidate.blockItems.autocopiativo.length > 0
        ? candidate.blockItems.autocopiativo.map((row, index) => ({
            ...createDefaultBlockRow(index, "autocopiativo"),
            ...row,
            vias: toWholeNumber(row?.vias) || 1,
            quantity: toWholeNumber(row?.quantity),
            artCreationFee: toMoneyNumber(row?.artCreationFee),
            discountType: normalizeDiscountType(row?.discountType),
            discountValue: toMoneyNumber(row?.discountValue),
            id: row?.id || `block-autocopiativo-row-${index + 1}`,
          }))
        : state.blockItems.autocopiativo,
    };
  }

  state.corelDraftRevision = typeof candidate.corelDraftRevision === "string" ? candidate.corelDraftRevision : "";
  compactBudgetRows(state, candidate.budgetRowsVersion !== 4);
  return state;
}

function loadFromStorage(key, merger) {
  if (typeof localStorage === "undefined") {
    return merger(null);
  }

  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      return merger(null);
    }
    return merger(JSON.parse(raw));
  } catch {
    return merger(null);
  }
}

function saveToStorage(key, value) {
  if (typeof localStorage === "undefined") {
    return;
  }

  localStorage.setItem(key, JSON.stringify(value));
}

function loadSessionFlag(key) {
  if (typeof sessionStorage === "undefined") {
    return false;
  }

  try {
    return sessionStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

function saveSessionFlag(key, value) {
  if (typeof sessionStorage === "undefined") {
    return;
  }

  if (value) {
    sessionStorage.setItem(key, "true");
    return;
  }

  sessionStorage.removeItem(key);
}

async function requestSharedState(method = "GET", payload) {
  if (typeof fetch !== "function") {
    throw new Error("fetch-unavailable");
  }

  const response = await fetch(SHARED_API_PATH, {
    method,
    headers: payload ? { "Content-Type": "application/json" } : undefined,
    body: payload ? JSON.stringify(payload) : undefined,
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`shared-http-${response.status}`);
  }

  return response.json();
}

function loadConfigViewMode() {
  if (typeof localStorage === "undefined") {
    return "basic";
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.configView);
    return raw === "advanced" ? "advanced" : "basic";
  } catch {
    return "basic";
  }
}

function saveConfigViewMode(mode) {
  if (typeof localStorage === "undefined") {
    return;
  }
  localStorage.setItem(STORAGE_KEYS.configView, mode === "advanced" ? "advanced" : "basic");
}

function normalizeConfigSection(section) {
  const validSections = ["impressos", "credenciais", "produtos-prontos", "cartoes", "panfletos", "blocos-sulfite", "blocos-autocopiativo", "m2", "resinados", "metro-linear", "orcamento-livre", "os"];
  return validSections.includes(section) ? section : "calculo";
}

function loadConfigSection() {
  if (typeof localStorage === "undefined") {
    return "calculo";
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEYS.configSection);
    return normalizeConfigSection(raw);
  } catch {
    return "calculo";
  }
}

function saveConfigSection(section) {
  if (typeof localStorage === "undefined") {
    return;
  }
  const safeSection = normalizeConfigSection(section);
  localStorage.setItem(STORAGE_KEYS.configSection, safeSection);
}

function toWholeNumber(value) {
  const normalized = normalizeNumericInput(value, { allowDecimal: false });
  const parsed = Number.parseInt(normalized, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function toMoneyNumber(value) {
  const normalized = normalizeNumericInput(value, { allowDecimal: true });
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function toDecimalNumber(value) {
  const normalized = normalizeNumericInput(value, { allowDecimal: true });
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function normalizeNumericInput(value, options = {}) {
  const { allowDecimal = true } = options;
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "";
  }
  if (typeof value !== "string") {
    return "";
  }

  const cleaned = value
    .trim()
    .replace(/\s+/g, "")
    .replace(/[R$r$]/g, "")
    .replace(/[^0-9,.-]/g, "");

  if (!cleaned) {
    return "";
  }

  if (!allowDecimal) {
    const integerOnly = cleaned.replace(/[^\d-]/g, "");
    return integerOnly;
  }

  const decimalSeparator = Math.max(cleaned.lastIndexOf(","), cleaned.lastIndexOf("."));
  if (decimalSeparator === -1) {
    return cleaned.replace(/[^\d-]/g, "");
  }

  const integerPart = cleaned.slice(0, decimalSeparator).replace(/[^\d-]/g, "");
  const decimalPart = cleaned.slice(decimalSeparator + 1).replace(/[^\d]/g, "");
  return decimalPart ? `${integerPart}.${decimalPart}` : integerPart;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(value || 0));
}

function formatUnitCurrency(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(Number(value || 0));
}

function formatUnitInput(value) {
  return value > 0 ? String(Number(value.toFixed(4))) : "";
}

function formatInteger(value) {
  return new Intl.NumberFormat("pt-BR").format(Number(value || 0));
}

function normalizeDiscountType(value) {
  return value === "%" ? "%" : "R$";
}

function formatDiscountValue(type, value) {
  const safeType = normalizeDiscountType(type);
  const safeValue = toMoneyNumber(value);
  if (safeType === "%") {
    return `${formatMeasure(safeValue)}%`;
  }
  return formatCurrency(safeValue);
}

function calculateDiscount(subtotal, type, value) {
  const safeSubtotal = Math.max(0, toMoneyNumber(subtotal));
  const safeType = normalizeDiscountType(type);
  const safeValue = toMoneyNumber(value);
  const rawAmount = safeType === "%"
    ? safeSubtotal * (Math.min(safeValue, 100) / 100)
    : safeValue;
  const amount = safeValue > 0 ? Math.min(safeSubtotal, Math.max(0, rawAmount)) : 0;
  const total = Math.max(0, safeSubtotal - amount);
  return {
    type: safeType,
    value: safeValue,
    amount,
    total,
    hasDiscount: amount > 0,
    description: amount > 0 ? `Desconto: ${formatDiscountValue(safeType, safeValue)} (-${formatCurrency(amount)})` : "",
  };
}

function applyRowDiscount(row, subtotal, quantity) {
  const discount = calculateDiscount(subtotal, row.discountType, row.discountValue);
  return {
    subtotalBeforeDiscount: Math.max(0, toMoneyNumber(subtotal)),
    discountType: discount.type,
    discountValue: discount.value,
    discountAmount: discount.amount,
    discountDescription: discount.description,
    total: discount.total,
    unitValue: quantity > 0 ? discount.total / quantity : 0,
  };
}

function getArtCreationFee(row) {
  return toMoneyNumber(row?.artCreationFee);
}

function isLinearMeterRowActive(row) {
  return Boolean((row?.description || "").trim() || toDecimalNumber(row?.widthCm) > 0 || toDecimalNumber(row?.heightCm) > 0 || toWholeNumber(row?.quantity) > 0 || toDecimalNumber(row?.linearMeters) > 0 || getArtCreationFee(row) > 0 || toMoneyNumber(row?.discountValue) > 0);
}

function getLinearMeterCatalog(config) {
  const pricing = config?.linearMeterPricing || createDefaultLinearMeterPricing();
  return LINEAR_METER_CATALOG.map((product) => {
    if (product.id === "dtf-textil") {
      return { ...product, widthLabel: pricing.dtfTextile?.widthLabel || product.widthLabel, variants: pricing.dtfTextile?.variants || product.variants };
    }
    if (product.id === "dtf-uv") {
      return { ...product, widthLabel: pricing.dtfUv?.widthLabel || product.widthLabel, variants: pricing.dtfUv?.variants || product.variants };
    }
    return { ...product, ...(pricing.products?.[product.id] || {}) };
  });
}

function getLinearMeterProduct(productType, config) {
  const catalog = getLinearMeterCatalog(config);
  return catalog.find((item) => item.id === productType) || catalog[0];
}

function getLinearMeterVariant(product, variantType) {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  return variants.find((item) => item.id === variantType) || variants[0] || null;
}

function buildLinearMeterProductOptions(currentValue, config) {
  return getLinearMeterCatalog(config).map((item) => `<option value="${escapeHtml(item.id)}"${item.id === currentValue ? " selected" : ""}>${escapeHtml(item.label)}</option>`).join("");
}

function buildLinearMeterVariantOptions(product, currentValue) {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  if (variants.length === 0) {
    return `<option value="">Tabela única</option>`;
  }
  return variants
    .map((item) => `<option value="${escapeHtml(item.id)}"${item.id === currentValue ? " selected" : ""}>${escapeHtml(item.label)}</option>`)
    .join("");
}

function formatArtCreationDetail(row) {
  const value = getArtCreationFee(row);
  return value > 0 ? `Criação de arte: ${formatCurrency(value)}` : "";
}

function formatDateTime(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

function formatMeasure(value) {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function formatAreaM2(value) {
  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 4,
  }).format(Number(value || 0));
}

function lookupTier(tiers, quantity, valueKey = "value") {
  const qty = Number(quantity || 0);
  if (!Array.isArray(tiers) || qty <= 0) {
    return 0;
  }

  let selected = tiers[0];
  for (const tier of tiers) {
    if (qty >= Number(tier.min || 0)) {
      selected = tier;
    }
  }

  return Number(selected?.[valueKey] || 0);
}

function getApostilaSizeOptions(printType, productType = "Apostila") {
  if (productType === "Cardápio plastificado") return ["A4", "A5"];
  return printType === "Colorido jato de tinta" ? OPTIONS.sizes.filter((size) => size !== "A3") : OPTIONS.sizes;
}

function getValidApostilaSize(printType, size, productType = "Apostila") {
  return getApostilaSizeOptions(printType, productType).includes(size) ? size : "A4";
}

function getValidApostilaInnerPaper(paper) {
  return APOSTILA_INNER_PAPERS.includes(paper) ? paper : "Sulfite 75g";
}

function getApostilaInnerPaper(row) {
  return row.printType === "Colorido laser" ? getValidApostilaInnerPaper(row.innerPaper) : "Sulfite 75g";
}

function getApostilaPricingSize(size) {
  return size === "A3" ? "A3" : "A4";
}

function getPrintAggregationKey(printType, printMode, size = "A4", paper = "Sulfite 75g") {
  const paperKey = printType === "Colorido laser" ? `::${paper}` : "";
  return `${size}::${printType}${paperKey}`;
}

function getApplicableBlackWhiteTiers(config, printMode) {
  const tiers = Array.isArray(config?.printPricing?.blackWhite) ? config.printPricing.blackWhite : [];
  if (printMode === "Frente e verso") {
    return tiers;
  }

  return tiers.filter((tier) => Number(tier?.min || 0) < 1000);
}

function getBlackWhiteTotal(rowImpressions, effectiveQuantity, config, printMode, size = "A4") {
  if (rowImpressions <= 0 || effectiveQuantity <= 0) {
    return 0;
  }

  if (size === "A3") {
    return rowImpressions * lookupTier(config.printPricing.blackWhiteA3, effectiveQuantity);
  }

  const tiers = getApplicableBlackWhiteTiers(config, printMode);
  const fixedOne = Number(tiers[0]?.value || 0);
  const fixedTwo = Number(tiers[1]?.value || 0);

  if (effectiveQuantity === 1) {
    return fixedOne * (rowImpressions / effectiveQuantity);
  }

  if (effectiveQuantity === 2) {
    return fixedTwo * (rowImpressions / effectiveQuantity);
  }

  return rowImpressions * lookupTier(tiers.slice(2), effectiveQuantity);
}

function getRegularPrintTotal(rowImpressions, effectiveQuantity, tiers) {
  if (rowImpressions <= 0 || effectiveQuantity <= 0) {
    return 0;
  }

  return rowImpressions * lookupTier(tiers, effectiveQuantity);
}

function getApostilaPagesPerSheet(size) {
  if (size === "A6") {
    return 4;
  }
  if (size === "A5") {
    return 2;
  }
  return 1;
}

function getApostilaInnerPagesPerSheet(row) {
  if (row?.productType === "Cardápio plastificado") {
    return row.size === "A5" ? 2 : 1;
  }
  // A5 and A6 already use their physical imposition on A4 sheets.
  if (row?.size !== "A4" && row?.size !== "A3") {
    return getApostilaPagesPerSheet(row?.size);
  }

  if (row?.finishing === "Livreto") {
    return 2;
  }

  const pagesPerSheet = toWholeNumber(row?.pagesPerSheet);
  return [1, 2, 4, 6].includes(pagesPerSheet) ? pagesPerSheet : 1;
}

function hasAutomaticApostilaImposition(row) {
  return row.productType === "Cardápio plastificado"
    || row.size === "A5"
    || row.size === "A6"
    || row.finishing === "Livreto";
}

function getApostilaSizeDetail(row) {
  const size = row.size || "A4";
  const pagesPerSheet = getApostilaInnerPagesPerSheet(row);
  const stockDetail = size === "A3" && row.printType === "Colorido laser" && usesHeavyCoucheSheet(row.innerPaper)
    ? `; miolo em folha ${HEAVY_COUCHE_SHEET_LABEL}` : "";
  if (row.finishing === "Livreto" && size === "A3") {
    const sheetLabel = stockDetail ? HEAVY_COUCHE_SHEET_LABEL : "A3";
    return `Livreto A4 final (impresso em folha ${sheetLabel}, 2 páginas por face)`;
  }
  if (row.finishing === "Livreto" && size === "A4") {
    return "Livreto A5 final (impresso em folha A4, 2 páginas por face)";
  }
  if ((size === "A4" || size === "A3") && pagesPerSheet > 1) {
    return `Apostila tamanho ${size} impressa com ${pagesPerSheet} páginas por folha${stockDetail}`;
  }
  return `Tamanho ${size}${stockDetail}`;
}

function getApostilaLaserPricing(size, paper, config) {
  if (size !== "A3" && paper === "Sulfite 75g") {
    return config.printPricing.laser;
  }

  const pricing = size === "A3" ? config.colorPrintPricingA3 : config.colorPrintPricing;
  return pricing[getColorPaperPricingKey(paper)];
}

function getPrintTotalByType(printType, rowImpressions, effectiveQuantity, config, printMode, size = "A4", paper = "Sulfite 75g") {
  if (printType === "Preto e branco") {
    return getBlackWhiteTotal(rowImpressions, effectiveQuantity, config, printMode, size);
  }

  if (printType === "Colorido jato de tinta") {
    return getRegularPrintTotal(rowImpressions, effectiveQuantity, config.printPricing.inkjet);
  }

  return getRegularPrintTotal(rowImpressions, effectiveQuantity, getApostilaLaserPricing(size, paper, config));
}

function getApostilaCoverPricing(row, paper, config) {
  return row.size === "A3"
    ? config.colorPrintPricingA3[getColorPaperPricingKey(paper)]
    : config.coverPricing[paper];
}

function getApostilaMixedColorPricing(row, config) {
  const paper = getApostilaInnerPaper(row);
  return row.printType === "Colorido laser" && paper !== "Sulfite 75g"
    ? getApostilaLaserPricing(row.size, paper, config)
    : getApostilaCoverPricing(row, "Sulfite 75g", config);
}

function getCoverImpressions(row, kind) {
  const isCover = kind === "cover";
  const type = isCover ? row.coverType : row.backCoverType;
  const copies = Math.max(0, row.quantity);
  if ((isCover && type === "Sem capa") || (!isCover && type === "Sem contracapa") || copies <= 0) {
    return 0;
  }

  const sides = type === "Colorida frente e verso" ? 2 : 1;
  const pagesPerSheet = getApostilaPagesPerSheet(row.size);
  const baseCopies = pagesPerSheet > 1 && row.finishing !== "Livreto" ? Math.ceil(copies / pagesPerSheet) : copies;
  return baseCopies * sides;
}

function getBindingSheetsPerCopy(row) {
  const pages = Math.max(0, row.pages);
  if (pages <= 0) {
    return 0;
  }
  // A5/A6 are cut from the parent A4 sheet before binding.
  if (row.productType === "Cardápio plastificado" || row.size === "A5" || row.size === "A6") {
    return Math.ceil(pages / (row.printMode === "Frente e verso" ? 2 : 1));
  }
  const imposedPages = Math.ceil(pages / getApostilaInnerPagesPerSheet(row));
  return row.printMode === "Frente e verso" ? Math.ceil(imposedPages / 2) : imposedPages;
}

function getInnerImpressions(row) {
  const copies = Math.max(0, row.quantity);
  const pages = Math.max(0, row.pages);
  if (copies <= 0 || pages <= 0) {
    return 0;
  }
  const pagesPerA4 = Math.ceil(pages / getApostilaInnerPagesPerSheet(row));
  return copies * pagesPerA4;
}

function getSpiralUnitPrice(row, bindingSheetsPerCopy, config) {
  if (bindingSheetsPerCopy <= 0 || bindingSheetsPerCopy > 500) {
    return 0;
  }

  const band = config.spiralPricing.find((item) => bindingSheetsPerCopy <= Number(item.maxSheets || 0));
  if (!band) {
    return 0;
  }

  const qty = Math.max(0, row.quantity);
  const rateKey = qty >= 101 ? "101" : qty >= 51 ? "51" : qty >= 21 ? "21" : "1";
  const unit = Number(band.rates?.[rateKey] || 0);
  const discount = ["Sem capas plásticas", "Sem capas plasticas"].includes(row.spiralOption) ? Number(config.spiralPlasticDiscount || 0) : 0;
  return Math.max(0, unit - discount) * (row.size === "A3" ? 2 : 1);
}

function getWireOUnitPrice(quantity, bindingSheetsPerCopy, config) {
  if (bindingSheetsPerCopy <= 0 || bindingSheetsPerCopy > 250 || quantity <= 0) return 0;
  const prices = config.wireOPricing || createDefaultConfig().wireOPricing;
  const key = bindingSheetsPerCopy <= 100
    ? quantity > 10 ? "above10UpTo100" : "upTo100"
    : bindingSheetsPerCopy <= 150 ? "from101To150" : "from151To250";
  return toMoneyNumber(prices[key]);
}

function getMenuLaminationLeavesPerCopy(row) {
  if (row.productType !== "Cardápio plastificado") return 0;
  const coverLeaves = Number(row.coverType !== "Sem capa") + Number(row.backCoverType !== "Sem contracapa");
  return (row.menuLaminationScope === "Somente capas" ? 0 : getBindingSheetsPerCopy(row)) + coverLeaves;
}

function calculateMenuLamination(rows, quantity, config) {
  const first = rows[0];
  if (!first || first.productType !== "Cardápio plastificado" || quantity <= 0) {
    return { polasealCount: 0, total: 0 };
  }
  const leaves = rows.reduce((sum, row) => sum + getMenuLaminationLeavesPerCopy(row), 0) * quantity;
  const polasealCount = Math.ceil(leaves / (first.size === "A5" ? 2 : 1));
  const unit = lookupTier(config.colorPrintExtras?.laminationWhole?.a4 || [], polasealCount);
  return { polasealCount, total: polasealCount * unit };
}

function getBookletUnitPrice(quantity, config) {
  return lookupTier(config.bookletPricing, quantity);
}

function getColorPaperPricingKey(paperType) {
  if (paperType === "Ímã de geladeira") return paperType;
  if (paperType === "Sulfite 75g" || paperType === "Offset 120g") {
    return paperType;
  }
  if (["Couche 170g", "Papel couche 170g", "Offset 170g", "Reciclato 170g"].includes(paperType)) {
    return "170g";
  }
  if (["Couche 250g", "Papel couche 250g", "Offset 240g", "Reciclato 240g"].includes(paperType)) {
    return "250g";
  }
  return "300g";
}

function usesHeavyCoucheSheet(paperType) {
  return ["Couche 250g", "Couche 300g", "Papel couche 250g", "Papel couche 300g"].includes(paperType);
}

function getColorPrintSheetDefinition(size, config, paperType = "", specialCut = false) {
  const customSheet = config?.colorPrintSheetArea || createDefaultConfig().colorPrintSheetArea;
  const heavyCouche = usesHeavyCoucheSheet(paperType);
  if (size === "A3") {
    return {
      key: "A3",
      label: heavyCouche ? HEAVY_COUCHE_SHEET_LABEL : "A3",
      widthMm: heavyCouche ? HEAVY_COUCHE_WIDTH_MM : A3_WIDTH_MM,
      heightMm: heavyCouche ? HEAVY_COUCHE_HEIGHT_MM : A3_HEIGHT_MM,
      pricingMap: config?.colorPrintPricingA3 || createDefaultConfig().colorPrintPricingA3,
    };
  }
  if (size === "Tamanho personalizado") {
    const isFridgeMagnet = paperType === "Ímã de geladeira";
    const specialSheet = specialCut ? getSpecialCutPaper(paperType) : null;
    const useA3 = heavyCouche || specialSheet?.size === "A3";
    return {
      key: "custom",
      label: heavyCouche ? HEAVY_COUCHE_SHEET_LABEL : useA3 ? "A3" : isFridgeMagnet || specialSheet ? "A4" : "Tamanho personalizado",
      widthMm: heavyCouche ? HEAVY_COUCHE_WIDTH_MM : useA3 ? A3_WIDTH_MM : isFridgeMagnet || specialSheet ? A4_WIDTH_MM : Number(customSheet.widthMm || 0),
      heightMm: heavyCouche ? HEAVY_COUCHE_HEIGHT_MM : useA3 ? A3_HEIGHT_MM : isFridgeMagnet || specialSheet ? A4_HEIGHT_MM : Number(customSheet.heightMm || 0),
      pricingMap: useA3 ? config?.colorPrintPricingA3 : config?.colorPrintPricing,
    };
  }
  return {
    key: "A4",
    label: "A4",
    widthMm: A4_WIDTH_MM,
    heightMm: A4_HEIGHT_MM,
    pricingMap: config?.colorPrintPricing,
  };
}

function isPredefinedColorPrintSize(size) {
  return size === "A4" || size === "A3";
}

function usesCustomColorPrintSize(size) {
  return !isPredefinedColorPrintSize(size);
}

function getColorPrintDisplaySize(row) {
  if (isPredefinedColorPrintSize(row.size)) {
    return row.size === "A3" && usesHeavyCoucheSheet(row.paperType)
      ? HEAVY_COUCHE_SHEET_LABEL
      : row.size || "A4";
  }

  return `${formatMeasure(row.widthMm)} x ${formatMeasure(row.heightMm)} cm`;
}

function getColorPrintQuoteDetail(row) {
  const stockDetail = usesCustomColorPrintSize(row.size) && usesHeavyCoucheSheet(row.paperType)
    ? ` | Folha ${HEAVY_COUCHE_SHEET_LABEL}` : "";
  return `${formatInteger(row.quantity)} unidades | ${getColorPrintDisplaySize(row)} | ${row.paperType} | ${row.printMode}${stockDetail}${row.specialCut ? ` | Corte especial em máquina${row.printMode === "Frente e verso" ? " (verso pela tabela de impressão)" : ""}` : ""}`;
}

function normalizeColorPrintRowBySize(row) {
  if (!row) {
    return row;
  }

  if (SPECIAL_CUT_ONLY_PAPERS.includes(row.paperType)) row.specialCut = true;
  const specialPaper = getSpecialCutPaper(row.paperType);
  if (row.specialCut && !specialPaper) row.specialCut = false;
  if (row.specialCut && row.size !== "Tamanho personalizado") row.size = specialPaper.size;
  if (row.specialCut) {
    if (SPECIAL_CUT_ONLY_PAPERS.includes(row.paperType)) row.printMode = "Só frente";
    row.cutPriceOverride = "";
  }

  if (isPredefinedColorPrintSize(row.size)) {
    row.widthMm = 0;
    row.heightMm = 0;
    row.bleedMm = 0;
  }

  return row;
}

function getBestFitOnSheet(sheetWidthMm, sheetHeightMm, itemWidthMm, itemHeightMm) {
  if (sheetWidthMm <= 0 || sheetHeightMm <= 0 || itemWidthMm <= 0 || itemHeightMm <= 0) {
    return { itemsPerSheet: 0, cols: 0, rows: 0, rotated: false };
  }

  const normalCols = Math.floor(sheetWidthMm / itemWidthMm);
  const normalRows = Math.floor(sheetHeightMm / itemHeightMm);
  const normalTotal = normalCols * normalRows;

  const rotatedCols = Math.floor(sheetWidthMm / itemHeightMm);
  const rotatedRows = Math.floor(sheetHeightMm / itemWidthMm);
  const rotatedTotal = rotatedCols * rotatedRows;

  if (rotatedTotal > normalTotal) {
    return { itemsPerSheet: rotatedTotal, cols: rotatedCols, rows: rotatedRows, rotated: true };
  }

  return { itemsPerSheet: normalTotal, cols: normalCols, rows: normalRows, rotated: false };
}

function calculateHundredExtra(quantity, minimumValue, eachHundredValue) {
  const totalQuantity = toWholeNumber(quantity);
  if (totalQuantity <= 0) return 0;
  if (totalQuantity <= 100) return minimumValue;
  return minimumValue + Math.ceil((totalQuantity - 100) / 100) * eachHundredValue;
}

function getWholeLaminationUnit(sheetId, quantity) {
  const totalQuantity = toWholeNumber(quantity);
  if (sheetId === "a3") {
    if (totalQuantity > 50) return raisePriceTenPercent(8.10);
    if (totalQuantity > 5) return raisePriceTenPercent(8.70);
    return raisePriceTenPercent(10.40);
  }
  if (totalQuantity > 100) return raisePriceTenPercent(3.70);
  if (totalQuantity > 50) return raisePriceTenPercent(3.85);
  if (totalQuantity > 10) return raisePriceTenPercent(4.10);
  return raisePriceTenPercent(4.65);
}

function calculatePolasealFit(widthMm, heightMm, selectedSize = "auto") {
  const pieceWidth = widthMm + 10;
  const pieceHeight = heightMm + 10;
  const fits = POLASEAL_SIZES.map((sheet) => ({
    ...sheet,
    ...getBestFitOnSheet(sheet.width, sheet.height, pieceWidth, pieceHeight),
  }));
  const a4 = fits.find((fit) => fit.id === "a4");
  const oficio = fits.find((fit) => fit.id === "oficio");
  const a3 = fits.find((fit) => fit.id === "a3");
  const regularBest = [a4, oficio].sort((a, b) => b.itemsPerSheet - a.itemsPerSheet)[0];
  const shouldUseA3 = (regularBest.itemsPerSheet <= 0 && a3.itemsPerSheet > 0) || (regularBest.itemsPerSheet === 1 && a3.itemsPerSheet >= 3);
  const recommended = shouldUseA3 ? a3 : regularBest;
  const best = selectedSize === "auto"
    ? recommended
    : fits.find((fit) => fit.id === selectedSize) || recommended;

  return {
    pieceWidth,
    pieceHeight,
    best,
    recommended,
    description: best?.itemsPerSheet > 0
      ? `${best.label}: ${best.itemsPerSheet} por polaseal${best.rotated ? " (girado)" : ""}`
      : "Não cabe nos tamanhos de polaseal cadastrados",
  };
}

function normalizeColorLaminationOption(value) {
  if (value === "Sem plastificação" || value === "Com plastificação") {
    return value;
  }
  if (
    value === "Plastificação inteira" ||
    value === "Plastificação com corte" ||
    value === "02 por polaseal" ||
    value === "04 por polaseal" ||
    value === "06 por polaseal" ||
    value === "08 por polaseal"
  ) {
    return "Com plastificação";
  }
  return "Sem plastificação";
}

function calculateColorExtras(row, widthMm, heightMm, quantity, config) {
  const extras = config?.colorPrintExtras || createDefaultConfig().colorPrintExtras;
  const holeMinimum = Number(extras.holes?.[0]?.value || 10);
  const holeEachHundred = Number(extras.holes?.[1]?.value || 3);
  const foldMinimum = Number(extras.folds?.[0]?.value || 10);
  const foldEachHundred = Number(extras.folds?.[1]?.value || 5);
  const holeTotal = row.holeOption && row.holeOption !== "Sem furo" ? calculateHundredExtra(quantity, holeMinimum, holeEachHundred) : 0;
  const foldCount = row.foldOption === "2 dobras" ? 2 : row.foldOption === "1 dobra" ? 1 : 0;
  const foldTotal = foldCount * calculateHundredExtra(quantity, foldMinimum, foldEachHundred);
  let laminationTotal = 0;
  const laminationFit = calculatePolasealFit(widthMm, heightMm, row.polasealSize);
  const normalizedLaminationOption = normalizeColorLaminationOption(row.laminationOption);

  if (normalizedLaminationOption === "Com plastificação") {
    if (row.size === "A3") {
      const chosenTier = lookupTier(extras.laminationWhole?.a3 || [], quantity);
      laminationTotal = quantity * chosenTier;
    } else if (row.size === "A4") {
      const chosenTier = lookupTier(extras.laminationWhole?.a4 || [], quantity);
      laminationTotal = quantity * chosenTier;
    } else {
      const itemsPerSheet = Number(laminationFit.best?.itemsPerSheet || 0);
      const selected = (extras.laminationCombo || []).find((item) => Number(item.quantity || 0) === itemsPerSheet);
      if (selected && itemsPerSheet > 0) {
        laminationTotal = Math.ceil(quantity / itemsPerSheet) * Number(selected.total || 0);
      }
    }
  }

  const total = holeTotal + foldTotal + laminationTotal;
  const labels = [];
  if (holeTotal > 0) labels.push(`${row.holeOption}: ${formatCurrency(holeTotal)}`);
  if (foldTotal > 0) labels.push(`${row.foldOption}: ${formatCurrency(foldTotal)}`);
  if (laminationTotal > 0) labels.push(`${normalizedLaminationOption}: ${formatCurrency(laminationTotal)}`);

  return {
    holeTotal,
    foldTotal,
    laminationTotal,
    total,
    summary: labels.join(" | "),
    laminationFit,
  };
}

function estimateCuts(cols, rows) {
  return Math.max(0, cols - 1) + Math.max(0, rows - 1);
}

function lookupSmallJobCutValue(cutPricing, itemsPerSheet) {
  const tiers = cutPricing.upToFiveSheets || [];
  let selected = tiers[0];
  for (const tier of tiers) {
    if (itemsPerSheet >= Number(tier.minUp || 0)) {
      selected = tier;
    }
  }
  return Number(selected?.value || 0);
}

function normalizeBindingGroup(value) {
  return String(value ?? "").trim();
}

function isRowActive(row) {
  return Boolean(row.description?.trim() || Number(row.quantity) > 0 || Number(row.pages) > 0);
}

function getNormalizedColorPages(row) {
  const totalPages = Math.max(0, toWholeNumber(row.pages));
  const colorPages = Math.max(0, toWholeNumber(row.colorPages));
  return Math.min(colorPages, totalPages);
}

function getPagesPerA4(pageCount, row) {
  if (pageCount <= 0) {
    return 0;
  }
  return Math.ceil(pageCount / getApostilaInnerPagesPerSheet(row));
}

function getInnerImpressionBreakdown(row) {
  const copies = Math.max(0, row.quantity);
  const totalPages = Math.max(0, row.pages);
  const colorPages = getNormalizedColorPages(row);
  if (copies <= 0 || totalPages <= 0) {
    return {
      totalImpressions: 0,
      blackWhiteImpressions: 0,
      colorImpressions: 0,
      blackWhitePagesPerCopy: 0,
      colorPagesPerCopy: 0,
      normalizedColorPages: 0,
    };
  }

  const fullColorMode = row.printType !== "Preto e branco" && colorPages === 0;
  const colorPagesPerCopy = fullColorMode ? totalPages : colorPages;
  const blackWhitePagesPerCopy = fullColorMode ? 0 : Math.max(0, totalPages - colorPagesPerCopy);
  const compactImposition = row.size === "A5" || row.size === "A6"
    ? getApostilaInnerPagesPerSheet(row)
    : 0;
  let colorImpressions;
  let blackWhiteImpressions;
  if (compactImposition > 0 && row.printMode === "Frente e verso") {
    const frontPages = Math.ceil(totalPages / 2);
    const backPages = Math.floor(totalPages / 2);
    const colorFrontPages = Math.ceil(colorPagesPerCopy / 2);
    const colorBackPages = Math.floor(colorPagesPerCopy / 2);
    const imposed = (pagesPerSide) => Math.ceil(copies * pagesPerSide / compactImposition);
    colorImpressions = imposed(colorFrontPages) + imposed(colorBackPages);
    blackWhiteImpressions = imposed(frontPages - colorFrontPages) + imposed(backPages - colorBackPages);
  } else if (compactImposition > 0) {
    colorImpressions = Math.ceil(copies * colorPagesPerCopy / compactImposition);
    blackWhiteImpressions = Math.ceil(copies * blackWhitePagesPerCopy / compactImposition);
  } else {
    colorImpressions = copies * getPagesPerA4(colorPagesPerCopy, row);
    blackWhiteImpressions = copies * getPagesPerA4(blackWhitePagesPerCopy, row);
  }

  return {
    totalImpressions: colorImpressions + blackWhiteImpressions,
    blackWhiteImpressions,
    colorImpressions,
    blackWhitePagesPerCopy,
    colorPagesPerCopy,
    normalizedColorPages: colorPages,
  };
}

function buildApostilaPrintDetail(row) {
  const totalPages = Math.max(0, toWholeNumber(row.pages));
  const colorPages = getNormalizedColorPages(row);
  const blackWhitePages = Math.max(0, totalPages - colorPages);

  if (colorPages > 0) {
    return row.printType === "Colorido laser"
      ? `${blackWhitePages} PB + ${colorPages} coloridas | Miolo: ${getApostilaInnerPaper(row)}`
      : `${blackWhitePages} PB + ${colorPages} coloridas (tabela da capa em Sulfite 75g)`;
  }

  if (row.printType === "Preto e branco") {
    return "Preto e branco";
  }

  return row.printType === "Colorido laser"
    ? `${row.printType} | Miolo: ${getApostilaInnerPaper(row)}`
    : row.printType;
}

function getMenuQuoteDetail(row) {
  if (row.productType !== "Cardápio plastificado") return "";
  const scope = row.menuLaminationScope === "Somente capas" ? "Plastificação somente das capas" : "Plastificação de todas as folhas";
  const plasticCovers = row.spiralOption === "Sem capas plásticas" ? "Sem capas plásticas" : "Com capas plásticas";
  return `${row.printMode} | ${scope} | ${plasticCovers}`;
}

function getApostilaQuantityLabel(row) {
  if (row.productType === "Cardápio plastificado") return row.quantity === 1 ? "cardápio" : "cardápios";
  return row.quantity === 1 ? "apostila" : "apostilas";
}

function isColorPrintRowActive(row) {
  const hasCustomMeasures = row.size === "Tamanho personalizado"
    && (Number(row.widthMm) > 0 || Number(row.heightMm) > 0);
  const hasPredefinedPrintRequest = isPredefinedColorPrintSize(row.size) && Number(row.quantity) > 0;
  return Boolean(row.description?.trim() || hasPredefinedPrintRequest || hasCustomMeasures);
}

function isCredentialRowActive(row) {
  return Boolean(
    row.description?.trim()
    || toWholeNumber(row.quantity) > 0
    || toDecimalNumber(row.widthCm) > 0
    || toDecimalNumber(row.heightCm) > 0
  );
}

function isBusinessCardRowActive(row) {
  return Boolean(row.description?.trim() || Number(row.quantity) > 0);
}

function getBusinessCardMaterials(productionType) {
  const production = OPTIONS.businessCardProductions.includes(productionType) ? productionType : "Laser";
  return BUSINESS_CARD_CATALOG.filter((item) => item.production === production);
}

function getBusinessCardMaterial(materialId, productionType) {
  const materials = getBusinessCardMaterials(productionType);
  return materials.find((item) => item.id === materialId) || materials[0] || BUSINESS_CARD_CATALOG[0];
}

function getBusinessCardValidPrintMode(material, printMode) {
  const availableModes = Object.keys(material?.modes || {});
  if (availableModes.includes(printMode)) {
    return printMode;
  }
  return availableModes[0] || "Só frente";
}

function getBusinessCardTier(material, printMode, quantity, config) {
  return getCatalogTier(material, printMode, quantity, config?.businessCardPricing);
}

function getBusinessCardQuantityOptions(material, printMode, config) {
  return [...(material?.modes?.[printMode] || [])]
    .sort((a, b) => a.quantity - b.quantity)
    .map((tier) => getBusinessCardTier(material, printMode, tier.quantity, config));
}

function normalizeBusinessCardRowChoice(row) {
  const material = getBusinessCardMaterial(row.materialId, row.productionType);
  row.materialId = material?.id || "";
  row.printMode = getBusinessCardValidPrintMode(material, row.printMode);
  const options = getBusinessCardQuantityOptions(material, row.printMode);
  const quantity = toWholeNumber(row.quantity);
  if (quantity > 0 && !options.some((tier) => tier.quantity === quantity)) {
    row.quantity = options[0]?.quantity || 0;
  }
}

function buildBusinessCardMaterialOptions(productionType, currentValue) {
  return getBusinessCardMaterials(productionType)
    .map((material) => `<option value="${escapeHtml(material.id)}"${material.id === currentValue ? " selected" : ""}>${escapeHtml(material.label)}</option>`)
    .join("");
}

function buildBusinessCardPrintModeOptions(material, currentValue) {
  return Object.keys(material?.modes || {})
    .map((mode) => `<option value="${escapeHtml(mode)}"${mode === currentValue ? " selected" : ""}>${escapeHtml(mode)}</option>`)
    .join("");
}

function buildBusinessCardQuantityOptions(material, printMode, currentValue, config) {
  const options = getBusinessCardQuantityOptions(material, printMode, config);
  return [
    `<option value="0"${toWholeNumber(currentValue) <= 0 ? " selected" : ""}>Escolher</option>`,
    ...options.map((tier) => `<option value="${escapeHtml(tier.quantity)}"${toWholeNumber(currentValue) === tier.quantity ? " selected" : ""}>${formatInteger(tier.quantity)} cartões - ${formatCurrency(tier.total)}</option>`),
  ].join("");
}

function calculateBusinessCardExtraFinishTotal(quantity, extraFinish) {
  if (extraFinish !== "Com acabamento adicional" || quantity < 100) {
    return 0;
  }
  if (quantity >= 1000) {
    return Math.ceil(quantity / 1000) * raisePriceTenPercent(25);
  }
  return raisePriceTenPercent(10) + Math.ceil(quantity / 100) * raisePriceTenPercent(3);
}

function isFlyerRowActive(row) {
  return Boolean(row.description?.trim() || Number(row.quantity) > 0);
}

function getFlyerCatalogByProduction(productionType) {
  const production = OPTIONS.flyerProductions.includes(productionType) ? productionType : "Laser";
  return FLYER_CATALOG.filter((item) => item.production === production);
}

function getFlyerSelection(catalogId, productionType) {
  const options = getFlyerCatalogByProduction(productionType);
  return options.find((item) => item.id === catalogId) || options[0] || FLYER_CATALOG[0];
}

function getFlyerValidPrintMode(item, printMode) {
  const modes = Object.keys(item?.modes || {});
  return modes.includes(printMode) ? printMode : modes[0] || "Só frente";
}

function getFlyerQuantityOptions(item, printMode, config) {
  return [...(item?.modes?.[printMode] || [])]
    .sort((a, b) => a.quantity - b.quantity)
    .map((tier) => getFlyerTier(item, printMode, tier.quantity, config));
}

function getFlyerTier(item, printMode, quantity, config) {
  return getCatalogTier(item, printMode, quantity, config?.flyerPricing);
}

function normalizeFlyerRowChoice(row) {
  const item = getFlyerSelection(row.catalogId, row.productionType);
  row.catalogId = item?.id || "";
  row.printMode = getFlyerValidPrintMode(item, row.printMode);
  const options = getFlyerQuantityOptions(item, row.printMode);
  const quantity = toWholeNumber(row.quantity);
  if (quantity > 0 && !options.some((tier) => tier.quantity === quantity)) {
    row.quantity = options[0]?.quantity || 0;
  }
}

function buildFlyerCatalogOptions(productionType, currentValue) {
  return getFlyerCatalogByProduction(productionType)
    .map((item) => `<option value="${escapeHtml(item.id)}"${item.id === currentValue ? " selected" : ""}>${escapeHtml(`${item.paper} | ${item.size}`)}</option>`)
    .join("");
}

function buildFlyerPrintModeOptions(item, currentValue) {
  return Object.keys(item?.modes || {})
    .map((mode) => `<option value="${escapeHtml(mode)}"${mode === currentValue ? " selected" : ""}>${escapeHtml(mode)}</option>`)
    .join("");
}

function buildFlyerQuantityOptions(item, printMode, currentValue, config) {
  return [
    `<option value="0"${toWholeNumber(currentValue) <= 0 ? " selected" : ""}>Escolher</option>`,
    ...getFlyerQuantityOptions(item, printMode, config).map((tier) => `<option value="${escapeHtml(tier.quantity)}"${toWholeNumber(currentValue) === tier.quantity ? " selected" : ""}>${formatInteger(tier.quantity)} un - ${formatCurrency(tier.total)}</option>`),
  ].join("");
}

function calculateFlyerFoldTotal(quantity, foldType) {
  if (foldType === "1 dobra") {
    if (quantity >= 1000) {
      return Math.ceil(quantity / 1000) * raisePriceTenPercent(50);
    }
    return quantity >= 100 ? raisePriceTenPercent(10) + Math.ceil(quantity / 100) * raisePriceTenPercent(5) : 0;
  }
  if (foldType === "2 dobras") {
    if (quantity >= 1000) {
      return Math.ceil(quantity / 1000) * raisePriceTenPercent(100);
    }
    return quantity >= 100 ? raisePriceTenPercent(20) + Math.ceil(quantity / 100) * raisePriceTenPercent(10) : 0;
  }
  return 0;
}

function getCredentialMaterialConfig(materialType) {
  const material = materialType || "Couche 250g";
  if (material === "PS 1mm") {
    return { label: material, pricingMode: "m2", pricingKey: "ps1mm" };
  }
  if (material === "PS 2mm") {
    return { label: material, pricingMode: "m2", pricingKey: "ps2mm" };
  }
  return { label: material, pricingMode: "a4", paperType: material };
}

function getCredentialLaminationPrice(config) {
  const finishes = Array.isArray(config.m2Finishes) ? config.m2Finishes : [];
  const lamination = finishes.find((finish) => String(finish.id || "").toLowerCase() === "laminacao")
    || finishes.find((finish) => String(finish.label || "").trim().toLowerCase() === "laminação".toLowerCase())
    || finishes.find((finish) => String(finish.label || "").trim().toLowerCase() === "laminacao");
  return toMoneyNumber(lamination?.price);
}

function getCredentialLanyardOptions(config, quantity = 0) {
  const pricing = config?.credentialLanyardPricing || {};
  return [
    {
      id: "none",
      label: "Sem cordão",
      hint: "Use esta opção quando a credencial for entregue sem acessório.",
      unitPrice: 0,
    },
    {
      id: "round-white-2mm",
      label: "Cordão Roliço branco 2mm",
      hint: `${formatCurrency(pricing.roundWhite2mm)} por unidade`,
      unitPrice: toMoneyNumber(pricing.roundWhite2mm),
    },
  ];
}

function getCredentialLanyardSelection(config, lanyardType, quantity = 0) {
  const options = getCredentialLanyardOptions(config, quantity);
  return options.find((item) => item.id === lanyardType) || options[0];
}

function isReadyProductRowActive(row) {
  return Boolean(row.description?.trim() || toWholeNumber(row.quantity) > 0);
}

function getReadyProductSelection(config, productType, quantity = 0) {
  if (productType === REMOVED_PROMOTIONAL_WIND_BANNER_ID) {
    return {
      id: productType,
      label: "Produto removido",
      quoteDescription: "",
      minQuantity: 0,
      unitPrice: 0,
      totalPrice: null,
      billedQuantity: toWholeNumber(quantity),
      discontinued: true,
    };
  }
  const pricing = config?.credentialLanyardPricing || {};
  const printedPackages = Array.isArray(pricing.printedPackages) ? pricing.printedPackages : [];
  const requestedQuantity = Math.max(1, toWholeNumber(quantity));
  const packageQuantity = Math.ceil(requestedQuantity / 10) * 10;
  const packageTier =
    printedPackages.find((tier) => toWholeNumber(tier.quantity) >= packageQuantity) ||
    printedPackages[printedPackages.length - 1] ||
    null;
  const tierQuantity = toWholeNumber(packageTier?.quantity);
  const printedPackageQuantity = Math.max(packageQuantity, tierQuantity);
  const printedPackageTotal = packageTier
    ? printedPackageQuantity > tierQuantity && tierQuantity > 0
      ? printedPackageQuantity * (toMoneyNumber(packageTier.total) / tierQuantity)
      : toMoneyNumber(packageTier.total)
    : 0;
  const catalog = [...READY_PRODUCT_CATALOG, ...normalizeCustomReadyProducts(config?.customReadyProducts)];
  const options = catalog.map((item) => {
    const configuredPricing = config?.readyProductPricing?.[item.id] || {};
    const unitPriceConfigured = Object.prototype.hasOwnProperty.call(configuredPricing, "unitPrice")
      ? toMoneyNumber(configuredPricing.unitPrice)
      : toMoneyNumber(item.unitPrice);
    const minimumQuantity = Object.prototype.hasOwnProperty.call(configuredPricing, "minQuantity")
      ? toWholeNumber(configuredPricing.minQuantity)
      : toWholeNumber(item.minQuantity);
    const tiers = Array.isArray(configuredPricing.tiers) ? configuredPricing.tiers : item.tiers || [];
    const quoteDescription = typeof configuredPricing.quoteDescription === "string"
      ? configuredPricing.quoteDescription
      : item.quoteDescription;
    let unitPrice = unitPriceConfigured;
    let totalPrice = null;
    let billedQuantity = requestedQuantity;
    let packageLabel = "";
    if (item.pricingMode === "plainBadge") {
      unitPrice = toMoneyNumber(pricing.plainBadge);
    } else if (item.pricingMode === "printedBadge") {
      billedQuantity = printedPackageQuantity;
      totalPrice = printedPackageTotal;
      unitPrice = billedQuantity > 0 ? totalPrice / billedQuantity : 0;
      packageLabel = packageTier?.label || `${billedQuantity} un`;
    } else if (item.pricingMode === "tieredUnit") {
      unitPrice = lookupTier(tiers, requestedQuantity);
    }

    return {
      ...item,
      minQuantity: minimumQuantity,
      quoteDescription,
      unitPrice,
      totalPrice,
      billedQuantity,
      packageLabel,
    };
  });
  return options.find((item) => item.id === productType) || options[0];
}

function getCredentialMinimumBand(pricing) {
  if (!Array.isArray(pricing)) {
    return null;
  }
  return pricing.find((tier) => String(tier.label || "").toLowerCase().includes("valor minimo")) || null;
}

function calculateCredentialWorkbook(state, config) {
  const warnings = [];
  const laminationPricePerM2 = getCredentialLaminationPrice(config);

  const rows = state.credentialItems.map((sourceRow, index) => {
    const row = sourceRow;
    const widthInput = typeof row.widthCm === "string" ? row.widthCm : String(row.widthCm ?? "");
    const heightInput = typeof row.heightCm === "string" ? row.heightCm : String(row.heightCm ?? "");
    const quantityInput = typeof row.quantity === "string" ? row.quantity : String(row.quantity ?? "");
    const widthCm = toDecimalNumber(widthInput);
    const heightCm = toDecimalNumber(heightInput);
    const quantity = toWholeNumber(quantityInput);
    const active = isCredentialRowActive(row);
    const material = getCredentialMaterialConfig(row.materialType);
    const lanyard = getCredentialLanyardSelection(config, row.lanyardType, quantity);
    const printMode = row.printMode === "Frente e verso" ? "Frente e verso" : "Só frente";
    const sides = printMode === "Frente e verso" ? 2 : 1;
    const widthMm = widthCm * 10;
    const heightMm = heightCm * 10;
    const areaM2 = (widthCm * heightCm * quantity) / 10000;
    const laminationSelected = row.lamination === "Com laminação";
    const lanyardTotal = quantity * lanyard.unitPrice;
    const artCreationFee = getArtCreationFee(row);

    const baseRow = {
      ...row,
      active,
      valid: false,
      widthCm: widthInput,
      heightCm: heightInput,
      quantity: quantityInput,
      widthCm,
      heightCm,
      quantityValue: quantity,
      materialType: material.label,
      materialLabel: material.label,
      printMode,
      lanyardType: lanyard.id,
      lanyardLabel: lanyard.label,
      lanyardUnitPrice: lanyard.unitPrice,
      areaM2,
      itemsPerSheet: 0,
      sheetsNeeded: 0,
      impressionsNeeded: 0,
      rotated: false,
      sheetPrice: 0,
      pricePerM2: 0,
      tierLabel: "-",
      baseTotal: 0,
      laminationTotal: 0,
      lanyardTotal,
      artCreationFee,
      subtotalBeforeDiscount: 0,
      discountAmount: 0,
      discountDescription: "",
      total: 0,
      unitValue: 0,
      warning: "",
    };

    if (!active) {
      return baseRow;
    }

    if (widthCm <= 0 || heightCm <= 0 || quantity <= 0) {
      return {
        ...baseRow,
        warning: `Credencial ${index + 1}: preencha largura, altura e quantidade maiores que zero.`,
      };
    }

    if (material.pricingMode === "a4") {
      if ((widthMm > A4_WIDTH_MM && widthMm > A4_HEIGHT_MM) || (heightMm > A4_HEIGHT_MM && heightMm > A4_WIDTH_MM)) {
        return {
          ...baseRow,
          warning: `Credencial ${index + 1}: o tamanho informado não cabe em uma folha A4.`,
        };
      }

      const fit = getBestFitOnSheet(A4_WIDTH_MM, A4_HEIGHT_MM, widthMm, heightMm);
      if (!fit.itemsPerSheet) {
        return {
          ...baseRow,
          warning: `Credencial ${index + 1}: não foi possível encaixar essa medida em uma folha A4.`,
        };
      }

      const sheetsNeeded = Math.ceil(quantity / fit.itemsPerSheet);
      const impressionsNeeded = sheetsNeeded * sides;
      const pricingKey = getColorPaperPricingKey(material.paperType);
      const pricing = config.colorPrintPricing?.[pricingKey] || [];
      const sheetPrice = lookupTier(pricing, impressionsNeeded);
      const baseTotal = impressionsNeeded * sheetPrice;
      const laminationTotal = laminationSelected ? areaM2 * laminationPricePerM2 : 0;
      const rowDiscount = applyRowDiscount(row, baseTotal + laminationTotal + lanyardTotal + artCreationFee, quantity);

      return {
        ...baseRow,
        valid: true,
        itemsPerSheet: fit.itemsPerSheet,
        sheetsNeeded,
        impressionsNeeded,
        rotated: fit.rotated,
        sheetPrice,
        baseTotal,
        laminationTotal,
        lanyardTotal,
        artCreationFee,
        ...rowDiscount,
        tierLabel: `${fit.itemsPerSheet} por A4 | faixa ${impressionsNeeded} impressões`,
      };
    }

    const pricing = config.m2Pricing?.[material.pricingKey] || [];
    const minimumBand = getCredentialMinimumBand(pricing);
    const tier = getM2PricingBand(pricing, areaM2);
    const pricePerM2 = toMoneyNumber(tier?.value);
    const minimumValue = toMoneyNumber(minimumBand?.value);
    const baseSubtotal = areaM2 * pricePerM2;
    let baseTotal = Math.max(minimumValue, baseSubtotal);

    if (material.pricingKey === "ps2mm" && printMode === "Frente e verso") {
      baseTotal += areaM2 * raisePriceTenPercent(70);
    } else if (printMode === "Frente e verso") {
      const flatCutPricing = config.m2Pricing?.flatCut || [];
      const flatCutBand = getM2PricingBand(flatCutPricing, areaM2);
      const flatCutPricePerM2 = toMoneyNumber(flatCutBand?.value);
      const flatCutSubtotal = areaM2 * flatCutPricePerM2;
      baseTotal += flatCutSubtotal;
    }

    const laminationArea = printMode === "Frente e verso" ? areaM2 * 2 : areaM2;
    const laminationTotal = laminationSelected ? laminationArea * laminationPricePerM2 : 0;
    const rowDiscount = applyRowDiscount(row, baseTotal + laminationTotal + lanyardTotal + artCreationFee, quantity);

    return {
      ...baseRow,
      valid: true,
      pricePerM2,
      baseTotal,
      laminationTotal,
      lanyardTotal,
      artCreationFee,
      ...rowDiscount,
      tierLabel: tier?.label || "-",
    };
  });

  rows.forEach((row) => {
    if (row.warning) {
      warnings.push(row.warning);
    }
  });

  const activeRows = rows.filter((row) => row.active && row.valid);
  const totalQuantity = activeRows.reduce((sum, row) => sum + row.quantityValue, 0);
  const totalGeneral = activeRows.reduce((sum, row) => sum + row.total, 0);

  return {
    rows,
    activeRows,
    warnings,
    totals: {
      activeLines: activeRows.length,
      totalQuantity,
      totalGeneral,
      averageValue: totalQuantity > 0 ? totalGeneral / totalQuantity : 0,
    },
  };
}

function calculateReadyProductWorkbook(state, config) {
  const rows = state.readyProductItems.map((row, index) => {
    const quantity = toWholeNumber(row.quantity);
    const active = isReadyProductRowActive(row);
    const product = getReadyProductSelection(config, row.productType, quantity);
    const description = (row.description || "").trim();
    const minimumQuantity = toWholeNumber(product.minQuantity);
    const subtotal = product.totalPrice === null || product.totalPrice === undefined
      ? quantity * product.unitPrice
      : product.totalPrice;
    const artCreationFee = getArtCreationFee(row);
    const rowDiscount = applyRowDiscount(row, product.discontinued ? 0 : subtotal + artCreationFee, quantity);
    const packageWarning =
      active &&
      product.pricingMode === "printedBadge" &&
      quantity > 0 &&
      product.billedQuantity > quantity
        ? `Produto pronto ${index + 1}: cordão estampado vendido de 10 em 10. ${quantity} un foi calculado como ${product.billedQuantity} un.`
        : "";
    const minimumWarning =
      active && minimumQuantity > 0 && quantity > 0 && quantity < minimumQuantity
        ? `Produto pronto ${index + 1}: ${product.label} tem pedido mínimo de ${minimumQuantity} unidades.`
        : "";

    return {
      ...row,
      active,
      valid: active ? !product.discontinued && quantity > 0 && (!minimumQuantity || quantity >= minimumQuantity) : false,
      quantity,
      billedQuantity: product.billedQuantity || quantity,
      productType: product.id,
      productLabel: product.label,
      description: description || product.quoteDescription || product.label,
      artCreationFee,
      unitPrice: product.totalPrice === null || product.totalPrice === undefined || quantity <= 0 ? product.unitPrice : subtotal / quantity,
      ...rowDiscount,
      warning: active && quantity <= 0
        ? `Produto pronto ${index + 1}: informe uma quantidade maior que zero.`
        : product.discontinued && active
          ? `Produto pronto ${index + 1}: este produto foi removido. Escolha outro produto para continuar.`
          : minimumWarning || packageWarning,
    };
  });

  const activeRows = rows.filter((row) => row.active && row.valid);
  const warnings = rows.filter((row) => row.warning).map((row) => row.warning);
  const totalQuantity = activeRows.reduce((sum, row) => sum + row.quantity, 0);
  const totalGeneral = activeRows.reduce((sum, row) => sum + row.total, 0);

  return {
    rows,
    activeRows,
    warnings,
    totals: {
      activeLines: activeRows.length,
      totalQuantity,
      totalGeneral,
      averageValue: totalQuantity > 0 ? totalGeneral / totalQuantity : 0,
    },
  };
}

function isFreeQuoteRowActive(row) {
  const pricing = calculateFreeQuotePricing(row);
  return Boolean((row.itemName || "").trim() || (row.description || "").trim() || pricing.unitValue > 0 || pricing.totalValue > 0);
}

function calculateFreeQuoteWorkbook(state) {
  const rows = state.freeQuoteItems.map((row, index) => {
    const itemName = (row.itemName || "").trim();
    const description = (row.description || "").trim();
    const pricing = calculateFreeQuotePricing(row);
    const { quantity, totalValue } = pricing;
    const active = isFreeQuoteRowActive(row);
    const warning = active && !itemName
      ? `Orçamento livre ${index + 1}: digite o nome do item.`
      : active && quantity <= 0
        ? `Orçamento livre ${index + 1}: informe uma quantidade maior que zero.`
      : active && totalValue <= 0
        ? `Orçamento livre ${index + 1}: informe um valor unitário ou total maior que zero.`
        : "";

    return {
      ...row,
      active,
      valid: active && Boolean(itemName) && quantity > 0 && totalValue > 0,
      itemName,
      description,
      ...pricing,
      total: totalValue,
      warning,
    };
  });

  const activeRows = rows.filter((row) => row.active && row.valid);
  const warnings = rows.filter((row) => row.warning).map((row) => row.warning);
  const totalQuantity = activeRows.reduce((sum, row) => sum + row.quantity, 0);
  const totalGeneral = activeRows.reduce((sum, row) => sum + row.total, 0);

  return {
    rows,
    activeRows,
    warnings,
    totals: {
      activeLines: activeRows.length,
      totalQuantity,
      totalGeneral,
      averageValue: totalQuantity > 0 ? totalGeneral / totalQuantity : 0,
    },
  };
}

function calculateBusinessCardWorkbook(state, config) {
  const rows = state.businessCardItems.map((row, index) => {
    const productionType = OPTIONS.businessCardProductions.includes(row.productionType) ? row.productionType : "Laser";
    const material = getBusinessCardMaterial(row.materialId, productionType);
    const printMode = getBusinessCardValidPrintMode(material, row.printMode);
    const quantity = toWholeNumber(row.quantity);
    const active = isBusinessCardRowActive(row);
    const tier = getBusinessCardTier(material, printMode, quantity, config);
    const baseTotal = active && quantity > 0 && tier ? toMoneyNumber(tier.total) : 0;
    const extraFinish = OPTIONS.businessCardExtraFinish.includes(row.extraFinish) ? row.extraFinish : "Sem acabamento adicional";
    const extraFinishTotal = active ? calculateBusinessCardExtraFinishTotal(quantity, extraFinish) : 0;
    const artCreationFee = getArtCreationFee(row);
    const rowDiscount = applyRowDiscount(row, baseTotal + extraFinishTotal + artCreationFee, quantity);
    const warning = active && quantity <= 0
      ? `Cartão ${index + 1}: escolha uma quantidade da tabela.`
      : active && !tier
        ? `Cartão ${index + 1}: escolha uma quantidade válida para essa combinação de papel e impressão.`
        : active && extraFinish === "Com acabamento adicional" && quantity < 100
          ? `Cartão ${index + 1}: acabamento adicional tem mínimo de 100 unidades.`
        : "";

    return {
      ...row,
      active,
      valid: active ? quantity > 0 && Boolean(tier) : false,
      productionType,
      materialId: material?.id || "",
      materialLabel: material?.label || "",
      printMode,
      quantity,
      extraFinish,
      packageQuantity: tier?.quantity || 0,
      packageLabel: tier ? `${formatInteger(tier.quantity)} cartões` : "-",
      baseTotal,
      extraFinishTotal,
      artCreationFee,
      ...rowDiscount,
      warning,
    };
  });

  const activeRows = rows.filter((row) => row.active && row.valid);
  const warnings = rows.filter((row) => row.warning).map((row) => row.warning);
  const totalQuantity = activeRows.reduce((sum, row) => sum + row.quantity, 0);
  const totalGeneral = activeRows.reduce((sum, row) => sum + row.total, 0);

  return {
    rows,
    activeRows,
    warnings,
    totals: {
      activeLines: activeRows.length,
      totalQuantity,
      totalGeneral,
      averageValue: totalQuantity > 0 ? totalGeneral / totalQuantity : 0,
    },
  };
}

function calculateFlyerWorkbook(state, config) {
  const rows = state.flyerItems.map((row, index) => {
    const productionType = OPTIONS.flyerProductions.includes(row.productionType) ? row.productionType : "Laser";
    const item = getFlyerSelection(row.catalogId, productionType);
    const printMode = getFlyerValidPrintMode(item, row.printMode);
    const quantity = toWholeNumber(row.quantity);
    const active = isFlyerRowActive(row);
    const tier = getFlyerTier(item, printMode, quantity, config);
    const baseTotal = active && tier ? toMoneyNumber(tier.total) : 0;
    const foldType = OPTIONS.flyerFolds.includes(row.foldType) ? row.foldType : "Sem dobra";
    const foldTotal = active ? calculateFlyerFoldTotal(quantity, foldType) : 0;
    const artCreationFee = getArtCreationFee(row);
    const rowDiscount = applyRowDiscount(row, baseTotal + foldTotal + artCreationFee, quantity);
    const warning = active && quantity <= 0
      ? `Panfleto ${index + 1}: escolha uma quantidade da tabela.`
      : active && !tier
        ? `Panfleto ${index + 1}: escolha uma quantidade válida para essa combinação.`
        : active && foldType !== "Sem dobra" && quantity < 100
          ? `Panfleto ${index + 1}: dobra tem mínimo de 100 unidades.`
          : "";

    return {
      ...row,
      active,
      valid: active ? quantity > 0 && Boolean(tier) : false,
      productionType,
      catalogId: item?.id || "",
      paper: item?.paper || "",
      size: item?.size || "",
      printMode,
      quantity,
      foldType,
      baseTotal,
      foldTotal,
      artCreationFee,
      ...rowDiscount,
      warning,
    };
  });

  const activeRows = rows.filter((row) => row.active && row.valid);
  const warnings = rows.filter((row) => row.warning).map((row) => row.warning);
  const totalQuantity = activeRows.reduce((sum, row) => sum + row.quantity, 0);
  const totalGeneral = activeRows.reduce((sum, row) => sum + row.total, 0);

  return {
    rows,
    activeRows,
    warnings,
    totals: {
      activeLines: activeRows.length,
      totalQuantity,
      totalGeneral,
      averageValue: totalQuantity > 0 ? totalGeneral / totalQuantity : 0,
    },
  };
}

function isBlockRowActive(row) {
  return Boolean(row.description?.trim() || Number(row.quantity) > 0);
}

function getBlockCatalogByTab(tab) {
  return BLOCK_CATALOG.filter((item) => item.tab === tab);
}

function getBlockFormats(tab) {
  return [...new Set(getBlockCatalogByTab(tab).map((item) => item.format))];
}

function getBlockViasOptions(tab, format) {
  return [...new Set(getBlockCatalogByTab(tab).filter((item) => item.format === format).map((item) => Number(item.vias)))].sort((a, b) => a - b);
}

function getBlockQuantityOptions(tab, format, vias) {
  return getBlockCatalogByTab(tab)
    .filter((item) => item.format === format && Number(item.vias) === Number(vias))
    .sort((a, b) => Number(a.quantity) - Number(b.quantity));
}

function getBlockPriceItem(tab, row) {
  return getBlockCatalogByTab(tab).find((item) =>
    item.format === row.format &&
    Number(item.vias) === Number(row.vias) &&
    Number(item.quantity) === Number(row.quantity)
  ) || null;
}

function normalizeLegacyBlockFormat(format, tab) {
  if (tab === "autocopiativo" && format === "14,4x10cm") {
    return "A6";
  }
  if (tab !== "sulfite") {
    return format;
  }
  const legacyFormats = {
    "rifa 20x7 (4 por folha) - 50 folhas": "Rifa 20,4x7,2cm (4 por folha) - 50 folhas",
    "rifa 20x7 (4 por folha) - 25 folhas": "Rifa 20,4x7,2cm (4 por folha) - 25 folhas",
    "rifa 20x7 (4 por folha) - 15 folhas": "Rifa 10x14,4cm (4 por folha) - 15 folhas",
    "rifa 20x7 (4 por folha) - 10 folhas": "Rifa 10x14,4cm (4 por folha) - 10 folhas",
    "rifa 20x5,7 (5 por folha) - 50 folhas": "Rifa 20x5,8cm (5 por folha) - 50 folhas",
    "rifa 20x5,7 (5 por folha) - 25 folhas": "Rifa 20x5,8cm (5 por folha) - 25 folhas",
    "rifa 20x5,7 (5 por folha) - 15 folhas": "Rifa 20x5,8cm (5 por folha) - 15 folhas",
    "rifa 20x5,7 (5 por folha) - 10 folhas": "Rifa 20x5,8cm (5 por folha) - 10 folhas",
    "6 por folha": "Comanda (6 por folha A4)",
    "10x7cm (8 por folha)": "Comanda (8 por folha A4)",
    "A6 (10x14cm)": "A6",
  };
  return legacyFormats[format] || format;
}

function normalizeBlockRowChoice(row, tab) {
  row.format = normalizeLegacyBlockFormat(row.format, tab);
  const formats = getBlockFormats(tab);
  if (!formats.includes(row.format)) {
    row.format = formats[0] || "";
  }
  const viasOptions = getBlockViasOptions(tab, row.format);
  if (!viasOptions.includes(Number(row.vias))) {
    row.vias = viasOptions[0] || 1;
  }
  const quantityOptions = getBlockQuantityOptions(tab, row.format, row.vias);
  const quantity = toWholeNumber(row.quantity);
  if (quantity > 0 && !quantityOptions.some((item) => Number(item.quantity) === quantity)) {
    row.quantity = Number(quantityOptions[0]?.quantity) || 0;
  }
}

function buildBlockFormatOptions(tab, currentValue) {
  return getBlockFormats(tab)
    .map((format) => `<option value="${escapeHtml(format)}"${format === currentValue ? " selected" : ""}>${escapeHtml(format)}</option>`)
    .join("");
}

function buildBlockViasOptions(tab, format, currentValue) {
  return getBlockViasOptions(tab, format)
    .map((vias) => `<option value="${escapeHtml(vias)}"${Number(currentValue) === vias ? " selected" : ""}>${formatInteger(vias)} via${vias > 1 ? "s" : ""}</option>`)
    .join("");
}

function buildBlockQuantityOptions(tab, format, vias, currentValue) {
  const quantity = toWholeNumber(currentValue);
  return [
    `<option value="0"${quantity <= 0 ? " selected" : ""}>Escolher</option>`,
    ...getBlockQuantityOptions(tab, format, vias).map((item) => `<option value="${escapeHtml(item.quantity)}"${quantity === Number(item.quantity) ? " selected" : ""}>${formatInteger(item.quantity)} blocos - ${formatCurrency(item.price)}</option>`),
  ].join("");
}

function calculateBlockWorkbook(state, tab) {
  const rows = (state.blockItems?.[tab] || []).map((row, index) => {
    const quantity = toWholeNumber(row.quantity);
    const active = isBlockRowActive(row);
    const format = normalizeLegacyBlockFormat(row.format, tab);
    const priceItem = getBlockPriceItem(tab, { ...row, format });
    const baseTotal = active && priceItem ? toMoneyNumber(priceItem.price) : 0;
    const enteredArtCreationFee = getArtCreationFee(row);
    const artCreationFee = enteredArtCreationFee > 0 ? Math.max(35, enteredArtCreationFee) : 0;
    const rowDiscount = applyRowDiscount(row, baseTotal + artCreationFee, quantity);
    const warning = active && quantity <= 0
      ? `Bloco ${index + 1}: escolha uma quantidade da tabela.`
      : active && !priceItem
        ? `Bloco ${index + 1}: escolha uma combinação válida de formato, vias e quantidade.`
        : "";

    return {
      ...row,
      format,
      active,
      valid: active ? quantity > 0 && Boolean(priceItem) : false,
      quantity,
      vias: toWholeNumber(row.vias) || 1,
      measure: priceItem?.measure || "",
      sheetsPerBlock: priceItem?.sheetsPerBlock || 50,
      tabLabel: BLOCK_TAB_LABELS[tab] || "Blocos",
      baseTotal,
      artCreationFee,
      ...rowDiscount,
      warning,
    };
  });

  const activeRows = rows.filter((row) => row.active && row.valid);
  const warnings = rows.filter((row) => row.warning).map((row) => row.warning);
  const totalQuantity = activeRows.reduce((sum, row) => sum + row.quantity, 0);
  const totalGeneral = activeRows.reduce((sum, row) => sum + row.total, 0);

  return {
    rows,
    activeRows,
    warnings,
    totals: {
      activeLines: activeRows.length,
      totalQuantity,
      totalGeneral,
      averageValue: totalQuantity > 0 ? totalGeneral / totalQuantity : 0,
    },
  };
}

function getBlockQuoteDetail(row, paper) {
  return `${formatInteger(row.quantity)} blocos | ${row.format} | ${row.measure} | ${formatInteger(row.vias)} via${row.vias > 1 ? "s" : ""} | ${row.sheetsPerBlock} folhas por bloco | ${paper} | Inclui capa 120g, impressão preta, cola, picote e numeração`;
}

function calculateWorkbook(state, config) {
  const rows = state.rows.map((row) => ({
    ...row,
    productType: row.productType === "Cardápio plastificado" ? "Cardápio plastificado" : "Apostila",
    menuLaminationScope: OPTIONS.menuLaminationScopes.includes(row.menuLaminationScope) ? row.menuLaminationScope : "Todas as folhas",
    size: getValidApostilaSize(row.printType, row.size, row.productType),
    finishing: row.productType === "Cardápio plastificado" ? "Encadernação espiral" : row.finishing,
    innerPaper: getValidApostilaInnerPaper(row.innerPaper),
    quantity: toWholeNumber(row.quantity),
    pages: toWholeNumber(row.pages),
    colorPages: toWholeNumber(row.colorPages),
  }));

    const rowBase = rows.map((row) => {
    const innerBreakdown = getInnerImpressionBreakdown(row);
    const bindingSheetsPerCopy = getBindingSheetsPerCopy(row);
    const coverImpressions = getCoverImpressions(row, "cover");
    const backImpressions = getCoverImpressions(row, "back");
    return { row, innerBreakdown, bindingSheetsPerCopy, coverImpressions, backImpressions };
  });

  const aggregateInnerByKey = {};
  const aggregateCoverByPaper = {};
  const aggregateColorPagesByPaper = {};

  for (const item of rowBase) {
    const size = item.row.size;
    const pricingSize = getApostilaPricingSize(size);
    const blackWhiteKey = getPrintAggregationKey("Preto e branco", item.row.printMode, size);
    if (item.innerBreakdown.blackWhiteImpressions > 0) {
      aggregateInnerByKey[blackWhiteKey] = (aggregateInnerByKey[blackWhiteKey] || 0) + item.innerBreakdown.blackWhiteImpressions;
    }

    if (item.innerBreakdown.colorImpressions > 0 && item.innerBreakdown.normalizedColorPages > 0) {
      const colorKey = `${size}::${item.row.printType}::${getApostilaInnerPaper(item.row)}`;
      aggregateColorPagesByPaper[colorKey] = (aggregateColorPagesByPaper[colorKey] || 0) + item.innerBreakdown.colorImpressions;
    } else if (item.innerBreakdown.colorImpressions > 0 && item.row.printType !== "Preto e branco") {
      const colorKey = getPrintAggregationKey(item.row.printType, item.row.printMode, size, getApostilaInnerPaper(item.row));
      aggregateInnerByKey[colorKey] = (aggregateInnerByKey[colorKey] || 0) + item.innerBreakdown.colorImpressions;
    }

    if (item.coverImpressions > 0) {
      const coverKey = `${pricingSize}::${item.row.coverPaper}`;
      aggregateCoverByPaper[coverKey] = (aggregateCoverByPaper[coverKey] || 0) + item.coverImpressions;
    }

    if (item.backImpressions > 0) {
      const backKey = `${pricingSize}::${item.row.backCoverPaper}`;
      aggregateCoverByPaper[backKey] = (aggregateCoverByPaper[backKey] || 0) + item.backImpressions;
    }
  }

  const warnings = [];
  const groupMetaByIndex = {};
  const groupedRowsMap = {};

  rowBase.forEach((item, index) => {
    const groupName = normalizeBindingGroup(item.row.bindingGroup);
    if (!groupName || !isRowActive(item.row)) {
      return;
    }

    const groupKey = item.row.productType === "Cardápio plastificado"
      ? `${groupName}::cardapio::${item.row.size}::${item.row.menuLaminationScope}::${item.row.spiralOption}`
      : `${groupName}::apostila::${item.row.finishing}`;
    if (!groupedRowsMap[groupKey]) {
      groupedRowsMap[groupKey] = [];
    }

    groupedRowsMap[groupKey].push({ ...item, index, groupName });
  });

  const groupedNames = Object.values(groupedRowsMap).map((entries) => entries[0].groupName);
  for (const groupName of new Set(groupedNames)) {
    if (groupedNames.filter((name) => name === groupName).length > 1) {
      warnings.push(`Grupo ${groupName}: produtos, tamanhos, plastificações ou capas plásticas diferentes foram encadernados separadamente.`);
    }
  }

  for (const entries of Object.values(groupedRowsMap)) {
    const groupName = entries[0].groupName;
    const leader = entries[0];
    const finishingType = leader.row.finishing;
    const spiralOption = leader.row.spiralOption;
    const activeQuantities = entries.map((entry) => Math.max(0, entry.row.quantity)).filter((quantity) => quantity > 0);
    const quantitySet = [...new Set(activeQuantities)];
    const groupQuantity = activeQuantities.length > 0 ? Math.min(...activeQuantities) : 0;
    const sheetsPerCopy = entries.reduce((sum, entry) => sum + entry.bindingSheetsPerCopy, 0);
    const mixedFinishing = entries.some((entry) => entry.row.finishing !== finishingType);
    const mixedSpiral = entries.some((entry) => entry.row.spiralOption !== spiralOption);
    const mixedSizes = entries.some((entry) => entry.row.size !== leader.row.size);

    if (mixedFinishing) {
      warnings.push(`Grupo ${groupName}: existem tipos de acabamento diferentes. O app usou o acabamento da primeira linha do grupo.`);
    }

    if (mixedSpiral && finishingType === "Encadernação espiral") {
      warnings.push(`Grupo ${groupName}: existem opções de espiral diferentes. O app usou a opção da primeira linha do grupo.`);
    }

    if (mixedSizes && finishingType === "Encadernação espiral") {
      warnings.push(`Grupo ${groupName}: existem tamanhos diferentes. O app usou o tamanho da primeira linha para a encadernação.`);
    }

    if (quantitySet.length > 1) {
      warnings.push(`Grupo ${groupName}: as quantidades das linhas estão diferentes. O acabamento foi calculado usando a menor quantidade do grupo.`);
    }

    const groupedMenu = entries.every((entry) => entry.row.productType === "Cardápio plastificado")
      && !mixedSizes
      && entries.every((entry) => entry.row.menuLaminationScope === leader.row.menuLaminationScope);
    const menuLamination = groupedMenu
      ? calculateMenuLamination(entries.map((entry) => entry.row), groupQuantity, config)
      : null;
    if (groupedMenu && leader.row.menuLaminationScope === "Somente capas"
      && menuLamination.polasealCount === 0 && entries.some((entry) => isRowActive(entry.row))) {
      warnings.push(`Grupo ${groupName}: escolha capa ou contracapa para plastificar, ou selecione todas as folhas.`);
    }
    if (entries.some((entry) => entry.row.productType === "Cardápio plastificado") && !groupedMenu) {
      warnings.push(`Grupo ${groupName}: cardápios com tamanhos ou plastificações diferentes foram calculados separadamente para a plastificação.`);
    }

    let finishingUnit = 0;
    let finishingTotal = 0;

    if (finishingType === "Encadernação espiral") {
      finishingUnit = getSpiralUnitPrice({ ...leader.row, quantity: groupQuantity }, sheetsPerCopy, config);
      finishingTotal = groupQuantity * finishingUnit;
      if (sheetsPerCopy > 500) {
        warnings.push(`Grupo ${groupName}: a espiral vai até 500 folhas por apostila. Ajuste esse grupo manualmente.`);
      }
    } else if (finishingType === "Encadernação wire-o") {
      finishingUnit = getWireOUnitPrice(groupQuantity, sheetsPerCopy, config);
      finishingTotal = groupQuantity * finishingUnit;
      if (sheetsPerCopy > 250) {
        warnings.push(`Grupo ${groupName}: o wire-o tem preço cadastrado até 250 folhas por apostila. Ajuste esse grupo manualmente.`);
      }
    } else if (finishingType === "Livreto") {
      finishingUnit = getBookletUnitPrice(groupQuantity, config);
      finishingTotal = groupQuantity * finishingUnit;
    }

    entries.forEach((entry, entryIndex) => {
      groupMetaByIndex[entry.index] = {
        groupName,
        isLeader: entryIndex === 0,
        finishingType,
        groupQuantity,
        sheetsPerCopy,
        finishingUnit: entryIndex === 0 ? finishingUnit : 0,
        finishingTotal: entryIndex === 0 ? finishingTotal : 0,
        menuLamination: entryIndex === 0 ? menuLamination : groupedMenu ? { polasealCount: 0, total: 0 } : null,
      };
    });
  }

  const computedRows = rowBase.map((item, index) => {
    const { row, innerBreakdown, bindingSheetsPerCopy, coverImpressions, backImpressions } = item;
    const effectiveBlackWhiteQty =
      state.calcMode === "Somar quantidades"
        ? aggregateInnerByKey[getPrintAggregationKey("Preto e branco", row.printMode, row.size)] || 0
        : innerBreakdown.blackWhiteImpressions;
    const effectiveColorQty =
      row.printType !== "Preto e branco" && innerBreakdown.normalizedColorPages === 0
        ? state.calcMode === "Somar quantidades"
          ? aggregateInnerByKey[getPrintAggregationKey(row.printType, row.printMode, row.size, getApostilaInnerPaper(row))] || 0
          : innerBreakdown.colorImpressions
        : 0;

    const samePaper = row.coverPaper === row.backCoverPaper;
    const pricingSize = getApostilaPricingSize(row.size);
    const coverKey = `${pricingSize}::${row.coverPaper}`;
    const backKey = `${pricingSize}::${row.backCoverPaper}`;
    const coverPricingQty =
      state.calcMode === "Somar quantidades"
        ? aggregateCoverByPaper[coverKey] || 0
        : samePaper
          ? coverImpressions + backImpressions
          : coverImpressions;
    const backPricingQty =
      state.calcMode === "Somar quantidades"
        ? aggregateCoverByPaper[backKey] || 0
        : samePaper
          ? coverImpressions + backImpressions
          : backImpressions;

    let innerTotal = 0;
    if (innerBreakdown.blackWhiteImpressions > 0) {
      innerTotal += getBlackWhiteTotal(innerBreakdown.blackWhiteImpressions, effectiveBlackWhiteQty, config, row.printMode, row.size);
    }
    if (innerBreakdown.colorImpressions > 0) {
      if (innerBreakdown.normalizedColorPages > 0) {
        const colorKey = `${row.size}::${row.printType}::${getApostilaInnerPaper(row)}`;
        const colorPricingQty = state.calcMode === "Somar quantidades"
          ? aggregateColorPagesByPaper[colorKey] || 0
          : innerBreakdown.colorImpressions;
        const colorUnit = lookupTier(getApostilaMixedColorPricing(row, config), colorPricingQty);
        innerTotal += innerBreakdown.colorImpressions * colorUnit;
      } else {
        innerTotal += getPrintTotalByType(row.printType, innerBreakdown.colorImpressions, effectiveColorQty, config, row.printMode, row.size, getApostilaInnerPaper(row));
      }
    }
    const coverUnit = coverImpressions > 0 ? lookupTier(getApostilaCoverPricing(row, row.coverPaper, config), coverPricingQty) : 0;
    const backUnit = backImpressions > 0 ? lookupTier(getApostilaCoverPricing(row, row.backCoverPaper, config), backPricingQty) : 0;
    const coverTotal = coverImpressions * coverUnit;
    const backTotal = backImpressions * backUnit;

    let finishingUnit = 0;
    let finishingTotal = 0;
    const groupMeta = groupMetaByIndex[index];
    const hasGroupedFinishing = Boolean(groupMeta?.groupName);

    if (hasGroupedFinishing) {
      finishingUnit = groupMeta.finishingUnit;
      finishingTotal = groupMeta.finishingTotal;
    } else if (row.finishing === "Encadernação espiral") {
      finishingUnit = getSpiralUnitPrice(row, bindingSheetsPerCopy, config);
      finishingTotal = row.quantity * finishingUnit;
      if (bindingSheetsPerCopy > 500 && isRowActive(row)) {
        warnings.push(`Item ${index + 1}: a espiral vai até 500 folhas por apostila. Ajuste esse item manualmente.`);
      }
    } else if (row.finishing === "Encadernação wire-o") {
      finishingUnit = getWireOUnitPrice(row.quantity, bindingSheetsPerCopy, config);
      finishingTotal = row.quantity * finishingUnit;
      if (bindingSheetsPerCopy > 250 && isRowActive(row)) {
        warnings.push(`Item ${index + 1}: o wire-o tem preço cadastrado até 250 folhas por apostila. Ajuste esse item manualmente.`);
      }
    } else if (row.finishing === "Livreto") {
      finishingUnit = getBookletUnitPrice(row.quantity, config);
      finishingTotal = row.quantity * finishingUnit;
    }

    const menuLamination = groupMeta?.menuLamination
      || calculateMenuLamination([row], row.quantity, config);
    const artCreationFee = getArtCreationFee(row);
    const rowDiscount = applyRowDiscount(row, innerTotal + coverTotal + backTotal + finishingTotal + menuLamination.total + artCreationFee, row.quantity);

    if (row.colorPages > row.pages && isRowActive(row)) {
      warnings.push(`Item ${index + 1}: as páginas coloridas não podem ser maiores que o total de páginas. O app usou o limite da quantidade total.`);
    }
    if (!hasGroupedFinishing && row.productType === "Cardápio plastificado" && row.menuLaminationScope === "Somente capas"
      && getMenuLaminationLeavesPerCopy(row) === 0 && isRowActive(row)) {
      warnings.push(`Item ${index + 1}: escolha capa ou contracapa para plastificar, ou selecione todas as folhas.`);
    }

    return {
      ...row,
      active: isRowActive(row),
      innerImpressions: innerBreakdown.totalImpressions,
      blackWhiteImpressions: innerBreakdown.blackWhiteImpressions,
      colorImpressions: innerBreakdown.colorImpressions,
      colorPages: innerBreakdown.normalizedColorPages,
      blackWhitePages: innerBreakdown.blackWhitePagesPerCopy,
      bindingSheetsPerCopy,
      coverImpressions,
      backImpressions,
      innerTotal,
      coverTotal,
      backTotal,
      bindingGroup: normalizeBindingGroup(row.bindingGroup),
      bindingGroupLeader: Boolean(groupMeta?.isLeader),
      groupedFinishing: hasGroupedFinishing,
      groupedSheetsPerCopy: groupMeta?.sheetsPerCopy || 0,
      groupedQuantity: groupMeta?.groupQuantity || 0,
      finishingUnit,
      finishingTotal,
      menuPolasealCount: menuLamination.polasealCount,
      menuLaminationTotal: menuLamination.total,
      artCreationFee,
      ...rowDiscount,
    };
  });

  const activeRows = computedRows.filter((row) => row.active);
  const totalQuantity = activeRows.reduce((sum, row) => sum + row.quantity, 0);
  const totalGeneral = activeRows.reduce((sum, row) => sum + row.total, 0);
  const averageValue = totalQuantity > 0 ? totalGeneral / totalQuantity : 0;

  return {
    rows: computedRows,
    activeRows,
    totals: {
      activeLines: activeRows.length,
      totalQuantity,
      totalGeneral,
      averageValue,
    },
    warnings,
  };
}

function summarizeApostilaPages(rows) {
  const byType = new Map();
  const bySizeAndType = new Map();
  const groups = new Map();
  let totalPages = 0;

  function add(map, key, details, pages) {
    const existing = map.get(key);
    if (existing) existing.pages += pages;
    else map.set(key, { ...details, pages });
  }

  rows.forEach((row) => {
    const quantity = Math.max(0, toWholeNumber(row.quantity));
    const pagesPerCopy = Math.max(0, toWholeNumber(row.pages));
    if (!isRowActive(row) || !quantity || !pagesPerCopy) return;
    const size = getValidApostilaSize(row.printType, row.size, row.productType);
    const groupName = normalizeBindingGroup(row.bindingGroup);
    const colorPages = row.printType === "Preto e branco" ? 0 : getNormalizedColorPages(row);
    const parts = colorPages > 0
      ? [["Preto e branco", pagesPerCopy - colorPages], [row.printType, colorPages]]
      : [[row.printType, pagesPerCopy]];

    parts.forEach(([printType, pages]) => {
      const count = pages * quantity;
      if (!count) return;
      add(byType, printType, { printType }, count);
      add(bySizeAndType, `${size}::${printType}`, { size, printType }, count);
      totalPages += count;
      if (!groupName) return;
      if (!groups.has(groupName)) groups.set(groupName, { name: groupName, pages: 0, bySizeAndType: new Map() });
      const group = groups.get(groupName);
      group.pages += count;
      add(group.bySizeAndType, `${size}::${printType}`, { size, printType }, count);
    });
  });

  const sortedTotals = (map) => [...map.values()].sort((a, b) =>
    (a.size || "").localeCompare(b.size || "", "pt-BR") || a.printType.localeCompare(b.printType, "pt-BR"));
  return {
    totalPages,
    byType: sortedTotals(byType),
    bySizeAndType: sortedTotals(bySizeAndType),
    byGroup: [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
      .map((group) => ({ name: group.name, pages: group.pages, bySizeAndType: sortedTotals(group.bySizeAndType) })),
  };
}

function createApostilaPageSummaryMarkup(summary, calcMode) {
  if (!summary.totalPages) return '<p class="helper-text">Preencha páginas e quantidade para ver os totais.</p>';
  const pageList = (entries, withSize = false) => `<ul class="apostila-page-list">${entries.map((entry) => `
    <li><span>${withSize ? `${escapeHtml(entry.size)} · ` : ""}${escapeHtml(entry.printType)}</span><strong>${formatInteger(entry.pages)} páginas</strong></li>
  `).join("")}</ul>`;
  return `
    <p class="apostila-page-total">Total do miolo: <strong>${formatInteger(summary.totalPages)} páginas</strong></p>
    <div class="apostila-page-grid">
      <section><h3>Por tipo de impressão</h3>${pageList(summary.byType)}</section>
      <section><h3>Por tamanho e tipo</h3>${pageList(summary.bySizeAndType, true)}</section>
    </div>
    ${summary.byGroup.length ? `<div class="apostila-group-summary"><h3>Por grupo</h3><div class="apostila-page-grid">${summary.byGroup.map((group) => `
      <section><h4>${escapeHtml(group.name)} · ${formatInteger(group.pages)} páginas</h4>${pageList(group.bySizeAndType, true)}</section>
    `).join("")}</div></div>` : ""}
    ${calcMode === "Somar quantidades" ? '<p class="helper-text">As faixas de preço somam impressões do mesmo tamanho e tipo; papéis laser diferentes mantêm suas próprias tabelas.</p>' : ""}
  `;
}

function calculateColorPrintWorkbook(state, config) {
  const warnings = [];

  const computedRows = state.colorPrintItems.map((row, index) => {
    normalizeColorPrintRowBySize(row);
    const widthCm = toDecimalNumber(row.widthMm);
    const heightCm = toDecimalNumber(row.heightMm);
    const widthMm = widthCm * 10;
    const heightMm = heightCm * 10;
    const rawBleedMm = Math.max(0, toDecimalNumber(row.bleedMm));
    const quantity = toWholeNumber(row.quantity);
    const active = isColorPrintRowActive(row);
    const sheet = getColorPrintSheetDefinition(row.size, config, row.paperType, row.specialCut);
    const pricingMap = sheet.pricingMap || config.colorPrintPricing;
    const sizeLabel = sheet.label || row.size || "A4";
    const predefinedSize = isPredefinedColorPrintSize(sheet.key);
    const bleedMm = predefinedSize ? 0 : rawBleedMm;
    const effectiveWidth = predefinedSize ? sheet.widthMm : widthMm + (bleedMm * 2);
    const effectiveHeight = predefinedSize ? sheet.heightMm : heightMm + (bleedMm * 2);

    if (sheet.key === "custom" && (sheet.widthMm <= 0 || sheet.heightMm <= 0)) {
      if (active) {
        warnings.push(`Impresso ${index + 1}: configure a área imprimível do tamanho personalizado antes de calcular.`);
      }
    }

    if (!predefinedSize && ((effectiveWidth > sheet.widthMm && effectiveWidth > sheet.heightMm) || (effectiveHeight > sheet.heightMm && effectiveHeight > sheet.widthMm))) {
      if (active) {
        warnings.push(`Impresso ${index + 1}: o tamanho informado não cabe em uma folha ${sizeLabel}.`);
      }
    }

    if ((!predefinedSize && (effectiveWidth <= 0 || effectiveHeight <= 0)) || quantity <= 0 || (sheet.key === "custom" && (sheet.widthMm <= 0 || sheet.heightMm <= 0))) {
      return {
        ...row,
        widthMm: widthCm,
        heightMm: heightCm,
        bleedMm,
        effectiveWidth,
        effectiveHeight,
        active,
        sheetSizeLabel: sizeLabel,
        pricingSizeLabel: sizeLabel,
        itemsPerSheet: 0,
        a4Sheets: 0,
        a4Impressions: 0,
        printTotal: 0,
        suggestedCutPrice: 0,
        finalCutPrice: row.cutPriceOverride === "" ? 0 : toMoneyNumber(row.cutPriceOverride),
        colorExtrasTotal: 0,
        colorExtrasSummary: "",
        laminationFitDescription: "",
        polasealLabel: "-",
        polasealUtilization: "Informe as medidas",
        artCreationFee: getArtCreationFee(row),
        ...applyRowDiscount(row, (row.cutPriceOverride === "" ? 0 : toMoneyNumber(row.cutPriceOverride)) + getArtCreationFee(row), quantity),
        estimatedCuts: 0,
      };
    }

    const fit = predefinedSize
      ? { itemsPerSheet: 1, cols: 1, rows: 1, rotated: false }
      : getBestFitOnSheet(sheet.widthMm, sheet.heightMm, effectiveWidth, effectiveHeight);
    if (fit.itemsPerSheet <= 0) {
      if (active) {
        warnings.push(`Impresso ${index + 1}: o tamanho informado não cabe em uma folha ${sizeLabel}.`);
      }
      return {
        ...row,
        widthMm: widthCm,
        heightMm: heightCm,
        bleedMm,
        effectiveWidth,
        effectiveHeight,
        active,
        sheetSizeLabel: sizeLabel,
        pricingSizeLabel: sizeLabel,
        itemsPerSheet: 0,
        a4Sheets: 0,
        a4Impressions: 0,
        printTotal: 0,
        suggestedCutPrice: 0,
        finalCutPrice: row.cutPriceOverride === "" ? 0 : toMoneyNumber(row.cutPriceOverride),
        colorExtrasTotal: 0,
        colorExtrasSummary: "",
        laminationFitDescription: "",
        polasealLabel: "-",
        polasealUtilization: "Não cabe",
        artCreationFee: getArtCreationFee(row),
        ...applyRowDiscount(row, (row.cutPriceOverride === "" ? 0 : toMoneyNumber(row.cutPriceOverride)) + getArtCreationFee(row), quantity),
        estimatedCuts: 0,
      };
    }

    const sides = row.printMode === "Frente e verso" ? 2 : 1;
    const a4Sheets = predefinedSize ? quantity : Math.ceil(quantity / fit.itemsPerSheet);
    const a4Impressions = predefinedSize ? quantity * sides : a4Sheets * sides;
    const pricingKey = getColorPaperPricingKey(row.paperType);
    const magnetPricing = row.paperType === "Ímã de geladeira";
    const pricingTiers = magnetPricing ? config.colorPrintPricing[pricingKey] : pricingMap[pricingKey];
    const specialPaper = row.specialCut ? getSpecialCutPaper(row.paperType) : null;
    const specialTiers = specialPaper ? config.colorSpecialCutPricing?.[specialPaper.key] : null;
    const printUnit = specialPaper
      ? lookupTier(specialTiers, a4Sheets)
      : lookupTier(pricingTiers, magnetPricing ? a4Sheets : a4Impressions) * (magnetPricing && sheet.key === "A3" ? 2 : 1);
    const specialCutPrintTotal = specialPaper ? a4Sheets * printUnit : 0;
    const backPrintTotal = specialPaper && sides === 2 ? a4Sheets * lookupTier(pricingTiers, a4Sheets) : 0;
    const printTotal = specialPaper ? specialCutPrintTotal + backPrintTotal : a4Impressions * printUnit;
    const estimatedCuts = predefinedSize ? 0 : estimateCuts(fit.cols, fit.rows);
    let suggestedCutPrice = 0;

    if (!specialPaper && !predefinedSize && fit.itemsPerSheet > 1 && estimatedCuts > 0) {
      if (a4Sheets <= 5) {
        suggestedCutPrice = lookupSmallJobCutValue(config.cutPricing, fit.itemsPerSheet);
      } else {
        suggestedCutPrice = estimatedCuts * Number(config.cutPricing.aboveFiveSheetsPerCut || 0);
      }
    }

    const finalCutPrice = specialPaper ? 0 : row.cutPriceOverride === "" ? suggestedCutPrice : toMoneyNumber(row.cutPriceOverride);
    const colorExtras = calculateColorExtras(row, effectiveWidth, effectiveHeight, quantity, config);
    const artCreationFee = getArtCreationFee(row);
    const rowDiscount = applyRowDiscount(row, printTotal + finalCutPrice + colorExtras.total + artCreationFee, quantity);

    return {
      ...row,
      widthMm: widthCm,
      heightMm: heightCm,
      bleedMm,
      effectiveWidth,
      effectiveHeight,
      active,
      sheetSizeLabel: sizeLabel,
      pricingSizeLabel: sizeLabel,
      itemsPerSheet: fit.itemsPerSheet,
      a4Sheets,
      a4Impressions,
      printTotal,
      specialCutPrintTotal,
      backPrintTotal,
      suggestedCutPrice,
      finalCutPrice,
      colorExtrasTotal: colorExtras.total,
      colorExtrasSummary: colorExtras.summary,
      laminationFitDescription: colorExtras.laminationFit.description,
      polasealLabel: colorExtras.laminationFit.best?.label || "-",
      polasealUtilization: colorExtras.laminationFit.best?.itemsPerSheet > 0
        ? `${formatInteger(colorExtras.laminationFit.best.itemsPerSheet)} por Polaseal${colorExtras.laminationFit.best.rotated ? " (girado)" : ""}`
        : "Não cabe",
      artCreationFee,
      ...rowDiscount,
      estimatedCuts,
    };
  });

  if (state.colorPrintCalcMode === "Somar mesmo papel") {
    const groupKey = (row) => JSON.stringify([row.paperType, row.specialCut ? "especial" : "comum", row.specialCut ? getSpecialCutPaper(row.paperType)?.size : row.size === "A3" || usesHeavyCoucheSheet(row.paperType) ? "A3" : "A4"]);
    const groups = new Map();
    const backGroups = new Map();
    for (const row of computedRows) {
      if (!row.active || row.a4Impressions <= 0) continue;
      const key = groupKey(row);
      const tierQuantity = row.specialCut || row.paperType === "Ímã de geladeira" ? row.a4Sheets : row.a4Impressions;
      groups.set(key, (groups.get(key) || 0) + tierQuantity);
      if (row.specialCut && row.printMode === "Frente e verso") {
        backGroups.set(key, (backGroups.get(key) || 0) + row.a4Sheets);
      }
    }
    for (const row of computedRows) {
      if (!row.active || row.a4Impressions <= 0) continue;
      const sheet = getColorPrintSheetDefinition(row.size, config, row.paperType, row.specialCut);
      const pricingKey = getColorPaperPricingKey(row.paperType);
      const magnetPricing = row.paperType === "Ímã de geladeira";
      const specialPaper = row.specialCut ? getSpecialCutPaper(row.paperType) : null;
      const tiers = specialPaper ? config.colorSpecialCutPricing?.[specialPaper.key] : magnetPricing ? config.colorPrintPricing[pricingKey] : sheet.pricingMap[pricingKey];
      const printUnit = lookupTier(tiers, groups.get(groupKey(row))) * (!specialPaper && magnetPricing && sheet.key === "A3" ? 2 : 1);
      row.specialCutPrintTotal = specialPaper ? row.a4Sheets * printUnit : 0;
      row.backPrintTotal = specialPaper && row.printMode === "Frente e verso"
        ? row.a4Sheets * lookupTier(sheet.pricingMap[pricingKey], backGroups.get(groupKey(row)))
        : 0;
      row.printTotal = specialPaper ? row.specialCutPrintTotal + row.backPrintTotal : row.a4Impressions * printUnit;
      Object.assign(row, applyRowDiscount(row,
        row.printTotal + row.finalCutPrice + row.colorExtrasTotal + row.artCreationFee,
        toWholeNumber(row.quantity)));
    }
  }

  const activeRows = computedRows.filter((row) => row.active);
  const totalQuantity = activeRows.reduce((sum, row) => sum + toWholeNumber(row.quantity), 0);
  const totalGeneral = activeRows.reduce((sum, row) => sum + row.total, 0);
  const averageValue = totalQuantity > 0 ? totalGeneral / totalQuantity : 0;

  return {
    rows: computedRows,
    activeRows,
    totals: {
      activeLines: activeRows.length,
      totalQuantity,
      totalGeneral,
      averageValue,
    },
    warnings,
  };
}

function getM2Tier(productId, areaM2) {
  const product = M2_PRODUCTS.find((item) => item.id === productId) || M2_PRODUCTS[0];
  return product.tiers.find((tier) => areaM2 <= tier.maxArea) || product.tiers[product.tiers.length - 1];
}

function calculateM2Workbook(state) {
  const warnings = [];
  const rows = state.m2Items.map((row, index) => {
    const product = M2_PRODUCTS.find((item) => item.id === row.productId) || M2_PRODUCTS[0];
    const widthMm = toDecimalNumber(row.widthMm);
    const heightMm = toDecimalNumber(row.heightMm);
    const quantity = toWholeNumber(row.quantity);
    const unitAreaM2 = widthMm > 0 && heightMm > 0 ? (widthMm * heightMm) / 1000000 : 0;
    const unitEffectiveArea = row.includeBleed ? ((widthMm + 4) * (heightMm + 4)) / 1000000 : unitAreaM2;
    const areaM2 = unitAreaM2 * quantity;
    const effectiveArea = unitEffectiveArea * quantity;
    const tier = getM2Tier(product.id, effectiveArea);
    const extraCharge = toMoneyNumber(typeof row.extraCharge !== "undefined" ? row.extraCharge : row.finishingExtra);
    const artCreationFee = toMoneyNumber(row.artCreationFee);
    const fixedCharges = extraCharge + artCreationFee;
    const tierValue = Number(tier?.value || 0);
    const subtotal = effectiveArea * tierValue;
    const unitValue = quantity > 0 ? subtotal / quantity : 0;
    const total = subtotal + fixedCharges;
    const active = widthMm > 0 && heightMm > 0 && quantity > 0;

    if (active && effectiveArea <= 0) {
      warnings.push(`Item m² ${index + 1}: informe largura e altura válidas.`);
    }

    return {
      ...row,
      productLabel: product.label,
      material: product.material,
      print: product.print,
      finishingLabel: product.finishing,
      widthMm,
      heightMm,
      quantity,
      areaM2,
      effectiveArea,
      tierLabel: tier?.maxArea === Infinity ? "acima do intervalo" : `até ${tier.maxArea} m²`,
      tierValue,
      configuredFinishExtra: 0,
      configuredFinishExtraTotal: 0,
      extraCharge,
      artCreationFee,
      fixedCharges,
      unitValue,
      subtotal,
      total,
      active,
    };
  });

  const activeRows = rows.filter((row) => row.active);
  const totalQuantity = activeRows.reduce((sum, row) => sum + row.quantity, 0);
  const totalGeneral = activeRows.reduce((sum, row) => sum + row.total, 0);

  return {
    rows,
    activeRows,
    totals: {
      activeLines: activeRows.length,
      totalQuantity,
      totalGeneral,
      averageValue: totalQuantity > 0 ? totalGeneral / totalQuantity : 0,
    },
    warnings,
  };
}

function isM2MinimumBand(tier) {
  const label = String(tier?.label || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  return label.includes("valor minimo");
}

function getM2MinimumValue(pricing) {
  const minimumRow = Array.isArray(pricing)
    ? pricing.find(isM2MinimumBand)
    : null;
  return Number(minimumRow?.value || 30);
}

function getM2PricingBand(pricing, areaM2) {
  if (!Array.isArray(pricing) || pricing.length === 0) {
    return null;
  }

  const bands = pricing.filter((tier) => !isM2MinimumBand(tier));
  return bands.find((tier) => areaM2 <= Number(tier.min || 0)) || bands[bands.length - 1] || null;
}

function calculateM2WorkbookFromConfig(state, config) {
  const warnings = [];
  const catalog = getM2Catalog(config);
  const baseRows = state.m2Items.map((row, index) => {
    const product = catalog.find((item) => item.id === row.productId) || catalog[0];
    const pricing = config.m2Pricing?.[product.pricingKey || product.configKey] || [];
    const measureFactor = row.measureUnit === "m" ? 1000 : 10;
    const widthInput = toDecimalNumber(row.widthMm);
    const heightInput = toDecimalNumber(row.heightMm);
    const widthMm = widthInput * measureFactor;
    const heightMm = heightInput * measureFactor;
    const bleedMm = Number(product.bleedMm || 0);
    const pricingWidthMm = widthMm + bleedMm;
    const pricingHeightMm = heightMm + bleedMm;
    const quantity = toWholeNumber(row.quantity);
    const unitDisplayAreaM2 = widthMm > 0 && heightMm > 0 ? (widthMm * heightMm) / 1000000 : 0;
    const unitPricingAreaM2 = pricingWidthMm > 0 && pricingHeightMm > 0 ? (pricingWidthMm * pricingHeightMm) / 1000000 : 0;
    const displayAreaM2 = unitDisplayAreaM2 * quantity;
    const areaM2 = unitPricingAreaM2 * quantity;
    const tier = getM2PricingBand(pricing, areaM2);
    const pricePerM2 = Number(tier?.value || 0);
    const active = widthMm > 0 && heightMm > 0 && quantity > 0;
    const configuredFinishExtraTotal = active ? calculateM2FinishTotal(row, product, config, quantity) : 0;
    const configuredFinishExtra = quantity > 0 ? configuredFinishExtraTotal / quantity : 0;
    const laserCutExtraTotal = calculateM2FinishExtra(row, product, config, M2_LASER_CUT_FINISH_ID) * quantity;
    const extraCharge = toMoneyNumber(typeof row.extraCharge !== "undefined" ? row.extraCharge : row.finishingExtra);
    const artCreationFee = toMoneyNumber(row.artCreationFee);
    const fixedCharges = extraCharge + artCreationFee;
    const finishingExtra = configuredFinishExtra;
    const materialSubtotal = areaM2 * pricePerM2;
    const subtotal = materialSubtotal + configuredFinishExtraTotal;
    const unitValue = quantity > 0 ? subtotal / quantity : 0;
    const total = subtotal + fixedCharges;

    if (active && areaM2 <= 0) {
      warnings.push(`Item m² ${index + 1}: informe largura e altura válidas.`);
    }

    return {
      ...row,
      productLabel: product.label,
      mediaLabel: getM2MediaLabel(row, config),
      finishIds: Array.isArray(row.finishIds) ? row.finishIds : [],
      finishSummary: getM2FinishSummary(row, config).join(" | "),
      widthMm: widthInput,
      heightMm: heightInput,
      quantity,
      areaM2: displayAreaM2,
      effectiveArea: areaM2,
      tierLabel: tier?.label || "",
      tierValue: pricePerM2,
      configuredFinishExtra,
      configuredFinishExtraTotal,
      materialSubtotal,
      laserCutExtraTotal,
      extraCharge,
      artCreationFee,
      fixedCharges,
      finishingExtra,
      unitValue,
      subtotal,
      total,
      active,
    };
  });

  const shouldGroupSameMaterials = state.m2CalcMode === "Somar materiais iguais";
  const materialKey = (row) => JSON.stringify([row.productId, row.mediaId || ""]);
  const pricingAreaByMaterial = {};
  for (const row of baseRows) {
    if (!row.active) continue;
    const key = materialKey(row);
    pricingAreaByMaterial[key] = (pricingAreaByMaterial[key] || 0) + row.effectiveArea;
  }

  const rows = baseRows.map((row) => {
    if (!row.active) {
      return row;
    }

    const catalogProduct = catalog.find((item) => item.id === row.productId) || catalog[0];
    const pricing = config.m2Pricing?.[catalogProduct.pricingKey || catalogProduct.configKey] || [];
    const pricingArea = shouldGroupSameMaterials ? pricingAreaByMaterial[materialKey(row)] || row.effectiveArea : row.effectiveArea;
    const tier = getM2PricingBand(pricing, pricingArea);
    const pricePerM2 = Number(tier?.value || 0);
    const materialSubtotal = row.effectiveArea * pricePerM2;
    const subtotal = materialSubtotal + row.configuredFinishExtraTotal;
    const unitValue = row.quantity > 0 ? subtotal / row.quantity : 0;
    const total = subtotal + row.fixedCharges;

    return {
      ...row,
      tierLabel: tier?.label || "",
      tierValue: pricePerM2,
      materialSubtotal,
      subtotal,
      unitValue,
      total,
      groupedPricingArea: pricingArea,
    };
  });

  const totalsByMaterial = {};
  const materialTotalsByMaterial = {};
  const finishTotalsByMaterial = {};
  const fixedTotalsByMaterial = {};
  for (const row of rows) {
    if (!row.active) continue;
    if (shouldGroupSameMaterials) {
      const key = materialKey(row);
      totalsByMaterial[key] = (totalsByMaterial[key] || 0) + row.total;
      materialTotalsByMaterial[key] = (materialTotalsByMaterial[key] || 0) + row.materialSubtotal;
      finishTotalsByMaterial[key] = (finishTotalsByMaterial[key] || 0) + row.configuredFinishExtraTotal;
      fixedTotalsByMaterial[key] = (fixedTotalsByMaterial[key] || 0) + row.fixedCharges;
    }
  }

  const firstActiveIndexByMaterial = {};
  rows.forEach((row, index) => {
    const key = materialKey(row);
    if (shouldGroupSameMaterials && row.active && typeof firstActiveIndexByMaterial[key] === "undefined") {
      firstActiveIndexByMaterial[key] = index;
    }
  });

  const rowsWithMinimum = rows.map((row, index) => {
    const product = M2_CATALOG.find((item) => item.id === row.productId) || M2_CATALOG[0];
    const minimumValue = getM2MinimumValue(config.m2Pricing?.[product.pricingKey || product.configKey] || []);

    if (!shouldGroupSameMaterials) {
      const minimumApplied = row.active && row.materialSubtotal > 0 && row.materialSubtotal < minimumValue;
      const adjustedBase = (minimumApplied ? minimumValue : row.materialSubtotal) + row.configuredFinishExtraTotal;
      return {
        ...row,
        total: row.active ? adjustedBase + row.fixedCharges : 0,
        groupTotal: row.total,
        groupBaseTotal: row.subtotal,
        groupFixedTotal: row.fixedCharges,
        minimumTotal: adjustedBase + row.fixedCharges,
        minimumApplied,
      };
    }

    const key = materialKey(row);
    const groupTotal = totalsByMaterial[key] || 0;
    const groupMaterialTotal = materialTotalsByMaterial[key] || 0;
    const groupFinishTotal = finishTotalsByMaterial[key] || 0;
    const groupBaseTotal = groupMaterialTotal + groupFinishTotal;
    const groupFixedTotal = fixedTotalsByMaterial[key] || 0;
    const minimumApplied = groupMaterialTotal > 0 && groupMaterialTotal < minimumValue;
    const adjustedGroupBaseTotal = (minimumApplied ? minimumValue : groupMaterialTotal) + groupFinishTotal;
    const displayTotal = row.active
      ? minimumApplied
        ? firstActiveIndexByMaterial[key] === index
          ? minimumValue + row.configuredFinishExtraTotal + row.fixedCharges
          : row.configuredFinishExtraTotal + row.fixedCharges
        : row.total
      : 0;

    return {
      ...row,
      total: displayTotal,
      groupTotal,
      groupBaseTotal,
      groupFixedTotal,
      minimumTotal: adjustedGroupBaseTotal + groupFixedTotal,
      minimumApplied: row.active && minimumApplied,
    };
  });

  const discountedRows = rowsWithMinimum.map((row) => ({
    ...row,
    ...applyRowDiscount(row, row.active ? row.total : 0, row.quantity),
  }));

  const activeRows = discountedRows.filter((row) => row.active);
  const totalQuantity = activeRows.reduce((sum, row) => sum + row.quantity, 0);
  const totalGeneral = activeRows.reduce((sum, row) => sum + row.total, 0);

  return {
    rows: discountedRows,
    activeRows,
    totals: {
      activeLines: activeRows.length,
      totalQuantity,
      totalGeneral,
      averageValue: totalQuantity > 0 ? totalGeneral / totalQuantity : 0,
    },
    warnings,
  };
}

function getLinearMeterMaterialWidthCm(widthLabel) {
  const normalized = String(widthLabel || "").trim().toLowerCase().replace(",", ".");
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return normalized.includes("cm") ? value : value * 100;
}

function getLinearMeterLayout(widthCm, heightCm, quantity, materialWidthCm) {
  const orientations = [
    { itemWidthCm: widthCm, itemHeightCm: heightCm, rotated: false },
    { itemWidthCm: heightCm, itemHeightCm: widthCm, rotated: true },
  ]
    .filter((orientation) => orientation.itemWidthCm > 0 && orientation.itemHeightCm > 0 && orientation.itemWidthCm <= materialWidthCm)
    .map((orientation) => {
      const columns = Math.floor(materialWidthCm / orientation.itemWidthCm);
      const rows = Math.ceil(quantity / columns);
      return {
        ...orientation,
        columns,
        rows,
        linearMeters: (rows * orientation.itemHeightCm) / 100,
      };
    });

  return orientations.sort((first, second) => first.linearMeters - second.linearMeters)[0] || null;
}

function calculateLinearMeterRow(source, index, config) {
  const catalog = getLinearMeterCatalog(config);
  const product = getLinearMeterProduct(source.productType, config);
  const variant = getLinearMeterVariant(product, source.variantType);
  const widthCm = Math.max(0, toDecimalNumber(source.widthCm));
  const heightCm = Math.max(0, toDecimalNumber(source.heightCm));
  const quantity = Math.max(0, toWholeNumber(source.quantity));
  const materialWidthCm = getLinearMeterMaterialWidthCm(product?.widthLabel);
  const hasDimensions = widthCm > 0 || heightCm > 0 || quantity > 0;
  const layout = widthCm > 0 && heightCm > 0 && quantity > 0
    ? getLinearMeterLayout(widthCm, heightCm, quantity, materialWidthCm)
    : null;
  const linearMeters = layout?.linearMeters || (hasDimensions ? 0 : Math.max(0, toDecimalNumber(source.linearMeters)));
  const artCreationFee = getArtCreationFee(source);
  const active = isLinearMeterRowActive(source);

  const baseRow = {
    ...source,
    active,
    valid: false,
    productType: product?.id || catalog[0]?.id || "",
    productLabel: product?.label || "",
    variantType: variant?.id || "",
    variantLabel: variant?.label || "",
    fixedWidthLabel: product?.widthLabel || "Não definida",
    widthCm,
    heightCm,
    quantity,
    materialWidthCm,
    columns: layout?.columns || 0,
    rows: layout?.rows || 0,
    rotated: Boolean(layout?.rotated),
    linearMeters,
    artCreationFee,
    baseTotal: 0,
    subtotalBeforeDiscount: 0,
    discountAmount: 0,
    discountDescription: "",
    total: 0,
    unitValue: 0,
    warning: "",
  };

  if (!active) {
    return baseRow;
  }

  if (hasDimensions && (widthCm <= 0 || heightCm <= 0 || quantity <= 0)) {
    return {
      ...baseRow,
      warning: `Item ${String(index + 1).padStart(2, "0")}: informe largura, altura e quantidade maiores que zero.`,
    };
  }

  if (hasDimensions && !layout) {
    return {
      ...baseRow,
      warning: materialWidthCm <= 0
        ? `Item ${String(index + 1).padStart(2, "0")}: configure a largura do material para calcular o encaixe ou informe a metragem diretamente.`
        : `Item ${String(index + 1).padStart(2, "0")}: a peça não cabe na largura de ${product?.widthLabel || "material"}.`,
    };
  }

  if (linearMeters <= 0) {
    return {
      ...baseRow,
      warning: `Item ${String(index + 1).padStart(2, "0")}: informe largura, altura e quantidade maiores que zero.`,
    };
  }

  let baseTotal = 0;

  if (product?.id === "dtf-textil") {
    const tiers = Array.isArray(variant?.tiers) ? variant.tiers : [];
    const selectedTier = tiers.find((tier) => linearMeters <= tier.upTo) || tiers[tiers.length - 1];
    const materialTotal = Math.max(toMoneyNumber(variant?.minimumOrder), linearMeters * toMoneyNumber(selectedTier?.rate));
    const applicationTotal = linearMeters * toMoneyNumber(selectedTier?.applicationRate);
    baseTotal = materialTotal + applicationTotal;
  } else if (product?.id === "dtf-uv") {
    if (linearMeters <= 0.5) {
      baseTotal = toMoneyNumber(variant?.minimumHalfMeter);
    } else if (linearMeters <= 1) {
      baseTotal = toMoneyNumber(variant?.oneMeterTotal);
    } else if (linearMeters <= 3) {
      baseTotal = linearMeters * toMoneyNumber(variant?.rateUpTo3m);
    } else {
      baseTotal = linearMeters * toMoneyNumber(variant?.rateAbove3m);
    }
  } else if (product?.rateUpTo3m !== undefined && product?.rateAbove3m !== undefined) {
    const rate = linearMeters <= 3 ? product.rateUpTo3m : product.rateAbove3m;
    baseTotal = Math.max(toMoneyNumber(product.minimumOrder), linearMeters * toMoneyNumber(rate));
  } else {
    baseTotal = Math.max(toMoneyNumber(product?.minimumOrder), linearMeters * toMoneyNumber(product?.rate));
  }

  const subtotalBeforeDiscount = baseTotal + artCreationFee;

  return {
    ...baseRow,
    valid: true,
    baseTotal,
    ...applyRowDiscount(source, subtotalBeforeDiscount, linearMeters),
  };
}

function getLinearMeterCombinedLayout(groupRows, materialWidthCm) {
  const standaloneCm = groupRows.reduce((sum, { row }) => sum + row.linearMeters * 100, 0);
  const totalPieces = groupRows.reduce((sum, { row }) => sum + (row.columns > 0 ? row.quantity : 0), 0);
  if (totalPieces > 250) {
    return { linearMeters: Math.round(standaloneCm * 10000) / 1000000, standaloneMeters: Math.round(standaloneCm * 10000) / 1000000, placements: [], previewLimited: true };
  }
  const pieces = [];
  for (const { row, index } of groupRows) {
    if (row.widthCm <= 0 || row.heightCm <= 0 || row.quantity <= 0) continue;
    for (let piece = 0; piece < row.quantity; piece += 1) {
      pieces.push({ width: row.widthCm, height: row.heightCm, index });
    }
  }

  const makeSeparatePlacements = () => {
    const placements = [];
    let top = 0;
    for (const { row, index } of groupRows) {
      if (row.columns > 0 && row.rows > 0) {
        const width = row.rotated ? row.heightCm : row.widthCm;
        const height = row.rotated ? row.widthCm : row.heightCm;
        for (let piece = 0; piece < Math.min(row.quantity, 250 - placements.length); piece += 1) {
          placements.push({ x: (piece % row.columns) * width, y: top + Math.floor(piece / row.columns) * height, width, height, index });
        }
      } else if (row.linearMeters > 0 && materialWidthCm > 0 && placements.length < 250) {
        placements.push({ x: 0, y: top, width: materialWidthCm, height: row.linearMeters * 100, index });
      }
      top += row.linearMeters * 100;
    }
    return placements;
  };

  const manualRows = groupRows.filter(({ row }) => row.columns <= 0 || row.rows <= 0);
  let best = { height: standaloneCm, placements: makeSeparatePlacements() };
  if (materialWidthCm > 0 && pieces.length > 0) {
    const sorters = [
      (a, b) => b.width * b.height - a.width * a.height || Math.max(b.width, b.height) - Math.max(a.width, a.height),
      (a, b) => Math.max(b.width, b.height) - Math.max(a.width, a.height) || b.width * b.height - a.width * a.height,
      (a, b) => Math.min(b.width, b.height) - Math.min(a.width, a.height) || b.width * b.height - a.width * a.height,
    ];
    for (const sorter of sorters) {
      const placed = [];
      let height = 0;
      for (const piece of [...pieces].sort(sorter)) {
        let choice = null;
        const orientations = [{ width: piece.width, height: piece.height }];
        if (piece.width !== piece.height) orientations.push({ width: piece.height, height: piece.width });
        for (const orientation of orientations) {
          if (orientation.width > materialWidthCm) continue;
          const positions = new Set([0, materialWidthCm - orientation.width]);
          for (const placedPiece of placed) {
            positions.add(placedPiece.x + placedPiece.width);
            positions.add(placedPiece.x - orientation.width);
          }
          for (const x of positions) {
            if (x < -1e-7 || x + orientation.width > materialWidthCm + 1e-7) continue;
            const y = placed.reduce((top, other) =>
              x < other.x + other.width - 1e-7 && x + orientation.width > other.x + 1e-7
                ? Math.max(top, other.y + other.height)
                : top, 0);
            const nextHeight = Math.max(height, y + orientation.height);
            if (!choice || nextHeight < choice.nextHeight - 1e-7
              || (Math.abs(nextHeight - choice.nextHeight) < 1e-7 && (y < choice.y - 1e-7
                || (Math.abs(y - choice.y) < 1e-7 && x < choice.x)))) {
              choice = { x, y, width: orientation.width, height: orientation.height, index: piece.index, nextHeight };
            }
          }
        }
        if (!choice) break;
        placed.push(choice);
        height = choice.nextHeight;
      }
      if (placed.length !== pieces.length) continue;
      const placements = [...placed];
      let manualTop = height;
      for (const { row, index } of manualRows) {
        placements.push({ x: 0, y: manualTop, width: materialWidthCm, height: row.linearMeters * 100, index });
        manualTop += row.linearMeters * 100;
      }
      if (manualTop < best.height - 1e-7) best = { height: manualTop, placements };
    }
  }

  return {
    linearMeters: Math.round(best.height * 10000) / 1000000,
    standaloneMeters: Math.round(standaloneCm * 10000) / 1000000,
    placements: best.placements,
  };
}

function calculateLinearMeterWorkbook(state, config) {
  const baseRows = state.linearMeterItems.map((row, index) =>
    calculateLinearMeterRow(
      {
        ...createDefaultLinearMeterRow(index),
        ...row,
        id: row?.id || `linear-meter-row-${index + 1}`,
      },
      index,
      config
    )
  );

  const rows = [...baseRows];
  const groupLayouts = [];
  if (state.linearMeterCalcMode === "Juntar mesma base") {
    const groups = new Map();
    baseRows.forEach((row, index) => {
      if (!row.active || !row.valid) return;
      const key = `${row.productType}|${row.variantType}|${row.materialWidthCm}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ row, index });
    });

    for (const groupRows of groups.values()) {
      if (groupRows.length < 2) continue;
      const first = groupRows[0].row;
      const layout = getLinearMeterCombinedLayout(groupRows, first.materialWidthCm);
      const groupPrice = calculateLinearMeterRow({
        ...createDefaultLinearMeterRow(0),
        productType: first.productType,
        variantType: first.variantType,
        linearMeters: layout.linearMeters,
      }, 0, config).baseTotal;
      const weights = groupRows.map(({ row }) => row.widthCm > 0 && row.heightCm > 0
        ? row.widthCm * row.heightCm * row.quantity
        : Math.max(1, row.materialWidthCm) * row.linearMeters * 100);
      const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
      let allocated = 0;
      groupRows.forEach(({ row, index }, position) => {
        const baseTotal = position === groupRows.length - 1
          ? Math.round((groupPrice - allocated) * 100) / 100
          : Math.round(groupPrice * weights[position] / totalWeight * 100) / 100;
        allocated += baseTotal;
        rows[index] = {
          ...row,
          groupId: groupLayouts.length + 1,
          groupLinearMeters: layout.linearMeters,
          baseTotal,
          ...applyRowDiscount(row, baseTotal + row.artCreationFee, row.linearMeters),
        };
      });
      groupLayouts.push({ ...layout, groupId: groupLayouts.length + 1, productLabel: first.productLabel, variantLabel: first.variantLabel, fixedWidthLabel: first.fixedWidthLabel, materialWidthCm: first.materialWidthCm, itemIndexes: groupRows.map(({ index }) => index) });
    }
  }

  const activeRows = rows.filter((row) => row.active && row.valid);
  const warnings = rows.filter((row) => row.warning).map((row) => row.warning);
  const totalQuantity = activeRows.filter((row) => !row.groupId).reduce((sum, row) => sum + row.linearMeters, 0)
    + groupLayouts.reduce((sum, group) => sum + group.linearMeters, 0);
  const totalGeneral = activeRows.reduce((sum, row) => sum + row.total, 0);

  return {
    rows,
    activeRows,
    groupLayouts,
    warnings,
    totals: {
      activeLines: activeRows.length,
      totalQuantity,
      totalGeneral,
      averageValue: totalQuantity > 0 ? totalGeneral / totalQuantity : 0,
    },
  };
}

function createLinearMeterLayoutMarkup(row, index) {
  const title = escapeHtml(row.description?.trim() || row.productLabel);
  const heading = `
    <div class="linear-layout-card-heading">
      <span>Item ${String(index + 1).padStart(2, "0")}</span>
      <strong>${title}</strong>
      <small>Largura do material: ${escapeHtml(row.fixedWidthLabel)}</small>
    </div>`;

  if (!row.valid || row.columns <= 0 || row.rows <= 0) {
    const prompt = row.warning || (row.materialWidthCm <= 0
      ? "Informe a largura do material nas configurações para visualizar o encaixe. A metragem pode ser calculada diretamente na linha."
      : "Informe largura, altura e quantidade para visualizar o encaixe.");
    return `<article class="linear-layout-card">${heading}<p class="linear-layout-prompt">${escapeHtml(prompt)}</p></article>`;
  }

  const pieceWidth = row.rotated ? row.heightCm : row.widthCm;
  const pieceHeight = row.rotated ? row.widthCm : row.heightCm;
  const previewRows = Math.min(row.rows, 4);
  const fullRows = row.rows > previewRows ? previewRows : previewRows - 1;
  const lastRowPieces = row.rows > previewRows ? 0 : row.quantity - fullRows * row.columns;
  const previewHeight = previewRows * pieceHeight;
  const svgHeight = Math.max(90, Math.min(260, Math.round(560 * previewHeight / row.materialWidthCm)));
  const gap = Math.min(0.8, pieceWidth * 0.06, pieceHeight * 0.06);
  const patternId = `linear-layout-piece-${index}`;
  const remainingWidth = Math.max(0, row.materialWidthCm - row.columns * pieceWidth);
  const ariaLabel = `${row.quantity} peças de ${formatMeasure(row.widthCm)} por ${formatMeasure(row.heightCm)} centímetros em material de ${row.fixedWidthLabel}: ${row.columns} colunas e ${row.rows} fileiras${row.rotated ? ", giradas" : ""}.`;

  return `
    <article class="linear-layout-card">
      ${heading}
      <div class="linear-layout-facts">
        <span>${formatMeasure(row.widthCm)} × ${formatMeasure(row.heightCm)} cm · ${formatInteger(row.quantity)} ${row.quantity === 1 ? "peça" : "peças"}</span>
        <span>${row.columns} por fileira · ${row.rows} ${row.rows === 1 ? "fileira" : "fileiras"}${row.rotated ? " · girado 90°" : ""}</span>
      </div>
      <figure class="linear-layout-figure">
        <svg class="linear-layout-svg" viewBox="0 0 ${row.materialWidthCm} ${previewHeight}" style="height: ${svgHeight}px" role="img" aria-label="${escapeHtml(ariaLabel)}">
          <defs>
            <pattern id="${patternId}" patternUnits="userSpaceOnUse" width="${pieceWidth}" height="${pieceHeight}">
              <rect x="${gap / 2}" y="${gap / 2}" width="${pieceWidth - gap}" height="${pieceHeight - gap}" rx="${Math.min(0.7, pieceWidth * 0.05, pieceHeight * 0.05)}" fill="#176b6b" />
            </pattern>
          </defs>
          <rect width="${row.materialWidthCm}" height="${previewHeight}" fill="#e9dfd0" />
          ${fullRows > 0 ? `<rect width="${row.columns * pieceWidth}" height="${fullRows * pieceHeight}" fill="url(#${patternId})" />` : ""}
          ${lastRowPieces > 0 ? `<rect y="${fullRows * pieceHeight}" width="${lastRowPieces * pieceWidth}" height="${pieceHeight}" fill="url(#${patternId})" />` : ""}
        </svg>
        <figcaption>${row.rows > previewRows ? `Primeiras ${previewRows} de ${formatInteger(row.rows)} fileiras` : "Encaixe completo"} · sobra lateral de ${formatMeasure(remainingWidth)} cm · ${formatMeasure(row.linearMeters)} m usados</figcaption>
      </figure>
    </article>`;
}

function createLinearMeterGroupLayoutMarkup(group) {
  const previewCm = Math.min(group.linearMeters * 100, 200);
  const svgHeight = Math.max(90, Math.min(260, Math.round(560 * previewCm / Math.max(1, group.materialWidthCm))));
  const palette = ["#176b6b", "#b96b35", "#4567a1", "#7d5aa5", "#749334", "#b35075"];
  const pieces = group.placements.filter((piece) => piece.y < previewCm).map((piece) => {
    const gap = Math.min(0.8, piece.width * 0.06, piece.height * 0.06);
    const visibleHeight = Math.min(piece.height, previewCm - piece.y) - gap;
    return visibleHeight > 0 ? `<rect x="${piece.x + gap / 2}" y="${piece.y + gap / 2}" width="${piece.width - gap}" height="${visibleHeight}" rx="${Math.min(0.7, piece.width * 0.05, piece.height * 0.05)}" fill="${palette[group.itemIndexes.indexOf(piece.index) % palette.length]}" />` : "";
  }).join("");
  const itemLabels = group.itemIndexes.map((index, position) => `<span style="--item-color:${palette[position % palette.length]}">Item ${String(index + 1).padStart(2, "0")}</span>`).join("");
  const savings = Math.max(0, group.standaloneMeters - group.linearMeters);
  return `
    <article class="linear-layout-card linear-layout-group-card">
      <div class="linear-layout-card-heading">
        <span>Base compartilhada</span>
        <strong>${escapeHtml(group.productLabel)}${group.variantLabel ? ` · ${escapeHtml(group.variantLabel)}` : ""}</strong>
        <small>Largura do material: ${escapeHtml(group.fixedWidthLabel)}</small>
      </div>
      <div class="linear-layout-facts">
        <span>${formatMeasure(group.linearMeters)} m no grupo</span>
        <span>${formatMeasure(group.standaloneMeters)} m se calculados separados</span>
        ${savings > 1e-7 ? `<span>${formatMeasure(savings)} m de aproveitamento</span>` : ""}
      </div>
      <div class="linear-layout-legend">${itemLabels}</div>
      ${group.previewLimited ? `<p class="linear-layout-prompt">Mais de 250 peças: a metragem foi somada sem encaixe misto. Divida o pedido em grupos menores para visualizar o aproveitamento.</p>` : group.materialWidthCm > 0 && previewCm > 0 ? `<figure class="linear-layout-figure">
        <svg class="linear-layout-svg" viewBox="0 0 ${group.materialWidthCm} ${previewCm}" style="height: ${svgHeight}px" role="img" aria-label="Encaixe compartilhado de ${group.itemIndexes.length} itens em ${formatMeasure(group.linearMeters)} metros lineares">
          <rect width="${group.materialWidthCm}" height="${previewCm}" fill="#e9dfd0" />${pieces}
        </svg>
        <figcaption>${group.linearMeters * 100 > previewCm ? `Primeiros ${formatMeasure(previewCm)} cm da faixa` : "Encaixe completo"} · ${formatMeasure(group.linearMeters)} m usados</figcaption>
      </figure>` : `<p class="linear-layout-prompt">Metragem compartilhada; informe a largura do material para ver o encaixe.</p>`}
    </article>`;
}

function createLinearMeterLayoutsMarkup(rows, groupLayouts = []) {
  const groupedIndexes = new Set(groupLayouts.flatMap((group) => group.itemIndexes));
  const activeRows = rows.map((row, index) => ({ row, index })).filter(({ row, index }) => row.active && !groupedIndexes.has(index));
  return activeRows.length || groupLayouts.length
    ? [...groupLayouts.map(createLinearMeterGroupLayoutMarkup), ...activeRows.map(({ row, index }) => createLinearMeterLayoutMarkup(row, index))].join("")
    : `<p class="linear-layout-empty">Preencha uma linha na tabela para ver o encaixe das peças no material.</p>`;
}

function buildOptions(options, currentValue) {
  return options
    .map((option) => `<option value="${escapeHtml(option)}"${option === currentValue ? " selected" : ""}>${escapeHtml(option)}</option>`)
    .join("");
}

function buildColorPrintSizeOptions(row) {
  return OPTIONS.colorPrintSizes.map((size) => {
    const label = size === "A3" && usesHeavyCoucheSheet(row.paperType)
      ? HEAVY_COUCHE_SHEET_LABEL : size;
    return `<option value="${escapeHtml(size)}"${size === row.size ? " selected" : ""}>${escapeHtml(label)}</option>`;
  }).join("");
}

function buildSpiralOptions(currentValue) {
  return `<option value="Completa"${currentValue === "Completa" ? " selected" : ""}>Com capas plásticas</option>
    <option value="Sem capas plásticas"${currentValue === "Sem capas plásticas" ? " selected" : ""}>Sem capas plásticas</option>`;
}

function buildReadyProductOptions(currentValue, config) {
  const grouped = [...READY_PRODUCT_CATALOG, ...normalizeCustomReadyProducts(config?.customReadyProducts)].reduce((accumulator, item) => {
    if (!accumulator[item.category]) {
      accumulator[item.category] = [];
    }
    accumulator[item.category].push(item);
    return accumulator;
  }, {});

  const removedPlaceholder = currentValue === REMOVED_PROMOTIONAL_WIND_BANNER_ID
    ? `<option value="" selected disabled>Produto removido — escolha outro</option>`
    : "";
  return removedPlaceholder + Object.entries(grouped)
    .map(
      ([category, items]) => `
        <optgroup label="${escapeHtml(category)}">
          ${items
            .map(
              (item) =>
                `<option value="${escapeHtml(item.id)}"${item.id === currentValue ? " selected" : ""}>${escapeHtml(item.label)}</option>`
            )
            .join("")}
        </optgroup>
      `
    )
    .join("");
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function countPdfPagesFromText(text) {
  const countMatches = [...text.matchAll(/\/Count\s+(\d+)/g)].map((match) => Number(match[1]));
  const validCounts = countMatches.filter((value) => Number.isFinite(value) && value > 0);
  if (validCounts.length > 0) {
    return Math.max(...validCounts);
  }

  const pageMatches = text.match(/\/Type\s*\/Page\b/g);
  return pageMatches ? pageMatches.length : 0;
}

const PDFJS_CDN_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
const PDFJS_WORKER_URL = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
let pdfJsLoaderPromise = null;

function getPdfJsLibrary() {
  return window.pdfjsLib ?? window["pdfjs-dist/build/pdf"];
}

function configurePdfJsWorker(pdfjsLib) {
  if (!pdfjsLib?.GlobalWorkerOptions) {
    return pdfjsLib;
  }

  if (pdfjsLib.GlobalWorkerOptions.workerSrc !== PDFJS_WORKER_URL) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
  }

  return pdfjsLib;
}

function ensurePdfJsLoaded() {
  const existingLibrary = configurePdfJsWorker(getPdfJsLibrary());
  if (existingLibrary) {
    return Promise.resolve(existingLibrary);
  }

  if (pdfJsLoaderPromise) {
    return pdfJsLoaderPromise;
  }

  pdfJsLoaderPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector('script[data-pdfjs-loader="true"]');
    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(configurePdfJsWorker(getPdfJsLibrary())), { once: true });
      existingScript.addEventListener("error", () => reject(new Error("Nao foi possivel carregar o leitor de PDF.")), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = PDFJS_CDN_URL;
    script.async = true;
    script.dataset.pdfjsLoader = "true";
    script.addEventListener("load", () => {
      const loadedLibrary = configurePdfJsWorker(getPdfJsLibrary());
      if (loadedLibrary) {
        resolve(loadedLibrary);
        return;
      }
      reject(new Error("O leitor de PDF carregou sem disponibilizar a biblioteca."));
    }, { once: true });
    script.addEventListener("error", () => reject(new Error("Nao foi possivel carregar o leitor de PDF.")), { once: true });
    document.head.appendChild(script);
  });

  return pdfJsLoaderPromise;
}

async function countPdfPages(file) {
  const buffer = await file.arrayBuffer();
  try {
    const pdfjsLib = await ensurePdfJsLoaded();
    const documentTask = pdfjsLib.getDocument({ data: buffer });
    const pdfDocument = await documentTask.promise;
    const totalPages = Number(pdfDocument?.numPages ?? 0);
    if (typeof pdfDocument?.destroy === "function") {
      pdfDocument.destroy();
    }
    if (Number.isFinite(totalPages) && totalPages > 0) {
      return totalPages;
    }
  } catch (error) {
    console.warn(`Nao foi possivel contar as paginas do PDF "${file?.name ?? "sem nome"}" com o leitor principal. Vou tentar a leitura de apoio.`, error);
  }

  const decoder = new TextDecoder("latin1");
  const text = decoder.decode(buffer);
  return countPdfPagesFromText(text);
}

function ensureRowCount(state, minimumCount) {
  while (state.rows.length < minimumCount) {
    state.rows.push(createDefaultRow(state.rows.length));
  }
}

function ensureColorRowCount(state, minimumCount) {
  while (state.colorPrintItems.length < minimumCount) {
    state.colorPrintItems.push(createDefaultColorPrintRow(state.colorPrintItems.length));
  }
}

function ensureCredentialRowCount(state, minimumCount) {
  while (state.credentialItems.length < minimumCount) {
    state.credentialItems.push(createDefaultCredentialRow(state.credentialItems.length));
  }
}

function ensureReadyProductRowCount(state, minimumCount) {
  while (state.readyProductItems.length < minimumCount) {
    state.readyProductItems.push(createDefaultReadyProductRow(state.readyProductItems.length));
  }
}

function ensureM2RowCount(state, minimumCount) {
  while (state.m2Items.length < minimumCount) {
    state.m2Items.push(createDefaultM2Row(state.m2Items.length));
  }
}

function ensureResinRowCount(state, minimumCount) {
  while (state.resinItems.length < minimumCount) {
    state.resinItems.push(createDefaultResinRow(state.resinItems.length));
  }
}

function ensureLinearMeterRowCount(state, minimumCount) {
  if (!Array.isArray(state.linearMeterItems)) {
    state.linearMeterItems = [];
  }
  while (state.linearMeterItems.length < minimumCount) {
    state.linearMeterItems.push(createDefaultLinearMeterRow(state.linearMeterItems.length));
  }
}

function ensureBusinessCardRowCount(state, minimumCount) {
  if (!Array.isArray(state.businessCardItems)) {
    state.businessCardItems = [];
  }
  while (state.businessCardItems.length < minimumCount) {
    state.businessCardItems.push(createDefaultBusinessCardRow(state.businessCardItems.length));
  }
}

function ensureFlyerRowCount(state, minimumCount) {
  if (!Array.isArray(state.flyerItems)) {
    state.flyerItems = [];
  }
  while (state.flyerItems.length < minimumCount) {
    state.flyerItems.push(createDefaultFlyerRow(state.flyerItems.length));
  }
}

function ensureBlockRowCount(state, tab, minimumCount) {
  if (!state.blockItems || typeof state.blockItems !== "object") {
    state.blockItems = {};
  }
  if (!Array.isArray(state.blockItems[tab])) {
    state.blockItems[tab] = [];
  }
  while (state.blockItems[tab].length < minimumCount) {
    state.blockItems[tab].push(createDefaultBlockRow(state.blockItems[tab].length, tab));
  }
}

function compactBudgetRowList(rows, createDefault, trimLegacy) {
  const compacted = Array.isArray(rows) ? [...rows] : [];
  while (trimLegacy && compacted.length > INITIAL_BUDGET_ROWS) {
    const index = compacted.length - 1;
    const row = compacted[index];
    const fallback = createDefault(index);
    const defaultFields = Object.keys(fallback).filter((key) => key !== "id");
    if (!row || !defaultFields.every((key) => {
      if (fallback[key] === "" && ["widthCm", "heightCm", "quantity"].includes(key) && /^0+(?:[.,]0+)?$/.test(String(row[key]).trim())) {
        return true;
      }
      return JSON.stringify(row[key]) === JSON.stringify(fallback[key]);
    })) {
      break;
    }
    compacted.pop();
  }
  while (compacted.length < INITIAL_BUDGET_ROWS) {
    compacted.push(createDefault(compacted.length));
  }
  return compacted;
}

function compactBudgetRows(state, trimLegacy = true) {
  const rowTypes = [
    ["rows", createDefaultRow],
    ["colorPrintItems", createDefaultColorPrintRow],
    ["credentialItems", createDefaultCredentialRow],
    ["readyProductItems", createDefaultReadyProductRow],
    ["freeQuoteItems", createDefaultFreeQuoteRow],
    ["businessCardItems", createDefaultBusinessCardRow],
    ["flyerItems", createDefaultFlyerRow],
    ["linearMeterItems", createDefaultLinearMeterRow],
    ["m2Items", createDefaultM2Row],
    ["resinItems", createDefaultResinRow],
  ];
  for (const [key, createDefault] of rowTypes) {
    state[key] = compactBudgetRowList(state[key], createDefault, trimLegacy);
  }
  state.blockItems.sulfite = compactBudgetRowList(state.blockItems.sulfite, (index) => createDefaultBlockRow(index, "sulfite"), trimLegacy);
  state.blockItems.autocopiativo = compactBudgetRowList(state.blockItems.autocopiativo, (index) => createDefaultBlockRow(index, "autocopiativo"), trimLegacy);
}

function resetBudgetRowsToDefaults(state) {
  const defaults = createDefaultState();
  for (const key of ["rows", "colorPrintItems", "credentialItems", "readyProductItems", "freeQuoteItems", "businessCardItems", "flyerItems", "linearMeterItems", "m2Items", "resinItems"]) {
    state[key] = defaults[key];
  }
  state.blockItems = defaults.blockItems;
}

function applyPresetToRow(row, preset) {
  row.productType = OPTIONS.apostilaProducts.includes(preset.productType) ? preset.productType : "Apostila";
  row.menuLaminationScope = OPTIONS.menuLaminationScopes.includes(preset.menuLaminationScope) ? preset.menuLaminationScope : "Todas as folhas";
  row.printType = preset.printType;
  row.innerPaper = getApostilaInnerPaper(preset);
  row.size = getValidApostilaSize(row.printType, preset.size, row.productType);
  row.printMode = preset.printMode;
  row.pagesPerSheet = [1, 2, 4, 6].includes(toWholeNumber(preset.pagesPerSheet))
    ? toWholeNumber(preset.pagesPerSheet) : 1;
  row.finishing = row.productType === "Cardápio plastificado" ? "Encadernação espiral" : preset.finishing;
  row.coverType = preset.coverType;
  row.coverPaper = preset.coverPaper;
  row.backCoverType = preset.backCoverType;
  row.backCoverPaper = preset.backCoverPaper;
  row.spiralOption = preset.spiralOption;
}

function applyPresetToGroup(rows, preset, groupName) {
  const target = normalizeBindingGroup(groupName);
  if (!target) return 0;
  let changed = 0;
  rows.forEach((row) => {
    if (normalizeBindingGroup(row.bindingGroup) !== target) return;
    applyPresetToRow(row, preset);
    changed += 1;
  });
  return changed;
}

function createConfigSectionTabsMarkup(activeSection = "calculo") {
  const sections = [
    { id: "calculo", label: "Apostilas e cardápios", helper: "Impressão, plastificação, capas e acabamentos." },
    { id: "impressos", label: "Impressos coloridos", helper: "Papéis, cortes e produtos extras." },
    { id: "credenciais", label: "Credenciais", helper: "Materiais, laminação e cordões." },
    { id: "produtos-prontos", label: "Produtos prontos", helper: "Cordões e itens vendidos separadamente." },
    { id: "cartoes", label: "Cartões de visitas", helper: "Tabela laser e offset para cartões." },
    { id: "panfletos", label: "Panfletos e folders", helper: "Tabela laser e offset para panfletos." },
    { id: "m2", label: "Cálculo de m²", helper: "Faixas, acabamentos e produtos por área." },
    { id: "metro-linear", label: "Metro linear", helper: "DTF, UV, canvas e papéis por metro." },
    { id: "resinados", label: "Resinados", helper: "Tabela A3, margem de resina e valor mínimo." },
    { id: "orcamento-livre", label: "Orçamento livre", helper: "Itens avulsos digitados manualmente." },
    { id: "os", label: "Ordem de serviço", helper: "Textos e aviso da comanda impressa." },
  ];

  return `
    <div class="config-section-tabs" role="tablist" aria-label="Seções da configuração">
      ${sections
        .map(
          (section) => `
            <button
              class="button config-section-tab${activeSection === section.id ? " is-active" : ""}"
              type="button"
              role="tab"
              aria-selected="${activeSection === section.id ? "true" : "false"}"
              data-config-section="${escapeHtml(section.id)}"
            >
              <span>${escapeHtml(section.label)}</span>
              <small>${escapeHtml(section.helper)}</small>
            </button>
          `
        )
        .join("")}
    </div>
  `;
}

function createServiceOrderTemplateConfigMarkup(config) {
  const template = normalizeServiceOrderTemplate(config.serviceOrderTemplate);
  const groups = [
    ["Cabeçalho", [["title", "Título"], ["continuation", "Continuação"], ["attendance", "Atendimento"], ["finishing", "Acabamento"], ["number", "Número"]]],
    ["Dados e materiais", [["client", "Cliente"], ["phone", "Telefone"], ["taxId", "CNPJ/CPF"], ["date", "Data"], ["delivery", "Entrega"], ["hours", "Horas"], ["employee", "Funcionário"], ["materials", "Descrição dos materiais"], ["notes", "Observação"]]],
    ["Pagamento e assinatura", [["total", "Total"], ["paid", "Pago"], ["balance", "Falta pagar"], ["signatureName", "Nome de quem retira"], ["signature", "Assinatura"], ["signatureDate", "Data da assinatura"]]],
  ];
  const preview = (key) => `<strong data-os-template-preview-key="${key}">${escapeHtml(template[key])}</strong>`;
  const fields = groups.map(([title, entries]) => `
    <section class="config-subblock">
      <h4>${escapeHtml(title)}</h4>
      <div class="config-grid os-template-fields">
        ${entries.map(([key, label]) => `<label><span>${escapeHtml(label)}</span><input type="text" maxlength="80" data-config-prefix="service-order-template" data-config-key="${key}" value="${escapeHtml(template[key])}"></label>`).join("")}
      </div>
    </section>
  `).join("");
  return createConfigCardMarkup(
    "Modelo da O.S. impressa",
    "Edite os textos fixos da comanda. Cliente, funcionário, itens, valores e número continuam preenchidos pelo pedido. As alterações valem para as próximas impressões, inclusive de O.S. já criadas.",
    `${fields}
      <section class="config-subblock">
        <h4>Aviso de retirada</h4>
        <label><span>Texto exibido à direita da O.S.</span><textarea rows="6" maxlength="380" data-config-prefix="service-order-template" data-config-key="notice">${escapeHtml(template.notice)}</textarea></label>
        <p class="helper-text">Mantenha o aviso curto para caber junto às assinaturas na comanda de 20 × 9,5 cm.</p>
      </section>
      <section class="config-subblock">
        <h4>Prévia dos textos</h4>
        <p class="helper-text">Dados e valores abaixo são exemplos. A disposição final é ajustada para a impressão.</p>
        <div class="os-template-preview">
          <div class="os-template-preview-main">
            <header><span>Copy Boy</span><div><h4 data-os-template-preview-key="title">${escapeHtml(template.title)}</h4><small>${preview("continuation")} 2 de 2</small></div></header>
            <div class="os-template-preview-row"><span>${preview("attendance")} Ana</span><span>${preview("finishing")} ______</span><span>${preview("number")} 00001-2026</span></div>
            <div class="os-template-preview-row"><span>${preview("client")} Cliente Exemplo</span><span>${preview("phone")} 48 98427.8468</span></div>
            <div class="os-template-preview-row"><span>${preview("taxId")} 00.000.000/0001-00</span></div>
            <div class="os-template-preview-row"><span>${preview("date")} 18/11/2026</span><span>${preview("delivery")} 2 dias úteis</span><span>${preview("hours")} ______</span></div>
            <div class="os-template-preview-row"><span>${preview("employee")} Ana</span></div>
            <div class="os-template-preview-materials">${preview("materials")}<p>1. Cartões de visita · 100 unidades</p></div>
            <div class="os-template-preview-row"><span>${preview("notes")} Conferir acabamento</span></div>
            <div class="os-template-preview-row"><span>${preview("total")} R$ 100,00</span><span>${preview("paid")} R$ 50,00</span><span>${preview("balance")} R$ 50,00</span></div>
          </div>
          <aside><p data-os-template-preview-key="notice">${escapeHtml(template.notice)}</p><div>${preview("signatureName")} ______<br>${preview("signature")} ______<br>${preview("signatureDate")} ______</div></aside>
        </div>
      </section>`
  );
}

function createConfigSectionsMarkup(config, viewMode = "basic", activeSection = "calculo") {
  const apostilaCards = [
    createConfigCardMarkup(
      "Impressão A3 laser — miolo e capas",
      "Consulte e altere aqui o valor por impressão A3 de cada papel. Frente e verso conta como duas impressões: 50 livretos com uma folha frente e verso usam 100 impressões por papel, na faixa que vai até 100. Esta é a mesma tabela A3 de Impressos coloridos.",
      createColorPrintA3ConfigMarkup(config.colorPrintPricingA3)
    ),
    createConfigCardMarkup(
      "Preços de impressão",
      "Esses valores alimentam a aba de cálculo de apostila.",
      [
        createInlineConfigBlockMarkup(
          "Preto e branco",
          createTableMarkup(
            ["Qtd mínima", "Valor", "Modo"],
            config.printPricing.blackWhite,
            "bw",
            [
              { key: "min", type: "number", step: "1" },
              { key: "value", type: "number", step: "0.01" },
              { key: "mode", type: "text" },
            ]
          ),
          "Os dois primeiros valores continuam como total fixo. As faixas de 1000 e 10000 valem apenas para frente e verso; no só frente, acima de 100 continua na mesma faixa."
        ),
        createInlineConfigBlockMarkup(
          "Preto e branco A3",
          createTableMarkup(
            ["Qtd mínima", "Valor por impressão", "Faixa"],
            config.printPricing.blackWhiteA3,
            "bw-a3",
            [
              { key: "min", type: "number", step: "1" },
              { key: "value", type: "number", step: "0.01" },
              { key: "label", type: "text" },
            ]
          ),
          "Frente e verso conta como duas impressões. Os preços de laser e capas A3 estão na primeira tabela desta seção."
        ),
        createInlineConfigBlockMarkup(
          "Colorido jato de tinta",
          createTableMarkup(
            ["Qtd mínima", "Valor", "Faixa"],
            config.printPricing.inkjet,
            "inkjet",
            [
              { key: "min", type: "number", step: "1" },
              { key: "value", type: "number", step: "0.01" },
              { key: "label", type: "text" },
            ]
          )
        ),
        createInlineConfigBlockMarkup(
          "Colorido laser",
          createTableMarkup(
            ["Qtd mínima", "Valor", "Faixa"],
            config.printPricing.laser,
            "laser",
            [
              { key: "min", type: "number", step: "1" },
              { key: "value", type: "number", step: "0.01" },
              { key: "label", type: "text" },
            ]
          )
        ),
      ].join("")
    ),
    createConfigCardMarkup(
      "Capas e contracapas",
      "Separei por papel para ficar mais fácil localizar o preço certo.",
      OPTIONS.coverPapers
        .map((paper) =>
          createInlineConfigBlockMarkup(
            paper,
            createTableMarkup(
              ["Qtd mínima", "Valor", "Faixa"],
              config.coverPricing[paper],
              `cover-${paper}`,
              [
                { key: "min", type: "number", step: "1" },
                { key: "value", type: "number", step: "0.01" },
                { key: "label", type: "text" },
              ]
            )
          )
        )
        .join("")
    ),
    createConfigCardMarkup(
      "Encadernação e livreto",
      "Ajuste aqui os valores de acabamento usados na apostila.",
      [
        createInlineConfigBlockMarkup(
          "Encadernação espiral",
          createSpiralTableMarkup(config.spiralPricing),
          `Apostilas e cardápios A4/A5 usam esta mesma tabela por unidade, conforme faixa de folhas e quantidade de exemplares. Sem capas plásticas, descontar ${formatCurrency(config.spiralPlasticDiscount)} por unidade. Para A3, o valor final da encadernação é dobrado.`
        ),
        createInlineConfigBlockMarkup(
          "Encadernação wire-o",
          `<div class="config-field-grid">${[
            ["upTo100", "1 a 10 encadernações, até 100 folhas"],
            ["above10UpTo100", "11 ou mais encadernações, até 100 folhas"],
            ["from101To150", "101 a 150 folhas"],
            ["from151To250", "151 a 250 folhas"],
          ].map(([key, label]) => `<label><span>${label}</span><input data-config-prefix="wire-o" data-config-key="${key}" type="number" min="0" step="0.01" value="${escapeHtml(config.wireOPricing[key])}"></label>`).join("")}</div>`,
          "Preço por encadernação. As folhas são contadas após o corte e a imposição. A tabela informada não prevê desconto por capas plásticas nem preço acima de 250 folhas."
        ),
        createInlineConfigBlockMarkup(
          "Livreto",
          createTableMarkup(
            ["Qtd mínima", "Valor", "Faixa"],
            config.bookletPricing,
            "booklet",
            [
              { key: "min", type: "number", step: "1" },
              { key: "value", type: "number", step: "0.01" },
              { key: "label", type: "text" },
            ]
          )
        ),
      ].join("")
    ),
    createCatalogTabCardMarkup("calculo", "Produtos extras desta aba", config.catalogSections, config, viewMode),
  ];

  const impressosCards = [
    createConfigCardMarkup(
      "Ímã de geladeira",
      "Preço por folha A4 impressa. O tamanho personalizado aproveita uma folha A4; cada folha A3 custa o dobro do valor A4 da mesma faixa.",
      createTableMarkup(
        ["Qtd mínima de folhas", "Valor por folha A4", "Faixa"],
        config.colorPrintPricing["Ímã de geladeira"],
        "color-Ímã de geladeira",
        [
          { key: "min", type: "number", step: "1" },
          { key: "value", type: "number", step: "0.01" },
          { key: "label", type: "text" },
        ]
      )
    ),
    createConfigCardMarkup(
      "Preços por papel",
      "Esses valores são usados na aba de impressos coloridos.",
      [
        createInlineConfigBlockMarkup(
          "Sulfite 75g",
          createTableMarkup(
            ["Qtd mínima", "Valor", "Faixa"],
            config.colorPrintPricing["Sulfite 75g"],
            "color-Sulfite 75g",
            [
              { key: "min", type: "number", step: "1" },
              { key: "value", type: "number", step: "0.01" },
              { key: "label", type: "text" },
            ]
          )
        ),
        createInlineConfigBlockMarkup(
          "Offset 120g",
          createTableMarkup(
            ["Qtd mínima", "Valor", "Faixa"],
            config.colorPrintPricing["Offset 120g"],
            "color-Offset 120g",
            [
              { key: "min", type: "number", step: "1" },
              { key: "value", type: "number", step: "0.01" },
              { key: "label", type: "text" },
            ]
          )
        ),
        createInlineConfigBlockMarkup(
          "Couche 170 / Offset 170 / Reciclato 170",
          createTableMarkup(
            ["Qtd mínima", "Valor", "Faixa"],
            config.colorPrintPricing["170g"],
            "color-170g",
            [
              { key: "min", type: "number", step: "1" },
              { key: "value", type: "number", step: "0.01" },
              { key: "label", type: "text" },
            ]
          )
        ),
        createInlineConfigBlockMarkup(
          "Couche 250 / Offset 240 / Reciclato 240",
          createTableMarkup(
            ["Qtd mínima", "Valor", "Faixa"],
            config.colorPrintPricing["250g"],
            "color-250g",
            [
              { key: "min", type: "number", step: "1" },
              { key: "value", type: "number", step: "0.01" },
              { key: "label", type: "text" },
            ]
          )
        ),
        createInlineConfigBlockMarkup(
          "Couche 300 / Metalizados",
          createTableMarkup(
            ["Qtd mínima", "Valor", "Faixa"],
            config.colorPrintPricing["300g"],
            "color-300g",
            [
              { key: "min", type: "number", step: "1" },
              { key: "value", type: "number", step: "0.01" },
              { key: "label", type: "text" },
            ]
          )
        ),
        createInlineConfigBlockMarkup(
          "Tabela A3",
          createColorPrintA3ConfigMarkup(config.colorPrintPricingA3)
        ),
        createColorPrintSheetAreaMarkup(config.colorPrintSheetArea),
      ].join("")
    ),
    createConfigCardMarkup(
      "Adicionais da impressão",
      "Ajuste aqui os adicionais de furo, dobra e plastificação usados na aba de impressos coloridos.",
      createColorExtrasConfigMarkup(config.colorPrintExtras)
    ),
    createConfigCardMarkup(
      "Impressão com corte especial em máquina",
      "Preço por folha impressa e cortada. Nos papéis com tabela de impressão comum, o verso usa essa tabela. O corte comum não é cobrado novamente.",
      createSpecialCutConfigMarkup(config.colorSpecialCutPricing)
    ),
    createConfigCardMarkup(
      "Cordões e produtos prontos",
      "Configure aqui os cordões usados na credencial e os itens vendidos separadamente na aba de produtos prontos.",
      createCredentialLanyardPricingMarkup(config.credentialLanyardPricing)
    ),
    createConfigCardMarkup(
      "Tabela de cortes",
      "Até 5 folhas usa valor fixo por faixa. Acima de 5 folhas usa valor por corte.",
      createColorCutTableMarkup(config.cutPricing)
    ),
    createCatalogTabCardMarkup("impressos", "Produtos extras desta aba", config.catalogSections, config, viewMode),
  ];

  const m2Cards = [
    createConfigCardMarkup(
      "Faixas de preço do m²",
      "Cada produto abaixo usa suas próprias faixas na aba de cálculo de m².",
      createM2PricingMarkup(config.m2Pricing)
    ),
    createConfigCardMarkup(
      "Mídias do m²",
      "A mídia escolhida identifica o material no orçamento. O preço continua vindo da tabela do produto.",
      createM2MediaMarkup(config.m2Media)
    ),
    createConfigCardMarkup(
      "Acabamentos do m²",
      "Configure aqui os opcionais que aparecem no menu flutuante da aba de m².",
      createM2FinishesMarkup(config.m2Finishes)
    ),
    createCatalogTabCardMarkup("m2", "Produtos extras desta aba", config.catalogSections, config, viewMode),
  ];

  const credenciaisCards = [
    createConfigCardMarkup(
      "Papéis da credencial",
      "As faixas dos papéis consideram as impressões A4 necessárias, incluindo os dois lados na frente e verso. Para PS 1mm e PS 2mm, o sistema continua puxando as faixas do cálculo de m².",
      [
        createInlineConfigBlockMarkup(
          "Couche 250 / Offset 240 / Reciclato 240",
          createTableMarkup(
            ["Impressões mínimas", "Valor", "Faixa"],
            config.colorPrintPricing["250g"],
            "credential-color-250g",
            [
              { key: "min", type: "number", step: "1" },
              { key: "value", type: "number", step: "0.01" },
              { key: "label", type: "text" },
            ]
          )
        ),
        createInlineConfigBlockMarkup(
          "Couche 300 / Metalizados",
          createTableMarkup(
            ["Impressões mínimas", "Valor", "Faixa"],
            config.colorPrintPricing["300g"],
            "credential-color-300g",
            [
              { key: "min", type: "number", step: "1" },
              { key: "value", type: "number", step: "0.01" },
              { key: "label", type: "text" },
            ]
          )
        ),
      ].join("")
    ),
    createConfigCardMarkup(
      "PS da credencial",
      "Essas faixas controlam o cálculo das credenciais em PS 1mm e PS 2mm. No PS 2mm frente e verso, o app soma mais R$ 70,00 por m² ao valor da faixa.",
      createCredentialPsPricingMarkup(config.m2Pricing)
    ),
    createConfigCardMarkup(
      "Laminação da credencial",
      "Ajuste aqui o valor da laminação aplicado nas credenciais. Quando a credencial for frente e verso, a laminação conta os dois lados.",
      createCredentialLaminationConfigMarkup(config.m2Finishes)
    ),
    createConfigCardMarkup(
      "Cordão da credencial",
      "Na aba de credenciais, deixe só o modelo roliço configurado aqui.",
      createCredentialRoundLanyardPricingMarkup(config.credentialLanyardPricing)
    ),
  ];

  const produtosProntosCards = [
    createConfigCardMarkup(
      "Cordões vendidos separadamente",
      "Os cordões usam esta tabela na aba de produtos prontos. Os demais itens possuem preços e faixas configuráveis no bloco seguinte.",
      createCredentialLanyardPricingMarkup(config.credentialLanyardPricing)
    ),
    createConfigCardMarkup(
      "Demais produtos prontos",
      "Ajuste preços por unidade, pedidos mínimos, faixas de quantidade e descrições padrão de carimbos, crachás, canecas, windbanners e acessórios.",
      createReadyProductPricingMarkup(config.readyProductPricing)
    ),
  ];

  const resinadosCards = [
    createConfigCardMarkup(
      "Tabela de resinados",
      "Configure aqui o valor mínimo, a margem extra e o custo por folha A3 dos adesivos resinados.",
      createResinConfigMarkup(config.resinPricing)
    ),
  ];

  const cartoesCards = [
    createConfigCardMarkup(
      "Tabela de cartões",
      "Altere o preço total de cada tiragem, separado por produção, papel e lado de impressão.",
      createCatalogPricingMarkup(BUSINESS_CARD_CATALOG, config.businessCardPricing, "business-card-price")
    ),
  ];

  const freeQuoteCards = [
    createConfigCardMarkup(
      "Orçamento livre",
      "Esta aba não usa tabela fixa de preços.",
      `<p class="helper-text">Digite nome, descrição e quantidade na aba Orçamento livre. Preencha o valor unitário ou o total; o outro campo será calculado automaticamente. Use Salvar em Produtos prontos para reaproveitar o item.</p>`
    ),
  ];

  const linearPricing = config.linearMeterPricing || createDefaultLinearMeterPricing();
  const linearMeterCards = [
    createConfigCardMarkup(
      "DTF têxtil",
      "Altere o valor do material e da aplicação por faixa. O cálculo aplica o maior valor entre a faixa de metragem e o pedido mínimo, depois soma a aplicação.",
      `
        <div class="config-grid compact-grid">
          <label><span>Largura do material</span><input data-config-prefix="linear-meter" data-config-key="dtfTextile.widthLabel" type="text" value="${escapeHtml(linearPricing.dtfTextile.widthLabel)}"></label>
        </div>
        ${linearPricing.dtfTextile.variants.map((variant, variantIndex) => `
          <div class="inline-config-block">
            <h4>${escapeHtml(variant.label)}</h4>
            <div class="config-grid compact-grid">
              <label><span>Pedido mínimo do material (R$)</span><input data-config-prefix="linear-meter" data-config-key="dtfTextile.variants.${variantIndex}.minimumOrder" type="number" min="0" step="0.01" value="${escapeHtml(variant.minimumOrder)}"></label>
            </div>
            <div class="table-shell">
              <table class="config-table">
                <thead><tr><th>Faixa</th><th>Material (R$/m)</th><th>Aplicação (R$/m)</th></tr></thead>
                <tbody>
                  ${variant.tiers.map((tier, tierIndex) => `
                    <tr>
                      <td>${tierIndex === variant.tiers.length - 1 ? "Acima de 3 m" : `Até ${formatMeasure(tier.upTo)} m`}</td>
                      <td><input data-config-prefix="linear-meter" data-config-key="dtfTextile.variants.${variantIndex}.tiers.${tierIndex}.rate" type="number" min="0" step="0.01" value="${escapeHtml(tier.rate)}"></td>
                      <td><input data-config-prefix="linear-meter" data-config-key="dtfTextile.variants.${variantIndex}.tiers.${tierIndex}.applicationRate" type="number" min="0" step="0.01" value="${escapeHtml(tier.applicationRate ?? 0)}"></td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        `).join("")}
      `
    ),
    createConfigCardMarkup(
      "DTF UV",
      "Defina o valor de meio metro, do metro fechado e os valores por metro para as duas tabelas.",
      `
        <div class="config-grid compact-grid">
          <label><span>Largura do material</span><input data-config-prefix="linear-meter" data-config-key="dtfUv.widthLabel" type="text" value="${escapeHtml(linearPricing.dtfUv.widthLabel)}"></label>
        </div>
        ${linearPricing.dtfUv.variants.map((variant, variantIndex) => `
          <div class="inline-config-block">
            <h4>${escapeHtml(variant.label)}</h4>
            <div class="config-grid compact-grid">
              <label><span>Até 0,5 m (R$)</span><input data-config-prefix="linear-meter" data-config-key="dtfUv.variants.${variantIndex}.minimumHalfMeter" type="number" min="0" step="0.01" value="${escapeHtml(variant.minimumHalfMeter)}"></label>
              <label><span>Até 1 m (R$)</span><input data-config-prefix="linear-meter" data-config-key="dtfUv.variants.${variantIndex}.oneMeterTotal" type="number" min="0" step="0.01" value="${escapeHtml(variant.oneMeterTotal)}"></label>
              <label><span>De 1 até 3 m (R$/m)</span><input data-config-prefix="linear-meter" data-config-key="dtfUv.variants.${variantIndex}.rateUpTo3m" type="number" min="0" step="0.01" value="${escapeHtml(variant.rateUpTo3m)}"></label>
              <label><span>Acima de 3 m (R$/m)</span><input data-config-prefix="linear-meter" data-config-key="dtfUv.variants.${variantIndex}.rateAbove3m" type="number" min="0" step="0.01" value="${escapeHtml(variant.rateAbove3m)}"></label>
            </div>
          </div>
        `).join("")}
      `
    ),
    createConfigCardMarkup(
      "Canvas e papéis por metro",
      "Os valores salvos aqui são usados diretamente no cálculo, respeitando o pedido mínimo.",
      `
        <div class="table-shell">
          <table class="config-table">
            <thead><tr><th>Produto</th><th>Largura</th><th>Valor por metro</th><th>Valor mínimo</th></tr></thead>
            <tbody>
              ${getLinearMeterCatalog(config).filter((product) => product.rate && product.id !== "magneto-automotivo").map((product) => `
                <tr>
                  <td>${escapeHtml(product.label)}</td>
                  <td>${escapeHtml(product.widthLabel)}</td>
                  <td><input data-config-prefix="linear-meter" data-config-key="products.${product.id}.rate" type="number" min="0" step="0.01" value="${escapeHtml(product.rate)}"></td>
                  <td><input data-config-prefix="linear-meter" data-config-key="products.${product.id}.minimumOrder" type="number" min="0" step="0.01" value="${escapeHtml(product.minimumOrder)}"></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `
    ),
    createConfigCardMarkup(
      "Magneto automotivo",
      "Largura fixa de 60 cm. O valor mínimo é aplicado ao total calculado pela metragem, incluindo o aproveitamento das peças.",
      `
        <div class="config-grid compact-grid">
          <label><span>Valor mínimo (R$)</span><input data-config-prefix="linear-meter" data-config-key="products.magneto-automotivo.minimumOrder" type="number" min="0" step="0.01" value="${escapeHtml(linearPricing.products["magneto-automotivo"].minimumOrder)}"></label>
          <label><span>Valor por metro (R$/m)</span><input data-config-prefix="linear-meter" data-config-key="products.magneto-automotivo.rate" type="number" min="0" step="0.01" value="${escapeHtml(linearPricing.products["magneto-automotivo"].rate)}"></label>
          <label><span>Largura do material</span><input data-config-prefix="linear-meter" data-config-key="products.magneto-automotivo.widthLabel" type="text" value="${escapeHtml(linearPricing.products["magneto-automotivo"].widthLabel)}"></label>
        </div>
      `
    ),
    createConfigCardMarkup(
      "Tecido microfibra extra 155g/m",
      "Largura fixa de 1,55 m. A faixa é escolhida pela metragem calculada após o aproveitamento das peças.",
      `
        <div class="config-grid compact-grid">
          <label><span>Valor mínimo (R$)</span><input data-config-prefix="linear-meter" data-config-key="products.tecido-microfibra-extra.minimumOrder" type="number" min="0" step="0.01" value="${escapeHtml(linearPricing.products["tecido-microfibra-extra"].minimumOrder)}"></label>
          <label><span>Até 3 m (R$/m)</span><input data-config-prefix="linear-meter" data-config-key="products.tecido-microfibra-extra.rateUpTo3m" type="number" min="0" step="0.01" value="${escapeHtml(linearPricing.products["tecido-microfibra-extra"].rateUpTo3m)}"></label>
          <label><span>Acima de 3 m (R$/m)</span><input data-config-prefix="linear-meter" data-config-key="products.tecido-microfibra-extra.rateAbove3m" type="number" min="0" step="0.01" value="${escapeHtml(linearPricing.products["tecido-microfibra-extra"].rateAbove3m)}"></label>
        </div>
      `
    ),
  ];

  const safeSection = normalizeConfigSection(activeSection);
  const configGroups = {
    calculo: createConfigGroupMarkup(
      "calculo",
      "Aba: Apostilas e cardápios",
      "Tudo o que aparece aqui afeta somente a aba de apostilas.",
      apostilaCards,
      safeSection
    ),
    impressos: createConfigGroupMarkup(
      "impressos",
      "Aba: Impressos coloridos",
      "Use este bloco para ajustar preços, cortes e produtos extras dos impressos coloridos.",
      impressosCards,
      safeSection
    ),
    credenciais: createConfigGroupMarkup(
      "credenciais",
      "Aba: Credenciais",
      "Use este bloco para ajustar materiais, laminação e cordões da aba de credenciais.",
      credenciaisCards,
      safeSection
    ),
    "produtos-prontos": createConfigGroupMarkup(
      "produtos-prontos",
      "Aba: Produtos prontos",
      "Aqui ficam os valores dos cordões e itens vendidos separadamente na aba de produtos prontos.",
      produtosProntosCards,
      safeSection
    ),
    cartoes: createConfigGroupMarkup(
      "cartoes",
      "Aba: Cartões de visitas",
      "Tabela de cartões laser e offset usada na aba de cartões de visitas.",
      cartoesCards,
      safeSection
    ),
    panfletos: createConfigGroupMarkup(
      "panfletos",
      "Aba: Panfletos e folders",
      "Preços por produção, papel, tamanho, lado de impressão e tiragem.",
      [
        createConfigCardMarkup(
          "Tabela de panfletos e folders",
          "Altere o preço total de cada tiragem. O adicional de dobra continua calculado no orçamento.",
          createCatalogPricingMarkup(FLYER_CATALOG, config.flyerPricing, "flyer-price")
        ),
      ],
      safeSection
    ),
    m2: createConfigGroupMarkup(
      "m2",
      "Aba: Cálculo de m²",
      "Aqui ficam as faixas de preço, acabamentos e produtos extras do cálculo por área.",
      m2Cards,
      safeSection
    ),
    "metro-linear": createConfigGroupMarkup(
      "metro-linear",
      "Aba: Metro linear",
      "Consulte aqui a tabela usada para DTF, UV, canvas, tecido e papéis vendidos por metro.",
      linearMeterCards,
      safeSection
    ),
    resinados: createConfigGroupMarkup(
      "resinados",
      "Aba: Resinados",
      "Ajuste aqui a tabela A3 usada no cálculo de adesivos resinados.",
      resinadosCards,
      safeSection
    ),
    "orcamento-livre": createConfigGroupMarkup(
      "orcamento-livre",
      "Aba: Orçamento livre",
      "Aqui você digita serviços avulsos com descrição e valor manual.",
      freeQuoteCards,
      safeSection
    ),
    os: createConfigGroupMarkup(
      "os",
      "Aba: Ordem de serviço",
      "Personalize os rótulos e o aviso usados na comanda impressa.",
      [createServiceOrderTemplateConfigMarkup(config)],
      safeSection
    ),
  };

  return [
    `
      <article class="config-overview config-overview-hero">
        <div class="config-hero-copy">
          <span class="config-kicker">Central inteligente de preços</span>
          <h3>Organize tudo com visual mais simples e pronto para venda</h3>
          <p class="helper-text">Primeiro escolha a aba que deseja editar. Depois ajuste preços, acabamentos ou produtos extras somente daquele bloco.</p>
          <div class="config-tip-grid">
            <article class="config-tip-card">
              <span class="config-tip-icon">P</span>
              <div>
                <strong>Preços</strong>
                <p>Atualize faixas e valores sem procurar em várias telas.</p>
              </div>
            </article>
            <article class="config-tip-card">
              <span class="config-tip-icon">A</span>
              <div>
                <strong>Acabamentos</strong>
                <p>Deixe ilhós, laminação e demais extras prontos para uso.</p>
              </div>
            </article>
            <article class="config-tip-card">
              <span class="config-tip-icon">D</span>
              <div>
                <strong>Dicas</strong>
                <p>Use o modo iniciante para o essencial e o avançado para os detalhes técnicos.</p>
              </div>
            </article>
          </div>
        </div>
        <div class="config-overview-toolbar">
          <div class="config-view-switch" role="group" aria-label="Modo da configuração">
            <button class="button button-small${viewMode === "basic" ? " is-active" : ""}" type="button" data-config-view-mode="basic">Modo iniciante</button>
            <button class="button button-small${viewMode === "advanced" ? " is-active" : ""}" type="button" data-config-view-mode="advanced">Modo avançado</button>
          </div>
          ${createConfigSectionTabsMarkup(safeSection)}
        </div>
      </article>
    `,
    configGroups[safeSection],
  ].join("");
}

function createConfigLockedMarkup() {
  return `
    <article class="config-lock-card">
      <span class="config-lock-badge">Área protegida</span>
      <h3>Configuração bloqueada</h3>
      <p>
        Digite a senha para liberar preços, cortes, acabamentos e produtos extras nesta sessão.
      </p>
      <form id="config-lock-form" class="config-lock-form">
        <label>
          <span>Senha de acesso</span>
          <input
            id="config-password-input"
            type="password"
            autocomplete="current-password"
            placeholder="Digite a senha"
          >
        </label>
        <div class="toolbar">
          <button class="button button-primary" type="submit">Desbloquear configuração</button>
        </div>
      </form>
      <p class="helper-text">
        Essa trava ajuda a evitar alterações sem permissão nos computadores da equipe.
      </p>
    </article>
  `;
}

function createConfigCardMarkup(title, copy, innerMarkup) {
  return `
    <article class="config-card">
      <div class="config-card-meta">
        <span class="config-card-tag">Configuração</span>
        <span class="config-card-tag subtle">Base compartilhada</span>
      </div>
      <h3>${escapeHtml(title)}</h3>
      ${copy ? `<p class="helper-text">${escapeHtml(copy)}</p>` : ""}
      ${innerMarkup}
    </article>
  `;
}

function createCatalogPricingMarkup(catalog, pricing, prefix) {
  return catalog.map((product) => {
    const modes = Object.keys(product.modes);
    const quantities = [...new Set(Object.values(product.modes).flat().map((tier) => tier.quantity))].sort((a, b) => a - b);
    const label = product.size
      ? `${product.production} | ${product.paper} | ${product.size}`
      : `${product.production} | ${product.label}`;
    return `
      <details class="catalog-price-group">
        <summary>${escapeHtml(label)}</summary>
        <table class="catalog-price-table">
          <thead><tr><th scope="col">Tiragem</th>${modes.map((mode) => `<th scope="col">${escapeHtml(mode)} (R$)</th>`).join("")}</tr></thead>
          <tbody>${quantities.map((quantity) => `
            <tr><th scope="row">${formatInteger(quantity)} un.</th>${modes.map((mode) => {
              const tier = product.modes[mode].find((entry) => entry.quantity === quantity);
              if (!tier) return "<td>—</td>";
              const total = pricing?.[product.id]?.[mode]?.[quantity] ?? tier.total;
              return `<td><input aria-label="${escapeHtml(`${label}, ${formatInteger(quantity)} unidades, ${mode}`)}" data-config-prefix="${escapeHtml(prefix)}" data-config-key="total" data-config-product-id="${escapeHtml(product.id)}" data-config-mode="${escapeHtml(mode)}" data-config-quantity="${quantity}" type="number" min="0" step="0.01" value="${escapeHtml(total)}"></td>`;
            }).join("")}</tr>
          `).join("")}</tbody>
        </table>
      </details>
    `;
  }).join("");
}

function createConfigDeleteButtonMarkup(type, payload, disabled = false) {
  const attributes = Object.entries(payload)
    .map(([key, value]) => `data-${key}="${escapeHtml(String(value))}"`)
    .join(" ");
  return `
    <button class="button button-small button-danger config-delete-button" type="button" title="Excluir este item" data-config-delete="${escapeHtml(type)}"${disabled ? " disabled" : ""} ${attributes}>
      Excluir
    </button>
  `;
}

function createInlineConfigBlockMarkup(title, innerMarkup, copy = "") {
  return `
    <section class="config-subblock">
      <h4>${escapeHtml(title)}</h4>
      ${copy ? `<p class="helper-text">${escapeHtml(copy)}</p>` : ""}
      ${innerMarkup}
    </section>
  `;
}

function createConfigGroupMarkup(id, title, copy, cards, activeSection = id) {
  const isActive = activeSection === id;
  return `
    <section class="config-group${isActive ? "" : " is-hidden"}" id="config-group-${escapeHtml(id)}"${isActive ? "" : " hidden"}>
      <div class="config-group-heading">
        <span class="config-group-kicker">Área de configuração</span>
        <h3>${escapeHtml(title)}</h3>
        <p class="helper-text">${escapeHtml(copy)}</p>
      </div>
      <div class="config-card-grid">
        ${cards.join("")}
      </div>
    </section>
  `;
}

function createTableMarkup(headers, rows, prefix, fields) {
  const head = [...headers, "Ações"].map((header) => `<th>${escapeHtml(header)}</th>`).join("");
  const body = rows
    .map((row, rowIndex) => {
      const cells = fields
        .map((field) => {
          const value = row[field.key] ?? "";
          return `
            <td>
              <input
                data-config-prefix="${escapeHtml(prefix)}"
                data-config-row="${rowIndex}"
                data-config-key="${escapeHtml(field.key)}"
                type="${field.type}"
                step="${field.step || "any"}"
                value="${escapeHtml(value)}"
              >
            </td>
          `;
        })
        .join("");
      const deleteButton = createConfigDeleteButtonMarkup(
        "config-row",
        {
          "config-prefix": prefix,
          "config-row": rowIndex,
        },
        rows.length <= 1
      );
      return `<tr>${cells}<td class="config-action-cell">${deleteButton}</td></tr>`;
    })
    .join("");

  return `
    <div class="table-shell">
      <table class="config-table">
        <thead><tr>${head}</tr></thead>
        <tbody>${body}</tbody>
      </table>
    </div>
  `;
}

function createSpiralTableMarkup(rows) {
  const body = rows
    .map(
      (row, rowIndex) => `
        <tr>
          <td><input data-config-prefix="spiral" data-config-row="${rowIndex}" data-config-key="maxSheets" type="number" step="1" value="${escapeHtml(row.maxSheets)}"></td>
          <td><input data-config-prefix="spiral" data-config-row="${rowIndex}" data-config-key="rate-1" type="number" step="0.01" value="${escapeHtml(row.rates?.["1"])}"></td>
          <td><input data-config-prefix="spiral" data-config-row="${rowIndex}" data-config-key="rate-21" type="number" step="0.01" value="${escapeHtml(row.rates?.["21"])}"></td>
          <td><input data-config-prefix="spiral" data-config-row="${rowIndex}" data-config-key="rate-51" type="number" step="0.01" value="${escapeHtml(row.rates?.["51"])}"></td>
          <td><input data-config-prefix="spiral" data-config-row="${rowIndex}" data-config-key="rate-101" type="number" step="0.01" value="${escapeHtml(row.rates?.["101"])}"></td>
        </tr>
      `
    )
    .join("");

  return `
    <div class="table-shell">
      <table class="config-table">
        <thead>
          <tr>
            <th>Folhas até</th>
            <th>1</th>
            <th>21</th>
            <th>51</th>
            <th>101</th>
          </tr>
        </thead>
        <tbody>${body}</tbody>
      </table>
    </div>
  `;
}

function createColorCutTableMarkup(cutPricing) {
  const body = (cutPricing.upToFiveSheets || [])
    .map(
      (row, rowIndex) => `
        <tr>
          <td><input data-config-prefix="cut-up5" data-config-row="${rowIndex}" data-config-key="minUp" type="number" step="1" value="${escapeHtml(row.minUp)}"></td>
          <td><input data-config-prefix="cut-up5" data-config-row="${rowIndex}" data-config-key="value" type="number" step="0.01" value="${escapeHtml(row.value)}"></td>
          <td><input data-config-prefix="cut-up5" data-config-row="${rowIndex}" data-config-key="label" type="text" value="${escapeHtml(row.label)}"></td>
        </tr>
      `
    )
    .join("");

  return `
    <div class="table-shell">
      <table class="config-table">
        <thead>
          <tr>
            <th>Mínimo por folha</th>
            <th>Valor</th>
            <th>Faixa</th>
          </tr>
        </thead>
        <tbody>${body}</tbody>
      </table>
    </div>
    <div class="config-grid">
      <label>
        <span>Acima de 5 folhas | valor por corte</span>
        <input data-config-prefix="cut-above5" data-config-row="0" data-config-key="aboveFiveSheetsPerCut" type="number" step="0.01" value="${escapeHtml(cutPricing.aboveFiveSheetsPerCut)}">
      </label>
    </div>
  `;
}

function createSpecialCutConfigMarkup(pricing) {
  const labels = ["1 folha", "2 a 5 folhas", "6 a 10 folhas", "11 a 30 folhas", "31 a 100 folhas", "101 folhas ou mais"];
  return SPECIAL_CUT_PAPERS.map((material) => createInlineConfigBlockMarkup(
    material.label,
    `<div class="table-shell"><table class="config-table"><thead><tr><th>Faixa</th><th>Valor por folha (R$)</th></tr></thead><tbody>${labels.map((label, index) => `<tr><td>${label}</td><td><input data-config-prefix="special-cut-${material.key}" data-config-row="${index}" data-config-key="value" type="number" min="0" step="0.01" value="${escapeHtml(pricing?.[material.key]?.[index]?.value ?? material.values[index])}"></td></tr>`).join("")}</tbody></table></div>`
  )).join("");
}

function createColorExtrasConfigMarkup(colorPrintExtras) {
  const extras = colorPrintExtras || createDefaultConfig().colorPrintExtras;
  return [
    createInlineConfigBlockMarkup(
      "Furo 6mm e 4mm",
      createTableMarkup(
        ["Qtd mínima", "Valor", "Faixa"],
        extras.holes,
        "color-extra-hole",
        [
          { key: "min", type: "number", step: "1" },
          { key: "value", type: "number", step: "0.01" },
          { key: "label", type: "text" },
        ]
      ),
      "Os dois tipos de furo usam os mesmos valores."
    ),
    createInlineConfigBlockMarkup(
      "Dobra",
      createTableMarkup(
        ["Qtd mínima", "Valor", "Faixa"],
        extras.folds,
        "color-extra-fold",
        [
          { key: "min", type: "number", step: "1" },
          { key: "value", type: "number", step: "0.01" },
          { key: "label", type: "text" },
        ]
      )
    ),
    createInlineConfigBlockMarkup(
      "Plastificação inteira",
      createTableMarkup(
        ["Qtd mínima", "Valor", "Faixa"],
        extras.laminationWhole?.a4 || [],
        "color-extra-lam-whole-a4",
        [
          { key: "min", type: "number", step: "1" },
          { key: "value", type: "number", step: "0.01" },
          { key: "label", type: "text" },
        ]
      ),
      "A aba de cálculo escolhe automaticamente entre A4, ofício e A3 conforme o melhor aproveitamento."
    ),
    createInlineConfigBlockMarkup(
      "Plastificação A3",
      createTableMarkup(
        ["Qtd mínima", "Valor", "Faixa"],
        extras.laminationWhole?.a3 || [],
        "color-extra-lam-whole-a3",
        [
          { key: "min", type: "number", step: "1" },
          { key: "value", type: "number", step: "0.01" },
          { key: "label", type: "text" },
        ]
      )
    ),
    createInlineConfigBlockMarkup(
      "Plastificação com mais de um por polaseal",
      createTableMarkup(
        ["Qtd por folha", "Valor total", "Faixa"],
        extras.laminationCombo || [],
        "color-extra-lam-combo",
        [
          { key: "quantity", type: "number", step: "1" },
          { key: "total", type: "number", step: "0.01" },
          { key: "label", type: "text" },
        ]
      )
    ),
  ].join("");
}

function createColorPrintA3ConfigMarkup(colorPrintPricingA3) {
  const pricing = colorPrintPricingA3 || createDefaultConfig().colorPrintPricingA3;
  return [
    createInlineConfigBlockMarkup(
      "Sulfite 75g",
      createTableMarkup(
        ["Qtd mínima", "Valor", "Faixa"],
        pricing["Sulfite 75g"],
        "color-a3-Sulfite 75g",
        [
          { key: "min", type: "number", step: "1" },
          { key: "value", type: "number", step: "0.01" },
          { key: "label", type: "text" },
        ]
      )
    ),
    createInlineConfigBlockMarkup(
      "Offset 120g",
      createTableMarkup(
        ["Qtd mínima", "Valor", "Faixa"],
        pricing["Offset 120g"],
        "color-a3-Offset 120g",
        [
          { key: "min", type: "number", step: "1" },
          { key: "value", type: "number", step: "0.01" },
          { key: "label", type: "text" },
        ]
      )
    ),
    createInlineConfigBlockMarkup(
      "Couche 170 / Offset 170 / Reciclato 170",
      createTableMarkup(
        ["Qtd mínima", "Valor", "Faixa"],
        pricing["170g"],
        "color-a3-170g",
        [
          { key: "min", type: "number", step: "1" },
          { key: "value", type: "number", step: "0.01" },
          { key: "label", type: "text" },
        ]
      )
    ),
    createInlineConfigBlockMarkup(
      "Couche 250 (305 x 457 mm) / Offset 240 / Reciclato 240 (A3)",
      createTableMarkup(
        ["Qtd mínima", "Valor", "Faixa"],
        pricing["250g"],
        "color-a3-250g",
        [
          { key: "min", type: "number", step: "1" },
          { key: "value", type: "number", step: "0.01" },
          { key: "label", type: "text" },
        ]
      )
    ),
    createInlineConfigBlockMarkup(
      "Couche 300 (305 x 457 mm) / Metalizados (A3)",
      createTableMarkup(
        ["Qtd mínima", "Valor", "Faixa"],
        pricing["300g"],
        "color-a3-300g",
        [
          { key: "min", type: "number", step: "1" },
          { key: "value", type: "number", step: "0.01" },
          { key: "label", type: "text" },
        ]
      )
    ),
  ].join("");
}

function createColorPrintSheetAreaMarkup(sheetArea) {
  const area = sheetArea || createDefaultConfig().colorPrintSheetArea;
  return createInlineConfigBlockMarkup(
    "Área imprimível da folha personalizada",
    `
      <div class="config-grid compact-grid">
        <label>
          <span>Largura útil (mm)</span>
          <input data-config-prefix="color-sheet-area" data-config-row="0" data-config-key="widthMm" type="number" step="1" value="${escapeHtml(area.widthMm)}">
        </label>
        <label>
          <span>Altura útil (mm)</span>
          <input data-config-prefix="color-sheet-area" data-config-row="0" data-config-key="heightMm" type="number" step="1" value="${escapeHtml(area.heightMm)}">
        </label>
      </div>
    `,
    "Usado somente quando o tamanho personalizado estiver selecionado na aba de impressos coloridos."
  );
}

function createResinConfigMarkup(resinPricing) {
  return [
    `
      <div class="config-grid compact-grid">
        <label>
          <span>Valor mínimo do pedido (R$)</span>
          <input data-config-prefix="resin" data-config-row="0" data-config-key="minimumOrderPrice" type="number" step="0.01" value="${escapeHtml(resinPricing.minimumOrderPrice)}">
        </label>
        <label>
          <span>Margem extra (%)</span>
          <input data-config-prefix="resin" data-config-row="0" data-config-key="markupPercent" type="number" step="0.01" value="${escapeHtml(resinPricing.markupPercent)}">
        </label>
      </div>
    `,
    createInlineConfigBlockMarkup(
      "Vinil branco e transparente",
      `
        <div class="preset-grid">
          <label>
            <span>1 folha A3</span>
            <input data-config-prefix="resin" data-config-row="0" data-config-key="standard-tier1" type="number" step="0.01" value="${escapeHtml(resinPricing.pricingByMaterial.standard.tier1)}">
          </label>
          <label>
            <span>2 folhas A3 (unidade)</span>
            <input data-config-prefix="resin" data-config-row="0" data-config-key="standard-tier2" type="number" step="0.01" value="${escapeHtml(resinPricing.pricingByMaterial.standard.tier2)}">
          </label>
          <label>
            <span>5 folhas A3 (unidade)</span>
            <input data-config-prefix="resin" data-config-row="0" data-config-key="standard-tier5" type="number" step="0.01" value="${escapeHtml(resinPricing.pricingByMaterial.standard.tier5)}">
          </label>
          <label>
            <span>10 folhas A3 (unidade)</span>
            <input data-config-prefix="resin" data-config-row="0" data-config-key="standard-tier10" type="number" step="0.01" value="${escapeHtml(resinPricing.pricingByMaterial.standard.tier10)}">
          </label>
        </div>
      `,
      "Tabela usada para adesivo branco e transparente."
    ),
    createInlineConfigBlockMarkup(
      "Vinil especial",
      `
        <div class="preset-grid">
          <label>
            <span>1 folha A3</span>
            <input data-config-prefix="resin" data-config-row="0" data-config-key="special-tier1" type="number" step="0.01" value="${escapeHtml(resinPricing.pricingByMaterial.special.tier1)}">
          </label>
          <label>
            <span>2 folhas A3 (unidade)</span>
            <input data-config-prefix="resin" data-config-row="0" data-config-key="special-tier2" type="number" step="0.01" value="${escapeHtml(resinPricing.pricingByMaterial.special.tier2)}">
          </label>
          <label>
            <span>5 folhas A3 (unidade)</span>
            <input data-config-prefix="resin" data-config-row="0" data-config-key="special-tier5" type="number" step="0.01" value="${escapeHtml(resinPricing.pricingByMaterial.special.tier5)}">
          </label>
          <label>
            <span>10 folhas A3 (unidade)</span>
            <input data-config-prefix="resin" data-config-row="0" data-config-key="special-tier10" type="number" step="0.01" value="${escapeHtml(resinPricing.pricingByMaterial.special.tier10)}">
          </label>
        </div>
      `,
      "Tabela usada para holográficos e outros materiais especiais."
    ),
  ].join("");
}

function createCredentialLanyardPricingMarkup(credentialLanyardPricing) {
  const pricing = credentialLanyardPricing || {};
  return [
    createInlineConfigBlockMarkup(
      "Cordões fixos",
      `
        <div class="config-grid compact-grid">
          <label>
            <span>Cordão roliço branco 2mm (R$ / un)</span>
            <input data-config-prefix="credential-lanyard-fixed" data-config-row="0" data-config-key="roundWhite2mm" type="number" step="0.01" value="${escapeHtml(pricing.roundWhite2mm)}">
          </label>
          <label>
            <span>Cordão de crachá liso (R$ / un)</span>
            <input data-config-prefix="credential-lanyard-fixed" data-config-row="0" data-config-key="plainBadge" type="number" step="0.01" value="${escapeHtml(pricing.plainBadge)}">
          </label>
        </div>
      `,
      "Use estes campos para os modelos com valor fixo por unidade."
    ),
    createInlineConfigBlockMarkup(
      "Cordão estampado 20mm",
      `
        <div class="preset-card-head">
          <div>
            <strong>Pacotes de venda</strong>
            <span class="helper-text">A mesma tabela vale para jacaré e mosquetão. O cálculo sempre fecha no próximo múltiplo de 10.</span>
          </div>
          <div class="toolbar">
            <button class="button button-small" type="button" data-add-credential-lanyard-band>Adicionar pacote</button>
          </div>
        </div>
        ${createTableMarkup(
          ["Quantidade", "Valor total", "Pacote"],
          pricing.printedPackages || [],
          "credential-lanyard-printed-package",
          [
            { key: "quantity", type: "number", step: "10" },
            { key: "total", type: "number", step: "0.01" },
            { key: "label", type: "text" },
          ]
        )}
      `,
      "Esses pacotes são usados na aba de produtos prontos quando o cordão estampado for vendido avulso."
    ),
  ].join("");
}

function createCredentialRoundLanyardPricingMarkup(credentialLanyardPricing) {
  const pricing = credentialLanyardPricing || {};
  return createInlineConfigBlockMarkup(
    "Cordão da credencial",
    `
      <div class="config-grid compact-grid">
        <label>
          <span>Cordão roliço branco 2mm (R$ / un)</span>
          <input data-config-prefix="credential-lanyard-fixed" data-config-row="0" data-config-key="roundWhite2mm" type="number" step="0.01" value="${escapeHtml(pricing.roundWhite2mm)}">
        </label>
      </div>
    `,
    "Este é o cordão usado diretamente na aba de credenciais."
  );
}

function createReadyProductPricingMarkup(readyProductPricing) {
  const pricing = readyProductPricing || createDefaultReadyProductPricing();
  const configurableProducts = READY_PRODUCT_CATALOG.filter(
    (product) => product.pricingMode !== "plainBadge" && product.pricingMode !== "printedBadge"
  );
  const unitProducts = configurableProducts.filter((product) => product.pricingMode !== "tieredUnit");
  const tieredProducts = configurableProducts.filter((product) => product.pricingMode === "tieredUnit");

  return [
    createInlineConfigBlockMarkup(
      "Valores por unidade",
      `
        <div class="table-shell">
          <table class="config-table">
            <thead><tr><th>Produto</th><th>Categoria</th><th>Valor un. (R$)</th><th>Descrição padrão no orçamento</th></tr></thead>
            <tbody>
              ${unitProducts.map((product) => {
                const productPricing = pricing[product.id] || {};
                return `
                  <tr>
                    <td>${escapeHtml(product.label)}</td>
                    <td>${escapeHtml(product.category)}</td>
                    <td><input data-config-prefix="ready-product" data-config-key="unitPrice" data-ready-product-id="${escapeHtml(product.id)}" type="number" min="0" step="0.01" value="${escapeHtml(productPricing.unitPrice ?? product.unitPrice ?? 0)}"></td>
                    <td><input data-config-prefix="ready-product" data-config-key="quoteDescription" data-ready-product-id="${escapeHtml(product.id)}" type="text" value="${escapeHtml(productPricing.quoteDescription ?? product.quoteDescription ?? "")}" placeholder="Usar nome do produto"></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      `,
      "Os produtos sem faixa usam diretamente o valor unitário definido acima."
    ),
    ...tieredProducts.map((product) => {
      const productPricing = pricing[product.id] || {};
      const tiers = Array.isArray(productPricing.tiers) ? productPricing.tiers : product.tiers || [];
      return createInlineConfigBlockMarkup(
        product.label,
        `
          <div class="config-grid compact-grid">
            <label><span>Pedido mínimo (un.)</span><input data-config-prefix="ready-product" data-config-key="minQuantity" data-ready-product-id="${escapeHtml(product.id)}" type="number" min="0" step="1" value="${escapeHtml(productPricing.minQuantity ?? product.minQuantity ?? 0)}"></label>
            <label><span>Descrição padrão no orçamento</span><input data-config-prefix="ready-product" data-config-key="quoteDescription" data-ready-product-id="${escapeHtml(product.id)}" type="text" value="${escapeHtml(productPricing.quoteDescription ?? product.quoteDescription ?? "")}" placeholder="Usar nome do produto"></label>
          </div>
          <div class="table-shell">
            <table class="config-table">
              <thead><tr><th>Quantidade mínima da faixa</th><th>Valor un. (R$)</th><th>Nome da faixa</th></tr></thead>
              <tbody>
                ${tiers.map((tier, tierIndex) => `
                  <tr>
                    <td><input data-config-prefix="ready-product" data-config-key="min" data-ready-product-id="${escapeHtml(product.id)}" data-ready-product-tier="${tierIndex}" type="number" min="1" step="1" value="${escapeHtml(tier.min)}"></td>
                    <td><input data-config-prefix="ready-product" data-config-key="value" data-ready-product-id="${escapeHtml(product.id)}" data-ready-product-tier="${tierIndex}" type="number" min="0" step="0.01" value="${escapeHtml(tier.value)}"></td>
                    <td><input data-config-prefix="ready-product" data-config-key="label" data-ready-product-id="${escapeHtml(product.id)}" data-ready-product-tier="${tierIndex}" type="text" value="${escapeHtml(tier.label)}"></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `,
        "A faixa com a maior quantidade mínima que não ultrapasse o pedido será aplicada."
      );
    }),
  ].join("");
}

function createCredentialPsPricingMarkup(m2Pricing) {
  const products = [
    { key: "ps1mm", label: "PS 1mm" },
    { key: "ps2mm", label: "PS 2mm" },
  ];

  return products
    .map((product) =>
      createInlineConfigBlockMarkup(
        product.label,
        createTableMarkup(
          ["Limite da faixa", "Valor", "Faixa"],
          m2Pricing?.[product.key] || [],
          `credential-${product.key}`,
          [
            { key: "min", type: "number", step: "0.01" },
            { key: "value", type: "number", step: "0.01" },
            { key: "label", type: "text" },
          ]
        ),
        "Essas faixas abastecem o cálculo de credenciais em PS."
      )
    )
    .join("");
}

function createCredentialLaminationConfigMarkup(m2Finishes) {
  const finishes = Array.isArray(m2Finishes) ? m2Finishes : [];
  const laminationIndex = finishes.findIndex((finish) =>
    String(finish?.id || "").toLowerCase() === "laminacao"
    || String(finish?.label || "").trim().toLowerCase() === "laminação".toLowerCase()
    || String(finish?.label || "").trim().toLowerCase() === "laminacao"
  );

  if (laminationIndex === -1) {
    return `<p class="helper-text">A laminação não foi localizada na base atual.</p>`;
  }

  const lamination = finishes[laminationIndex];
  return createInlineConfigBlockMarkup(
    "Laminação",
    `
      <div class="config-grid compact-grid">
        <label>
          <span>Valor da laminação (R$ por m²)</span>
          <input data-config-prefix="m2-finish" data-config-row="${laminationIndex}" data-config-key="price" type="number" step="0.01" value="${escapeHtml(lamination.price)}">
        </label>
      </div>
    `,
    "Esse valor é usado quando a credencial for calculada com laminação."
  );
}

function createM2PricingMarkup(m2Pricing) {
  const rows = M2_CATALOG.map((product) => {
    const bands = m2Pricing?.[product.configKey] || [];
    return `
      <section class="m2-config-block">
        <div class="m2-config-heading">
          <h4>${escapeHtml(product.label)}</h4>
          <button class="button button-small" type="button" data-add-m2-pricing="${escapeHtml(product.configKey)}">Adicionar faixa</button>
        </div>
        ${createTableMarkup(
          ["Limite da faixa", "Valor", "Faixa"],
          bands,
          `m2-${product.configKey}`,
          [
            { key: "min", type: "number", step: "0.01" },
            { key: "value", type: "number", step: "0.01" },
            { key: "label", type: "text" },
          ]
        )}
      </section>
    `;
  }).join("");

  return `<div class="m2-config-list">${rows}</div>`;
}

function createM2MediaMarkup(mediaList) {
  return `
    <div class="m2-config-heading">
      <h4>Mídias disponíveis</h4>
      <button class="button button-small button-primary" type="button" data-add-m2-media="1">Adicionar mídia</button>
    </div>
    <div class="m2-media-list">
      ${(mediaList || []).map((media, index) => `
        <div class="m2-media-row">
          <label><span>Nome da mídia</span><input data-m2-media-index="${index}" type="text" value="${escapeHtml(media.label)}" placeholder="Ex.: Lona fosca"></label>
          ${createConfigDeleteButtonMarkup("m2-media", { "media-index": index })}
        </div>
      `).join("") || `<p class="helper-text">Nenhuma mídia cadastrada. Use o botão acima para adicionar.</p>`}
    </div>`;
}

function createM2FinishesMarkup(m2Finishes) {
  const rows = (m2Finishes || [])
    .map(
      (finish, rowIndex) => `
        <tr>
          <td><input data-config-prefix="m2-finish" data-config-row="${rowIndex}" data-config-key="label" type="text" value="${escapeHtml(finish.label || "")}"></td>
          <td>
            <select data-config-prefix="m2-finish" data-config-row="${rowIndex}" data-config-key="type">
              <option value="eyelet"${finish.type === "eyelet" ? " selected" : ""}>Ilhós por unidade</option>
              <option value="perimeter"${finish.type === "perimeter" ? " selected" : ""}>Perímetro</option>
              <option value="area"${finish.type === "area" ? " selected" : ""}>Área em m²</option>
            </select>
          </td>
          <td><input data-config-prefix="m2-finish" data-config-row="${rowIndex}" data-config-key="price" type="number" step="0.01" value="${escapeHtml(finish.price)}"></td>
          <td><input data-config-prefix="m2-finish" data-config-row="${rowIndex}" data-config-key="minimumPrice" type="number" min="0" step="0.01" value="${escapeHtml(finish.minimumPrice ?? 0)}"></td>
          <td><input data-config-prefix="m2-finish" data-config-row="${rowIndex}" data-config-key="spacingCm" type="number" step="1" value="${escapeHtml(finish.spacingCm ?? "")}"></td>
          <td class="config-action-cell">
            ${createConfigDeleteButtonMarkup(
              "m2-finish",
              { "finish-row": rowIndex },
              (m2Finishes || []).length <= 1
            )}
          </td>
        </tr>
      `
    )
    .join("");

  return `
    <div class="config-grid">
      <button class="button button-primary" type="button" data-add-m2-finish="1">Adicionar acabamento</button>
    </div>
    <p class="helper-text">Use "Ilhós por unidade" para acabamentos baseados na quantidade de ilhós. Nos demais, o espaçamento pode ficar vazio.</p>
    <div class="table-shell">
      <table class="config-table">
        <thead>
          <tr>
            <th>Nome</th>
            <th>Como calcula</th>
            <th>Valor</th>
            <th>Valor mínimo (R$)</th>
            <th>Espaçamento padrão (cm)</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function createM2FinishPickerMarkup(row, config) {
  const selectedIds = Array.isArray(row.finishIds) ? row.finishIds : [];
  const finishes = Array.isArray(config.m2Finishes) ? config.m2Finishes : [];
  const selectedLabels = selectedIds
    .map((finishId) => finishes.find((finish) => finish.id === finishId)?.label)
    .filter(Boolean);
  const buttonLabel = selectedLabels.length
    ? `Acabamentos (${selectedLabels.length})`
    : "Sem acabamento";

  return `
    <div class="finish-picker">
      <button class="button finish-picker-button" type="button" data-finish-picker-toggle data-finish-row-id="${escapeHtml(row.id)}">
        <span>${escapeHtml(buttonLabel)}</span>
        <span class="finish-picker-chevron">▾</span>
      </button>
    </div>
  `;
}

function getColorFinishSelectionCount(row) {
  let count = 0;
  if (row.specialCut) count += 1;
  if (row.cutPriceOverride !== "" && row.cutPriceOverride !== null && typeof row.cutPriceOverride !== "undefined") count += 1;
  if (row.holeOption && row.holeOption !== "Sem furo") count += 1;
  if (row.foldOption && row.foldOption !== "Sem dobra") count += 1;
  return count;
}

function createColorFinishPickerMarkup(row) {
  const selectedCount = getColorFinishSelectionCount(row);
  const buttonLabel = selectedCount ? `Acabamentos (${selectedCount})` : "Sem acabamento";

  return `
    <div class="finish-picker">
      <button class="button finish-picker-button" type="button" data-color-finish-toggle>
        <span>${escapeHtml(buttonLabel)}</span>
        <span class="finish-picker-chevron">▾</span>
      </button>
    </div>
  `;
}

function createCatalogTabCardMarkup(tab, title, sections, config, viewMode = "basic") {
  const products = Array.isArray(sections) ? sections.filter((item) => item?.tab === tab) : [];
  const isAdvanced = viewMode === "advanced";
  return `
    <article class="config-card nested-card">
      <div class="m2-config-heading">
        <h3>${escapeHtml(title)}</h3>
        <button class="button button-small" type="button" data-add-catalog-product="${escapeHtml(tab)}">Adicionar produto</button>
      </div>
      <p class="helper-text">Crie novos produtos para aparecer nesta aba do orçamento.</p>
      ${products.length ? `
        <div class="nested-list">
          ${products.map((product, productIndex) => `
            <div class="nested-row${isAdvanced ? " is-advanced" : ""}">
              <label>
                <span>Nome do produto</span>
                <input data-catalog-product-key="label" data-catalog-product-tab="${escapeHtml(tab)}" data-catalog-product-index="${productIndex}" type="text" value="${escapeHtml(product.label || "")}" placeholder="Ex.: Lona 440g">
              </label>
              <label${isAdvanced ? "" : ' class="is-hidden-basic"'}>
                <span>Código interno</span>
                <input data-catalog-product-key="id" data-catalog-product-tab="${escapeHtml(tab)}" data-catalog-product-index="${productIndex}" type="text" value="${escapeHtml(product.id || "")}" placeholder="Ex.: lona-440g">
              </label>
              <label${isAdvanced ? "" : ' class="is-hidden-basic"'}>
                <span>Observação opcional</span>
                <input data-catalog-product-key="note" data-catalog-product-tab="${escapeHtml(tab)}" data-catalog-product-index="${productIndex}" type="text" value="${escapeHtml(product.note || "")}" placeholder="Texto auxiliar">
              </label>
              <div class="config-row-toolbar">
                ${createConfigDeleteButtonMarkup(
                  "catalog-product",
                  {
                    "catalog-tab": tab,
                    "catalog-index": productIndex,
                  }
                )}
              </div>
            </div>
            ${tab === "m2" ? createM2ProductPricingMarkup(product, productIndex, config, viewMode) : ""}
          `).join("")}
        </div>
      ` : `<div class="empty-state"><strong>Nenhum produto extra cadastrado</strong><span>Use o botão "Adicionar produto" para montar esta aba do jeito da sua gráfica.</span></div>`}
    </article>
  `;
}

function createM2ProductPricingMarkup(product, productIndex, config, viewMode = "basic") {
  const pricingKey = product.pricingKey || "banner";
  const bands = config.m2Pricing?.[pricingKey] || [];
  const isAdvanced = viewMode === "advanced";
  return `
    <div class="m2-product-pricing">
      <div class="config-field-grid${isAdvanced ? " is-advanced" : ""}">
        <label>
          <span>Base de preços</span>
          <select data-catalog-product-key="pricingKey" data-catalog-product-tab="m2" data-catalog-product-index="${productIndex}">
            <option value="digitalCut"${pricingKey === "digitalCut" ? " selected" : ""}>Adesivo digital</option>
            <option value="uvCut"${pricingKey === "uvCut" ? " selected" : ""}>Adesivo UV</option>
            <option value="uvVerniz"${pricingKey === "uvVerniz" ? " selected" : ""}>UV com verniz/branco</option>
            <option value="flatCut"${pricingKey === "flatCut" ? " selected" : ""}>Corte reto</option>
            <option value="banner"${pricingKey === "banner" ? " selected" : ""}>Banner</option>
            <option value="perfurado"${pricingKey === "perfurado" ? " selected" : ""}>Perfurado</option>
            <option value="ps1mm"${pricingKey === "ps1mm" ? " selected" : ""}>PS 1mm</option>
            <option value="ps2mm"${pricingKey === "ps2mm" ? " selected" : ""}>PS 2mm</option>
          </select>
        </label>
        <label${isAdvanced ? "" : ' class="is-hidden-basic"'}>
          <span>Sangra automática (mm)</span>
          <input data-catalog-product-key="bleedMm" data-catalog-product-tab="m2" data-catalog-product-index="${productIndex}" type="number" step="0.01" value="${escapeHtml(product.bleedMm ?? 0)}">
        </label>
        <div>
          <span class="helper-text">Faixas de preço</span>
          <div class="toolbar">
            <button class="button button-small" type="button" data-add-m2-band="${escapeHtml(pricingKey)}">Adicionar faixa de preço</button>
          </div>
        </div>
      </div>
      ${createTableMarkup(
        ["Limite da faixa", "Valor", "Faixa"],
        bands,
        `m2-${pricingKey}`,
        [
          { key: "min", type: "number", step: "0.01" },
          { key: "value", type: "number", step: "0.01" },
          { key: "label", type: "text" },
        ]
      )}
    </div>
  `;
}

function getConfigArrayByPrefix(config, prefix) {
  if (prefix === "bw") return config.printPricing.blackWhite;
  if (prefix === "bw-a3") return config.printPricing.blackWhiteA3;
  if (prefix === "inkjet") return config.printPricing.inkjet;
  if (prefix === "laser") return config.printPricing.laser;
  if (prefix === "booklet") return config.bookletPricing;
  if (prefix === "spiral") return config.spiralPricing;
  if (prefix === "cut-up5") return config.cutPricing.upToFiveSheets;
  if (prefix === "cut-above5") return config.cutPricing;
  if (prefix.startsWith("special-cut-")) return config.colorSpecialCutPricing?.[prefix.slice(12)];
  if (prefix === "credential-lanyard-printed") return config.credentialLanyardPricing?.printed;
  if (prefix === "credential-lanyard-printed-package") return config.credentialLanyardPricing?.printedPackages;
  if (prefix === "color-extra-hole") return config.colorPrintExtras?.holes;
  if (prefix === "color-extra-fold") return config.colorPrintExtras?.folds;
  if (prefix === "color-extra-lam-whole-a4") return config.colorPrintExtras?.laminationWhole?.a4;
  if (prefix === "color-extra-lam-whole-a3") return config.colorPrintExtras?.laminationWhole?.a3;
  if (prefix === "color-extra-lam-combo") return config.colorPrintExtras?.laminationCombo;
  if (prefix.startsWith("m2-")) return config.m2Pricing[prefix.slice(3)];
  if (prefix.startsWith("color-a3-")) return config.colorPrintPricingA3?.[prefix.slice(9)];
  if (prefix.startsWith("color-")) return config.colorPrintPricing[prefix.slice(6)];
  if (prefix.startsWith("cover-")) {
    return config.coverPricing[prefix.slice(6)];
  }
  return null;
}

function getM2Catalog(config) {
  const baseCatalog = [...M2_CATALOG];
  const extraSections = Array.isArray(config.catalogSections) ? config.catalogSections : [];
  for (const section of extraSections) {
    if (section?.tab !== "m2") {
      continue;
    }
    if (!section || typeof section !== "object" || !section.id || !section.label) {
      continue;
    }
    if (baseCatalog.some((item) => item.id === section.id)) {
      continue;
    }
    baseCatalog.push({
      id: section.id,
      label: section.label,
      configKey: `custom-${section.id}`,
      pricingKey: section.pricingKey || "banner",
      bleedMm: Number(section.bleedMm || 0),
      note: section.note || "",
    });
  }
  return baseCatalog;
}

function getM2MediaLabel(row, config) {
  if (!row.mediaId) return "";
  const media = (config.m2Media || DEFAULT_M2_MEDIA).find((item) => item.id === row.mediaId);
  return media?.label || row.mediaLabel || "";
}

function buildM2MediaOptions(currentValue, config) {
  const media = config.m2Media || DEFAULT_M2_MEDIA;
  return `<option value="">Selecionar mídia</option>${media.map((item) => `<option value="${escapeHtml(item.id)}"${item.id === currentValue ? " selected" : ""}>${escapeHtml(item.label)}</option>`).join("")}`;
}

function calculateM2FinishExtra(row, product, config, onlyFinishId = null) {
  const finishes = Array.isArray(config.m2Finishes) ? config.m2Finishes : [];
  const selected = finishes.filter((finish) => Array.isArray(row.finishIds) && row.finishIds.includes(finish.id) && (!onlyFinishId || finish.id === onlyFinishId));
  const dimensions = getM2RowDimensions(row);
  const widthCm = dimensions.widthCm;
  const heightCm = dimensions.heightCm;
  const areaM2 = (dimensions.widthMm * dimensions.heightMm) / 1000000;
  const perimeterCm = (widthCm * 2) + (heightCm * 2);
  const overrides = row.finishOverrides && typeof row.finishOverrides === "object" ? row.finishOverrides : {};

  return selected.reduce((sum, finish) => {
    const price = Number(finish.price || 0);
    if (finish.type === "eyelet") {
      const spacingCm = Math.max(1, Number(finish.spacingCm || 0));
      const manualPieces = toWholeNumber(overrides[finish.id]);
      const pieces = manualPieces > 0 ? manualPieces : Math.max(4, Math.ceil(perimeterCm / spacingCm));
      return sum + pieces * price;
    }
    if (finish.type === "perimeter") {
      return sum + (perimeterCm / 100) * price;
    }
    if (finish.type === "area") {
      return sum + areaM2 * price;
    }
    return sum;
  }, 0);
}

function calculateM2FinishTotal(row, product, config, quantity) {
  const finishes = Array.isArray(config.m2Finishes) ? config.m2Finishes : [];
  const selectedIds = Array.isArray(row.finishIds) ? row.finishIds : [];
  return finishes.reduce((sum, finish) => {
    if (!selectedIds.includes(finish.id)) return sum;
    const calculatedPrice = calculateM2FinishExtra(row, product, config, finish.id) * quantity;
    return sum + Math.max(calculatedPrice, toMoneyNumber(finish.minimumPrice));
  }, 0);
}

function getM2FinishSummary(row, config) {
  const finishes = Array.isArray(config.m2Finishes) ? config.m2Finishes : [];
  const selected = finishes.filter((finish) => Array.isArray(row.finishIds) && row.finishIds.includes(finish.id));
  const dimensions = getM2RowDimensions(row);
  const widthCm = dimensions.widthCm;
  const heightCm = dimensions.heightCm;
  const areaM2 = (dimensions.widthMm * dimensions.heightMm) / 1000000;
  const perimeterCm = (widthCm * 2) + (heightCm * 2);
  const overrides = row.finishOverrides && typeof row.finishOverrides === "object" ? row.finishOverrides : {};

  return selected.map((finish) => {
    if (finish.type === "eyelet") {
      const spacingCm = Math.max(1, Number(finish.spacingCm || 0));
      const manualPieces = toWholeNumber(overrides[finish.id]);
      const pieces = manualPieces > 0 ? manualPieces : Math.max(4, Math.ceil(perimeterCm / spacingCm));
      const sourceLabel = manualPieces > 0 ? "manual" : "auto";
      return `${finish.label}: ${pieces} ilhós (${sourceLabel}) | espaçamento ${spacingCm} cm`;
    }
    if (finish.type === "perimeter") {
      return `${finish.label}: ${formatMeasure(perimeterCm / 100)} m lineares`;
    }
    if (finish.type === "area") {
      return `${finish.label}: ${formatAreaM2(areaM2)} m²`;
    }
    return finish.label;
  });
}

function getM2RowDimensions(row) {
  const widthInput = Number(row.widthMm || 0);
  const heightInput = Number(row.heightMm || 0);
  const factor = row.measureUnit === "m" ? 100 : 1;
  const widthCm = widthInput * factor;
  const heightCm = heightInput * factor;
  const widthMm = widthCm * 10;
  const heightMm = heightCm * 10;
  return {
    widthCm,
    heightCm,
    widthMm,
    heightMm,
  };
}

function buildApostilaCoverDetail(row) {
  const parts = [];
  const hasCover = (row.coverType && row.coverType !== "Sem capa") || Number(row.coverTotal) > 0;
  const hasBackCover = (row.backCoverType && row.backCoverType !== "Sem contracapa") || Number(row.backTotal) > 0;
  const paperDetail = (paper) => row.size === "A3" && usesHeavyCoucheSheet(paper)
    ? `${paper} (folha ${HEAVY_COUCHE_SHEET_LABEL})` : paper;

  if (hasCover) {
    parts.push(`Capa: ${row.coverType && row.coverType !== "Sem capa" ? row.coverType : "Colorida"} | ${paperDetail(row.coverPaper || "Papel não informado")}`);
  }

  if (hasBackCover) {
    parts.push(`Contracapa: ${row.backCoverType && row.backCoverType !== "Sem contracapa" ? row.backCoverType : "Colorida"} | ${paperDetail(row.backCoverPaper || "Papel não informado")}`);
  }

  return parts.join(" | ");
}

function isResinRowActive(row) {
  return Boolean((row.description || "").trim() || Number(row.widthMm) > 0 || Number(row.heightMm) > 0 || Number(row.quantity) > 0);
}

function getResinMaterialLabel(materialType) {
  return RESIN_MATERIAL_LABELS[materialType] || RESIN_MATERIAL_LABELS.white;
}

function getResinMaterialGroup(materialType) {
  return materialType === "holo-gold" || materialType === "holo-silver" ? "special" : "standard";
}

function getResinSheetUnitPrice(resinPricing, materialType, sheetsNeeded) {
  const pricingByMaterial = resinPricing?.pricingByMaterial || {};
  const table = pricingByMaterial[getResinMaterialGroup(materialType)] || pricingByMaterial.standard || {};
  if (sheetsNeeded >= 10) {
    return toMoneyNumber(table.tier10);
  }
  if (sheetsNeeded >= 5) {
    return toMoneyNumber(table.tier5);
  }
  if (sheetsNeeded >= 2) {
    return toMoneyNumber(table.tier2);
  }
  return toMoneyNumber(table.tier1);
}

function getResinLayoutOption(pieceWidthMm, pieceHeightMm) {
  const fitAcross = Math.floor(A3_WIDTH_MM / pieceWidthMm);
  const fitDown = Math.floor(A3_HEIGHT_MM / pieceHeightMm);
  const piecesPerSheet = fitAcross * fitDown;
  return {
    fitAcross,
    fitDown,
    piecesPerSheet,
    leftoverWidth: Math.max(A3_WIDTH_MM - (fitAcross * pieceWidthMm), 0),
    leftoverHeight: Math.max(A3_HEIGHT_MM - (fitDown * pieceHeightMm), 0),
  };
}

function formatResinMeasureCm(valueMm) {
  return formatMeasure(toDecimalNumber(valueMm) / 10);
}

function calculateResinRow(source, config, index) {
  const widthMm = toDecimalNumber(source.widthMm);
  const heightMm = toDecimalNumber(source.heightMm);
  const quantity = toWholeNumber(source.quantity);
  const active = isResinRowActive({ ...source, widthMm, heightMm, quantity });
  const materialType = source.materialType || "white";
  const materialLabel = getResinMaterialLabel(materialType);
  const description = (source.description || "").trim() || `Adesivo resinado ${index + 1}`;
  const resinPricing = config.resinPricing || createDefaultConfig().resinPricing;
  const artCreationFee = getArtCreationFee(source);

  const baseRow = {
    ...source,
    active,
    valid: false,
    description,
    materialType,
    materialLabel,
    widthMm,
    heightMm,
    quantity,
    finalWidthMm: widthMm > 0 ? widthMm + RESIN_MARGIN_MM : 0,
    finalHeightMm: heightMm > 0 ? heightMm + RESIN_MARGIN_MM : 0,
    fitAcross: 0,
    fitDown: 0,
    piecesPerSheet: 0,
    leftoverWidth: 0,
    leftoverHeight: 0,
    sheetsNeeded: 0,
    producedQuantity: 0,
    sheetPrice: getResinSheetUnitPrice(resinPricing, materialType, 1),
    artCreationFee,
    subtotalBeforeDiscount: 0,
    discountAmount: 0,
    discountDescription: "",
    total: 0,
    unitValue: 0,
    orientation: "-",
    minimumOrderPrice: toMoneyNumber(resinPricing.minimumOrderPrice),
    warning: "",
  };

  if (!active) {
    return baseRow;
  }

  if (!widthMm || !heightMm || !quantity) {
    return {
      ...baseRow,
      warning: `Item ${String(index + 1).padStart(2, "0")}: preencha largura, altura e quantidade maiores que zero.`,
    };
  }

  const normal = getResinLayoutOption(baseRow.finalWidthMm, baseRow.finalHeightMm);
  const rotated = getResinLayoutOption(baseRow.finalHeightMm, baseRow.finalWidthMm);
  const chosen = rotated.piecesPerSheet > normal.piecesPerSheet ? rotated : normal;
  const orientation = chosen === rotated ? "Girado para melhor aproveitamento" : "Normal";

  if (!chosen.piecesPerSheet) {
    return {
      ...baseRow,
      orientation,
      warning: `Item ${String(index + 1).padStart(2, "0")}: essa medida com a folga de resina não cabe dentro do A3.`,
    };
  }

  const sheetsNeeded = Math.ceil(quantity / chosen.piecesPerSheet);
  const producedQuantity = sheetsNeeded * chosen.piecesPerSheet;
  const sheetPrice = getResinSheetUnitPrice(resinPricing, materialType, sheetsNeeded);
  const subtotal = sheetsNeeded * sheetPrice;
  const totalWithMarkup = subtotal + (subtotal * (toMoneyNumber(resinPricing.markupPercent) / 100));
  const totalBeforeDiscount = Math.max(toMoneyNumber(resinPricing.minimumOrderPrice), totalWithMarkup);
  const rowDiscount = applyRowDiscount(source, totalBeforeDiscount + artCreationFee, quantity);
  return {
    ...baseRow,
    valid: true,
    fitAcross: chosen.fitAcross,
    fitDown: chosen.fitDown,
    piecesPerSheet: chosen.piecesPerSheet,
    leftoverWidth: chosen.leftoverWidth,
    leftoverHeight: chosen.leftoverHeight,
    sheetsNeeded,
    producedQuantity,
    sheetPrice,
    ...rowDiscount,
    orientation,
    warning: "",
  };
}

function calculateResinWorkbook(state, config) {
  const rows = state.resinItems.map((row, index) => calculateResinRow({
    ...createDefaultResinRow(index),
    ...row,
    id: row?.id || `resin-row-${index + 1}`,
  }, config, index));
  const activeRows = rows.filter((row) => row.active && row.valid);
  const warnings = rows.filter((row) => row.warning).map((row) => row.warning);
  const totalQuantity = activeRows.reduce((sum, row) => sum + row.quantity, 0);
  const totalGeneral = activeRows.reduce((sum, row) => sum + row.total, 0);
  let message = "Preencha as linhas abaixo para calcular várias medidas de resinado no mesmo orçamento.";
  let tone = "neutral";

  if (warnings.length > 0) {
    message = "Algumas linhas de resinado precisam de ajuste antes de fechar o cálculo.";
    tone = "warning";
  } else if (activeRows.length > 0) {
    message = "Cálculo de resinados atualizado com sucesso.";
    tone = "success";
  }

  return {
    rows,
    activeRows,
    warnings,
    message,
    tone,
    totals: {
      activeLines: activeRows.length,
      totalQuantity,
      totalGeneral,
      averageValue: totalQuantity > 0 ? totalGeneral / totalQuantity : 0,
    },
  };
}

function collectQuoteUrgencyItems(workbooks) {
  const sources = ["apostila", "color", "credential", "ready", "freeQuote", "businessCard", "flyer", "blockSulfite", "blockAutocopiativo", "linearMeter", "m2", "resin"];
  return workbooks.flatMap((workbook, sourceIndex) => workbook.activeRows.map((row, index) => ({
    key: `${sources[sourceIndex]}:${row.id || index}`,
    description: (sources[sourceIndex] === "m2" ? getM2RowDescription(row) : sources[sourceIndex] === "freeQuote" ? row.itemName : sources[sourceIndex] === "ready" ? row.productLabel : row.description) || row.productLabel || `Item ${index + 1}`,
    total: Math.max(0, toMoneyNumber(row.total)),
  })));
}

function getReadyProductQuoteDescription(row) {
  const description = String(row.description || "").trim();
  return description.toLocaleLowerCase("pt-BR") === String(row.productLabel || "").trim().toLocaleLowerCase("pt-BR")
    ? ""
    : description;
}

function calculateQuoteUrgency(state, items, quoteDiscount) {
  const subtotal = items.reduce((sum, item) => sum + item.total, 0);
  const selectedKeys = new Set(state.quoteUrgency.selectedItemKeys);
  const selectedItems = state.quoteUrgency.scope === "selected"
    ? items.filter((item) => selectedKeys.has(item.key))
    : items;
  const selectedSubtotal = selectedItems.reduce((sum, item) => sum + item.total, 0);
  const discountedBase = subtotal > 0 ? selectedSubtotal * (quoteDiscount.total / subtotal) : 0;
  const options = {};
  for (const option of ["tomorrow", "today"]) {
    const setting = state.quoteUrgency[option];
    const amount = setting.value > 0 && selectedSubtotal > 0
      ? Math.round((setting.type === "%" ? discountedBase * setting.value / 100 : setting.value) * 100) / 100
      : 0;
    options[option] = {
      amount,
      total: Math.round((quoteDiscount.total + amount) * 100) / 100,
      setting,
      active: amount > 0,
    };
  }
  return { ...options, selectedItems };
}

function collectQuoteEntries(workbook, colorWorkbook, credentialWorkbook, readyWorkbook, freeQuoteWorkbook, businessCardWorkbook, flyerWorkbook, blockSulfiteWorkbook, blockAutocopiativoWorkbook, linearMeterWorkbook, m2Workbook, resinWorkbook) {
  return [
    ...workbook.activeRows.map((row, index) => {
      const coverDetail = buildApostilaCoverDetail(row);
      return {
        source: "apostila",
        sourceIndex: index,
        kind: row.productType === "Cardápio plastificado" ? "Cardápio plastificado" : "Apostila",
        description: row.description,
        detail: `${formatInteger(row.quantity)} ${getApostilaQuantityLabel(row)} | ${getApostilaSizeDetail(row)} | ${formatInteger(row.pages)} páginas${row.colorPages > 0 ? ` (${formatInteger(row.blackWhitePages)} PB + ${formatInteger(row.colorPages)} coloridas)` : ""} | ${buildApostilaPrintDetail(row)} | ${row.finishing}${getMenuQuoteDetail(row) ? ` | ${getMenuQuoteDetail(row)}` : ""}${row.bindingGroup ? ` | Grupo ${row.bindingGroup}` : ""}`,
        extraDetail: coverDetail,
        artDetail: formatArtCreationDetail(row),
        discountDetail: row.discountDescription,
        total: row.total,
      };
    }),
    ...colorWorkbook.activeRows.map((row, index) => ({
      source: "color",
      sourceIndex: index,
      kind: "",
      description: row.description,
      detail: getColorPrintQuoteDetail(row),
      extraDetail: row.colorExtrasSummary || "",
      artDetail: formatArtCreationDetail(row),
      discountDetail: row.discountDescription,
      total: row.total,
    })),
    ...credentialWorkbook.activeRows.map((row, index) => ({
      source: "credential",
      sourceIndex: index,
      kind: "Credencial",
      description: row.description || "Credencial",
      detail: `${formatInteger(row.quantityValue)} unidades | ${formatMeasure(row.widthCm)} x ${formatMeasure(row.heightCm)} cm | ${row.materialLabel} | ${row.printMode}${row.lamination === "Com laminação" ? " | Com laminação" : ""}${row.lanyardType !== "none" ? ` | ${row.lanyardLabel}` : ""}`,
      extraDetail: row.itemsPerSheet > 0 ? `${formatInteger(row.itemsPerSheet)} por A4 | ${formatInteger(row.sheetsNeeded)} folha(s) A4` : `Área total: ${formatAreaM2(row.areaM2)} m²`,
      artDetail: formatArtCreationDetail(row),
      discountDetail: row.discountDescription,
      total: row.total,
    })),
    ...readyWorkbook.activeRows.map((row, index) => ({
      source: "ready",
      sourceIndex: index,
      kind: "",
      description: row.productLabel || `Produto pronto ${index + 1}`,
      detail: getReadyProductQuoteDescription(row),
      extraDetail: `${formatInteger(row.quantity)} unidade${row.quantity === 1 ? "" : "s"}`,
      artDetail: formatArtCreationDetail(row),
      discountDetail: row.discountDescription,
      total: row.total,
    })),
    ...freeQuoteWorkbook.activeRows.map((row, index) => ({
      source: "freeQuote",
      sourceIndex: index,
      kind: "",
      description: row.itemName || `Item ${index + 1}`,
      detail: row.description,
      extraDetail: `${formatInteger(row.quantity)} unidade${row.quantity === 1 ? "" : "s"}`,
      total: row.total,
    })),
    ...businessCardWorkbook.activeRows.map((row, index) => ({
      source: "businessCard",
      sourceIndex: index,
      kind: "Cartões de visitas",
      description: row.description || "Cartão de visita",
      detail: `${formatInteger(row.quantity)} cartões | ${row.productionType} | ${row.materialLabel} | ${row.printMode} | Pacote: ${row.packageLabel}`,
      extraDetail: row.extraFinishTotal > 0 ? `Acabamento adicional: ${formatCurrency(row.extraFinishTotal)}` : "",
      artDetail: formatArtCreationDetail(row),
      discountDetail: row.discountDescription,
      total: row.total,
    })),
    ...flyerWorkbook.activeRows.map((row, index) => ({
      source: "flyer",
      sourceIndex: index,
      kind: "Panfletos e folders",
      description: row.description || "Panfleto/folder",
      detail: `${formatInteger(row.quantity)} unidades | ${row.productionType} | ${row.paper} | ${row.size} | ${row.printMode}${row.foldType !== "Sem dobra" ? ` | ${row.foldType}` : ""}`,
      extraDetail: row.foldTotal > 0 ? `Dobra: ${formatCurrency(row.foldTotal)}` : "",
      artDetail: formatArtCreationDetail(row),
      discountDetail: row.discountDescription,
      total: row.total,
    })),
    ...blockSulfiteWorkbook.activeRows.map((row, index) => ({
      source: "blockSulfite",
      sourceIndex: index,
      kind: "Blocos sulfite",
      description: row.description || "Bloco sulfite",
      detail: getBlockQuoteDetail(row, "Papel sulfite 75g"),
      artDetail: formatArtCreationDetail(row),
      discountDetail: row.discountDescription,
      total: row.total,
    })),
    ...blockAutocopiativoWorkbook.activeRows.map((row, index) => ({
      source: "blockAutocopiativo",
      sourceIndex: index,
      kind: "Blocos autocopiativos",
      description: row.description || "Bloco autocopiativo",
      detail: getBlockQuoteDetail(row, "Papel autocopiativo"),
      artDetail: formatArtCreationDetail(row),
      discountDetail: row.discountDescription,
      total: row.total,
    })),
    ...linearMeterWorkbook.activeRows.map((row, index) => ({
      source: "linearMeter",
      sourceIndex: index,
      kind: "Metro linear",
      description: row.description || row.productLabel,
      detail: `${formatMeasure(row.groupLinearMeters || row.linearMeters)} m${row.groupId ? " no encaixe compartilhado" : ""} | ${row.productLabel}${row.variantLabel ? ` | ${row.variantLabel}` : ""}${row.materialWidthCm > 0 ? ` | Largura: ${row.fixedWidthLabel}` : ""}`,
      artDetail: formatArtCreationDetail(row),
      discountDetail: row.discountDescription,
      total: row.total,
    })),
    ...m2Workbook.activeRows.map((row, index) => ({
      source: "m2",
      sourceIndex: index,
      kind: "Cálculo de m²",
      description: getM2RowDescription(row),
      detail: `${formatInteger(row.quantity)} unidades | ${formatMeasure(row.widthMm)} x ${formatMeasure(row.heightMm)} ${row.measureUnit || "cm"} | ${formatAreaM2(row.areaM2)} m² | ${row.productLabel}${row.mediaLabel ? ` | Mídia: ${row.mediaLabel}` : ""}${row.finishSummary ? ` | ${row.finishSummary}` : ""}`,
      artDetail: formatArtCreationDetail(row),
      discountDetail: row.discountDescription,
      total: row.total,
    })),
    ...resinWorkbook.activeRows.map((row, index) => ({
      source: "resin",
      sourceIndex: index,
      kind: "Resinados",
      description: row.description,
      detail: `${formatInteger(row.quantity)} unidades | ${formatResinMeasureCm(row.widthMm)} x ${formatResinMeasureCm(row.heightMm)} cm | ${row.materialLabel} | ${formatInteger(row.sheetsNeeded)} folha(s) A3 | ${formatInteger(row.piecesPerSheet)} por folha`,
      extraDetail: `Com resina: ${formatResinMeasureCm(row.finalWidthMm)} x ${formatResinMeasureCm(row.finalHeightMm)} cm | ${row.orientation}`,
      artDetail: formatArtCreationDetail(row),
      discountDetail: row.discountDescription,
      total: row.total,
    })),
  ];
}

function createQuoteHtml(state, workbook, colorWorkbook, credentialWorkbook, readyWorkbook, freeQuoteWorkbook, businessCardWorkbook, flyerWorkbook, blockSulfiteWorkbook, blockAutocopiativoWorkbook, linearMeterWorkbook, m2Workbook, resinWorkbook) {
  const dateText = new Intl.DateTimeFormat("pt-BR").format(new Date());
  const quoteEntries = collectQuoteEntries(workbook, colorWorkbook, credentialWorkbook, readyWorkbook, freeQuoteWorkbook, businessCardWorkbook, flyerWorkbook, blockSulfiteWorkbook, blockAutocopiativoWorkbook, linearMeterWorkbook, m2Workbook, resinWorkbook);
  const combinedSubtotal = workbook.totals.totalGeneral + colorWorkbook.totals.totalGeneral + credentialWorkbook.totals.totalGeneral + readyWorkbook.totals.totalGeneral + freeQuoteWorkbook.totals.totalGeneral + businessCardWorkbook.totals.totalGeneral + flyerWorkbook.totals.totalGeneral + blockSulfiteWorkbook.totals.totalGeneral + blockAutocopiativoWorkbook.totals.totalGeneral + linearMeterWorkbook.totals.totalGeneral + m2Workbook.totals.totalGeneral + resinWorkbook.totals.totalGeneral;
  const quoteDiscount = calculateDiscount(combinedSubtotal, state.quoteDiscountType, state.quoteDiscountValue);
  const combinedTotal = quoteDiscount.total;
  const urgency = calculateQuoteUrgency(state, collectQuoteUrgencyItems([workbook, colorWorkbook, credentialWorkbook, readyWorkbook, freeQuoteWorkbook, businessCardWorkbook, flyerWorkbook, blockSulfiteWorkbook, blockAutocopiativoWorkbook, linearMeterWorkbook, m2Workbook, resinWorkbook]), quoteDiscount);
  const urgencyScope = state.quoteUrgency.scope === "selected"
    ? `Itens com urgência: ${urgency.selectedItems.map((item) => item.description).join(", ")}`
    : "Aplicada a todo o orçamento";
  const urgencyMarkup = [
    ["tomorrow", "Produzir para amanhã"],
    ["today", "Produzir para hoje"],
  ].filter(([key]) => urgency[key].active).map(([key, label]) => `
    <div class="quote-urgency-option">
      <div><strong>${label}</strong><p class="quote-muted">Taxa: ${formatDiscountValue(urgency[key].setting.type, urgency[key].setting.value)} (${formatCurrency(urgency[key].amount)})</p></div>
      <strong>${formatCurrency(urgency[key].total)}</strong>
    </div>
  `).join("");
  const combinedUnits = workbook.totals.totalQuantity + colorWorkbook.totals.totalQuantity + credentialWorkbook.totals.totalQuantity + readyWorkbook.totals.totalQuantity + freeQuoteWorkbook.totals.totalQuantity + businessCardWorkbook.totals.totalQuantity + flyerWorkbook.totals.totalQuantity + blockSulfiteWorkbook.totals.totalQuantity + blockAutocopiativoWorkbook.totals.totalQuantity + linearMeterWorkbook.totals.totalQuantity + m2Workbook.totals.totalQuantity + resinWorkbook.totals.totalQuantity;
  const lineItemsMarkup = quoteEntries.length
    ? quoteEntries
        .map(
          (entry, index) => `
            <div class="quote-line">
              <div class="quote-line-main">
                <strong>${escapeHtml(entry.description || `Item ${index + 1}`)}</strong>
                ${entry.kind || entry.detail ? `<small>${entry.kind ? `${escapeHtml(entry.kind)}${entry.detail ? " | " : ""}` : ""}${escapeHtml(entry.detail || "")}</small>` : ""}
                ${entry.extraDetail ? `<small class="quote-extra-detail">${escapeHtml(entry.extraDetail)}</small>` : ""}
                ${entry.artDetail ? `<small class="quote-extra-detail">${escapeHtml(entry.artDetail)}</small>` : ""}
                ${entry.discountDetail ? `<small class="quote-discount-detail">${escapeHtml(entry.discountDetail)}</small>` : ""}
                <div class="quote-line-actions">
                  <button
                    type="button"
                    class="button button-danger quote-delete-button"
                    data-quote-delete="1"
                    data-quote-source="${escapeHtml(entry.source)}"
                    data-quote-index="${escapeHtml(String(entry.sourceIndex))}"
                  >
                    Excluir
                  </button>
                </div>
              </div>
              <div class="quote-line-total">${formatCurrency(entry.total)}</div>
            </div>
          `
        )
        .join("")
    : `<div class="empty-state"><strong>Seu orçamento ainda está vazio</strong><span>Adicione itens nas abas de cálculo para montar uma prévia pronta para copiar, imprimir ou salvar em PDF.</span></div>`;

  const notesMarkup = state.quoteNotes?.trim()
    ? `<div class="quote-box"><h3>Observações</h3><p class="quote-muted">${escapeHtml(state.quoteNotes).replaceAll("\n", "<br>")}</p></div>`
    : "";

  const logoMarkup = state.company.logoDataUrl
    ? `<div class="logo-box"><img src="${state.company.logoDataUrl}" alt="Logo da empresa"></div>`
    : document.getElementById("logo-placeholder-template").innerHTML;

  return `
    <div class="quote-sheet">
      <div class="quote-header">
        ${logoMarkup}
        <div class="quote-company-block">
          <p class="eyebrow">Orçamento</p>
          <h2 class="quote-company-name">${escapeHtml(state.company.name || "Sua empresa")}</h2>
          <p class="quote-muted">Data: ${escapeHtml(dateText)}</p>
          <p class="quote-muted">CNPJ: ${escapeHtml(state.company.cnpj || "-")}</p>
          <p class="quote-muted">${escapeHtml(state.company.address || "-")}</p>
          <p class="quote-muted">${escapeHtml(state.company.contact || "")}</p>
        </div>
      </div>

      <div class="quote-meta-grid">
        <div class="quote-box">
          <h3>Cliente</h3>
          <p class="quote-muted">Nome / Razão social: ${escapeHtml(state.client.name || "-")}</p>
          <p class="quote-muted">Contato: ${escapeHtml(state.client.contact || "-")}</p>
          <p class="quote-muted">CNPJ: ${escapeHtml(state.client.cnpj || "-")}</p>
        </div>
        <div class="quote-box">
          <h3>Pagamento</h3>
          <p class="quote-muted">${escapeHtml(state.paymentTerms || "-")}</p>
        </div>
        <div class="quote-box">
          <h3>Prazo de produção</h3>
          <p class="quote-muted">${escapeHtml(state.productionDeadline || "-")}</p>
        </div>
      </div>

      <div class="quote-box">
        <h3>Itens do orçamento</h3>
        <div class="quote-lines">${lineItemsMarkup}</div>
      </div>

      ${notesMarkup}

      ${state.quoteTotalVisibility !== "hide" ? `
      <div class="quote-total-bar">
        <div>
          <strong>Valor padrão</strong>
          <p class="quote-muted">Prazo: ${escapeHtml(state.productionDeadline || "A combinar")}</p>
          <p class="quote-muted">Total de unidades: ${formatInteger(combinedUnits)}</p>
          ${quoteDiscount.hasDiscount ? `<p class="quote-muted">Subtotal: ${formatCurrency(combinedSubtotal)}</p><p class="quote-discount-detail">Desconto geral: ${formatDiscountValue(quoteDiscount.type, quoteDiscount.value)} (-${formatCurrency(quoteDiscount.amount)})</p>` : ""}
        </div>
        <strong>${formatCurrency(combinedTotal)}</strong>
      </div>
      ${urgencyMarkup ? `<div class="quote-box quote-urgency-results"><h3>Opções de urgência</h3><p class="quote-muted">${escapeHtml(urgencyScope)}</p>${urgencyMarkup}</div>` : ""}` : ""}
    </div>
  `;
}

function createQuoteText(state, workbook, colorWorkbook, credentialWorkbook, readyWorkbook, freeQuoteWorkbook, businessCardWorkbook, flyerWorkbook, blockSulfiteWorkbook, blockAutocopiativoWorkbook, linearMeterWorkbook, m2Workbook, resinWorkbook) {
  const dateText = new Intl.DateTimeFormat("pt-BR").format(new Date());
  const lines = [
    `ORÇAMENTO | ${state.company.name || "Sua empresa"}`,
    `Data: ${dateText}`,
    `CNPJ: ${state.company.cnpj || "-"}`,
    `Endereço: ${state.company.address || "-"}`,
    "",
    `Cliente: ${state.client.name || "-"}`,
    `Contato: ${state.client.contact || "-"}`,
    `CNPJ cliente: ${state.client.cnpj || "-"}`,
    `Pagamento: ${state.paymentTerms || "-"}`,
    `Prazo de produção: ${state.productionDeadline || "-"}`,
    "",
    "Itens:",
  ];

  const quoteEntries = [
    ...workbook.activeRows.map((row, index) => {
      const coverDetail = buildApostilaCoverDetail(row);
      return {
        text: `- ${row.description || `${row.productType === "Cardápio plastificado" ? "Cardápio" : "Apostila"} ${index + 1}`} | ${row.quantity} ${getApostilaQuantityLabel(row)} | ${getApostilaSizeDetail(row)} | ${row.pages} páginas${row.colorPages > 0 ? ` (${row.blackWhitePages} PB + ${row.colorPages} coloridas)` : ""} | ${buildApostilaPrintDetail(row)} | ${row.finishing}${getMenuQuoteDetail(row) ? ` | ${getMenuQuoteDetail(row)}` : ""}${row.bindingGroup ? ` | Grupo ${row.bindingGroup}` : ""}${coverDetail ? ` | ${coverDetail}` : ""}${formatArtCreationDetail(row) ? ` | ${formatArtCreationDetail(row)}` : ""}${row.discountDescription ? ` | ${row.discountDescription}` : ""} | ${formatCurrency(row.total)}`,
      };
    }),
    ...colorWorkbook.activeRows.map((row, index) => ({
      text: `- ${row.description || `Impresso ${index + 1}`} | ${getColorPrintQuoteDetail(row)}${row.colorExtrasSummary ? ` | ${row.colorExtrasSummary}` : ""}${formatArtCreationDetail(row) ? ` | ${formatArtCreationDetail(row)}` : ""}${row.discountDescription ? ` | ${row.discountDescription}` : ""} | ${formatCurrency(row.total)}`,
    })),
    ...credentialWorkbook.activeRows.map((row, index) => ({
      text: `- ${row.description || `Credencial ${index + 1}`} | ${row.quantityValue} unidades | ${formatMeasure(row.widthCm)} x ${formatMeasure(row.heightCm)} cm | ${row.materialLabel} | ${row.printMode}${row.lamination === "Com laminação" ? " | Com laminação" : ""}${row.lanyardType !== "none" ? ` | ${row.lanyardLabel}` : ""}${formatArtCreationDetail(row) ? ` | ${formatArtCreationDetail(row)}` : ""}${row.discountDescription ? ` | ${row.discountDescription}` : ""} | ${formatCurrency(row.total)}`,
    })),
    ...readyWorkbook.activeRows.map((row, index) => ({
      text: `- ${row.productLabel || `Produto pronto ${index + 1}`}${getReadyProductQuoteDescription(row) ? ` | ${getReadyProductQuoteDescription(row)}` : ""} | ${row.quantity} unidade${row.quantity === 1 ? "" : "s"}${formatArtCreationDetail(row) ? ` | ${formatArtCreationDetail(row)}` : ""}${row.discountDescription ? ` | ${row.discountDescription}` : ""} | ${formatCurrency(row.total)}`,
    })),
    ...freeQuoteWorkbook.activeRows.map((row, index) => ({
      text: `- ${row.itemName || `Item ${index + 1}`}${row.description ? ` | ${row.description}` : ""} | ${row.quantity} unidade${row.quantity === 1 ? "" : "s"} | ${formatCurrency(row.total)}`,
    })),
    ...businessCardWorkbook.activeRows.map((row, index) => ({
      text: `- ${row.description || `Cartão de visita ${index + 1}`} | ${row.quantity} cartões | ${row.productionType} | ${row.materialLabel} | ${row.printMode} | Pacote: ${row.packageLabel}${row.extraFinishTotal > 0 ? ` | Acabamento adicional: ${formatCurrency(row.extraFinishTotal)}` : ""}${formatArtCreationDetail(row) ? ` | ${formatArtCreationDetail(row)}` : ""}${row.discountDescription ? ` | ${row.discountDescription}` : ""} | ${formatCurrency(row.total)}`,
    })),
    ...flyerWorkbook.activeRows.map((row, index) => ({
      text: `- ${row.description || `Panfleto/folder ${index + 1}`} | ${row.quantity} unidades | ${row.productionType} | ${row.paper} | ${row.size} | ${row.printMode}${row.foldType !== "Sem dobra" ? ` | ${row.foldType}` : ""}${row.foldTotal > 0 ? ` | Dobra: ${formatCurrency(row.foldTotal)}` : ""}${formatArtCreationDetail(row) ? ` | ${formatArtCreationDetail(row)}` : ""}${row.discountDescription ? ` | ${row.discountDescription}` : ""} | ${formatCurrency(row.total)}`,
    })),
    ...blockSulfiteWorkbook.activeRows.map((row, index) => ({
      text: `- ${row.description || `Bloco sulfite ${index + 1}`} | ${getBlockQuoteDetail(row, "Papel sulfite 75g")}${formatArtCreationDetail(row) ? ` | ${formatArtCreationDetail(row)}` : ""}${row.discountDescription ? ` | ${row.discountDescription}` : ""} | ${formatCurrency(row.total)}`,
    })),
    ...blockAutocopiativoWorkbook.activeRows.map((row, index) => ({
      text: `- ${row.description || `Bloco autocopiativo ${index + 1}`} | ${getBlockQuoteDetail(row, "Papel autocopiativo")}${formatArtCreationDetail(row) ? ` | ${formatArtCreationDetail(row)}` : ""}${row.discountDescription ? ` | ${row.discountDescription}` : ""} | ${formatCurrency(row.total)}`,
    })),
    ...linearMeterWorkbook.activeRows.map((row, index) => ({
      text: `- ${row.description || row.productLabel || `Metro linear ${index + 1}`} | ${formatMeasure(row.groupLinearMeters || row.linearMeters)} m${row.groupId ? " no encaixe compartilhado" : ""} | ${row.productLabel}${row.variantLabel ? ` | ${row.variantLabel}` : ""}${row.materialWidthCm > 0 ? ` | Largura: ${row.fixedWidthLabel}` : ""}${formatArtCreationDetail(row) ? ` | ${formatArtCreationDetail(row)}` : ""}${row.discountDescription ? ` | ${row.discountDescription}` : ""} | ${formatCurrency(row.total)}`,
    })),
    ...m2Workbook.activeRows.map((row, index) => ({
      text: `- ${getM2RowDescription(row) || `M² ${index + 1}`} | ${row.quantity} unidades | ${formatMeasure(row.widthMm)} x ${formatMeasure(row.heightMm)} ${row.measureUnit || "cm"} | ${formatAreaM2(row.areaM2)} m² | ${row.mediaLabel ? `Mídia: ${row.mediaLabel} | ` : ""}${row.finishSummary ? `${row.finishSummary} | ` : ""}${formatArtCreationDetail(row) ? `${formatArtCreationDetail(row)} | ` : ""}${row.discountDescription ? `${row.discountDescription} | ` : ""}${formatCurrency(row.total)}`,
    })),
    ...resinWorkbook.activeRows.map((row, index) => ({
      text: `- ${row.description || `Resinado ${index + 1}`} | ${row.quantity} unidades | ${formatResinMeasureCm(row.widthMm)} x ${formatResinMeasureCm(row.heightMm)} cm | ${row.materialLabel} | ${row.sheetsNeeded} folha(s) A3 | ${row.piecesPerSheet} por folha${formatArtCreationDetail(row) ? ` | ${formatArtCreationDetail(row)}` : ""}${row.discountDescription ? ` | ${row.discountDescription}` : ""} | ${formatCurrency(row.total)}`,
    })),
  ];

  if (quoteEntries.length === 0) {
    lines.push("- Nenhum item preenchido.");
  } else {
    quoteEntries.forEach((entry) => lines.push(entry.text));
  }

  const combinedSubtotal = workbook.totals.totalGeneral + colorWorkbook.totals.totalGeneral + credentialWorkbook.totals.totalGeneral + readyWorkbook.totals.totalGeneral + freeQuoteWorkbook.totals.totalGeneral + businessCardWorkbook.totals.totalGeneral + flyerWorkbook.totals.totalGeneral + blockSulfiteWorkbook.totals.totalGeneral + blockAutocopiativoWorkbook.totals.totalGeneral + linearMeterWorkbook.totals.totalGeneral + m2Workbook.totals.totalGeneral + resinWorkbook.totals.totalGeneral;
  const quoteDiscount = calculateDiscount(combinedSubtotal, state.quoteDiscountType, state.quoteDiscountValue);
  const urgency = calculateQuoteUrgency(state, collectQuoteUrgencyItems([workbook, colorWorkbook, credentialWorkbook, readyWorkbook, freeQuoteWorkbook, businessCardWorkbook, flyerWorkbook, blockSulfiteWorkbook, blockAutocopiativoWorkbook, linearMeterWorkbook, m2Workbook, resinWorkbook]), quoteDiscount);
  if (state.quoteTotalVisibility !== "hide") {
    if (quoteDiscount.hasDiscount) {
      lines.push("", `Subtotal: ${formatCurrency(combinedSubtotal)}`);
      lines.push(`Desconto geral: ${formatDiscountValue(quoteDiscount.type, quoteDiscount.value)} (-${formatCurrency(quoteDiscount.amount)})`);
      lines.push(`Valor padrão (${state.productionDeadline || "prazo a combinar"}): ${formatCurrency(quoteDiscount.total)}`);
    } else {
      lines.push("", `Valor padrão (${state.productionDeadline || "prazo a combinar"}): ${formatCurrency(quoteDiscount.total)}`);
    }
    if (urgency.tomorrow.active || urgency.today.active) {
      const scopeText = state.quoteUrgency.scope === "selected"
        ? `Itens com urgência: ${urgency.selectedItems.map((item) => item.description).join(", ")}`
        : "Aplicada a todo o orçamento";
      lines.push("", "Opções de urgência:", scopeText);
      for (const [key, label] of [["tomorrow", "Produzir para amanhã"], ["today", "Produzir para hoje"]]) {
        if (urgency[key].active) {
          lines.push(`${label}: taxa ${formatDiscountValue(urgency[key].setting.type, urgency[key].setting.value)} (${formatCurrency(urgency[key].amount)}) | total ${formatCurrency(urgency[key].total)}`);
        }
      }
    }
  }

  if (state.quoteNotes?.trim()) {
    lines.push("", "Observações:", state.quoteNotes.trim());
  }

  return lines.join("\n");
}

function labelBudgetCardFields(root = document) {
  root.querySelectorAll(".budget-card-shell .budget-table").forEach((table) => {
    const labels = Array.from(table.querySelectorAll("thead th"), (heading) => heading.textContent.trim());
    table.querySelectorAll("tbody tr").forEach((row, rowIndex) => {
      Array.from(row.children).forEach((cell, columnIndex) => {
        const label = labels[columnIndex];
        if (!label) return;
        cell.dataset.cardLabel = label;
        if (label === "Item") cell.classList.add("budget-card-item");
        if (label === "Descrição") cell.classList.add("budget-card-description");
        if (label === "Total item") cell.classList.add("budget-card-total");
        cell.querySelectorAll("input, select, textarea").forEach((control) => {
          if (!control.hasAttribute("aria-label") && !control.closest("label")) {
            control.setAttribute("aria-label", `${label} do item ${rowIndex + 1}`);
          }
        });
      });
    });
  });
}

async function initApp() {
  let corelBook = null;
  let corelEditorLocked = false;
  let corelBlocked = false;
  const corelCanUseWorkspace = Boolean(window.navigator.locks);
  function corelBlockEditor(detail) {
    if (corelBlocked) return;
    corelBlocked = true;
    const sheet = document.createElement("dialog");
    const blurb = document.createElement("p");
    blurb.textContent = detail;
    const reload = document.createElement("button");
    reload.className = "button button-primary";
    reload.textContent = "Recarregar";
    reload.onclick = () => location.reload();
    sheet.addEventListener("cancel", (event) => event.preventDefault());
    sheet.setAttribute("aria-label", "GrafiCalc já aberto");
    sheet.append(blurb, reload);
    document.body.append(sheet);
    sheet.showModal();
  }
  async function corelAcquireEditor() {
    if (corelEditorLocked) return true;
    const result = await new Promise((resolve, reject) => {
      const held = navigator.locks.request("graficalc-editor-v2", { ifAvailable: true }, (lock) => {
        corelEditorLocked = Boolean(lock);
        resolve(corelEditorLocked);
        return lock ? new Promise(() => {}) : undefined;
      });
      held.catch(reject);
    });
    if (!result) corelBlockEditor("O GrafiCalc já está aberto neste perfil. Continue na outra aba, ou feche a outra aba e recarregue esta.");
    return result;
  }
  if (corelCanUseWorkspace && localStorage.getItem(COREL_BOOK_KEY)) {
    if (!await corelAcquireEditor()) return;
    try { corelBook = corelReadBook(localStorage.getItem(COREL_BOOK_KEY)); } catch (error) {
      corelBlockEditor(error.message);
      return;
    }
  }
  window.addEventListener("storage", (event) => {
    if (!corelBook && !corelEditorLocked && event.key === COREL_BOOK_KEY && event.newValue) {
      corelBlockEditor("Os rascunhos automáticos foram ativados em outra aba. Continue naquela aba.");
    }
  });
  const state = loadFromStorage(STORAGE_KEYS.state, mergeState);
  if (corelBook) {
    const activeCorelDraft = corelBook.drafts.find((draft) => draft.id === corelBook.active);
    applyQuoteHistorySnapshot(state, activeCorelDraft.snapshot);
    state.editingQuoteId = activeCorelDraft.quoteId || "";
  }
  let corelRevisionSeen = state.corelDraftRevision || "";
  let draftReloadDialog;
  const config = loadFromStorage(STORAGE_KEYS.config, mergeConfig);
  let configViewMode = loadConfigViewMode();
  let activeConfigSection = loadConfigSection();
  let lastConfigSourceTab = normalizeConfigSection(activeConfigSection);
  let isConfigUnlocked = loadSessionFlag(SESSION_KEYS.configUnlocked);
  let sharedSyncTimer = null;
  let sharedSyncInFlight = false;
  let sharedSyncQueued = false;
  let sharedBootstrapComplete = false;
  let sharedUpdatedAt = "";
  let lastSharedSnapshot = "";
  let sharedRefreshHandle = null;
  const selectedRowIds = new Set();
  const rowsTableBody = document.getElementById("rows-table-body");
  const colorRowsTableBody = document.getElementById("color-rows-table-body");
  const credentialRowsTableBody = document.getElementById("credential-rows-table-body");
  const readyRowsTableBody = document.getElementById("ready-rows-table-body");
  const readyCustomCatalog = document.getElementById("ready-custom-catalog");
  const freeQuoteRowsTableBody = document.getElementById("free-quote-rows-table-body");
  const businessCardRowsTableBody = document.getElementById("business-card-rows-table-body");
  const flyerRowsTableBody = document.getElementById("flyer-rows-table-body");
  const blockSulfiteRowsTableBody = document.getElementById("block-sulfite-rows-table-body");
  const blockAutocopiativoRowsTableBody = document.getElementById("block-autocopiativo-rows-table-body");
  const resinRowsTableBody = document.getElementById("resin-rows-table-body");
  const linearMeterRowsTableBody = document.getElementById("linear-meter-rows-table-body");
  const linearMeterLayouts = document.getElementById("linear-meter-layouts");
  const warningList = document.getElementById("warning-list");
  const colorWarningList = document.getElementById("color-warning-list");
  const credentialWarningList = document.getElementById("credential-warning-list");
  const readyWarningList = document.getElementById("ready-warning-list");
  const freeQuoteWarningList = document.getElementById("free-quote-warning-list");
  const businessCardWarningList = document.getElementById("business-card-warning-list");
  const flyerWarningList = document.getElementById("flyer-warning-list");
  const blockSulfiteWarningList = document.getElementById("block-sulfite-warning-list");
  const blockAutocopiativoWarningList = document.getElementById("block-autocopiativo-warning-list");
  const m2WarningList = document.getElementById("m2-warning-list");
  const resinWarningList = document.getElementById("resin-warning-list");
  const linearMeterWarningList = document.getElementById("linear-meter-warning-list");
  const configSections = document.getElementById("config-sections");
  const clientsList = document.getElementById("clients-list");
  const teamList = document.getElementById("team-list");
  const teamFeedback = document.getElementById("team-feedback");
  const teamSalesLogin = document.getElementById("team-sales-login");
  const teamSalesArea = document.getElementById("team-sales-area");
  const teamSalesDashboard = document.getElementById("team-sales-dashboard");
  const teamSalesFeedback = document.getElementById("team-sales-feedback");
  const teamCounterSaleSection = document.getElementById("team-counter-sale-section");
  const historyList = document.getElementById("history-list");
  const serviceOrdersList = document.getElementById("os-list");
  const serviceOrdersFeedback = document.getElementById("os-feedback");
  const serviceOrderPrintRoot = document.getElementById("os-print-root");
  const printSelectedServiceOrdersButton = document.getElementById("os-print-selected");
  const quoteClientHistory = document.getElementById("quote-client-history");
  const quoteSaveFeedback = document.getElementById("quote-save-feedback");
  const m2RowsTableBody = document.getElementById("m2-rows-table-body");
  const quotePreview = document.getElementById("quote-preview");
  const feedback = document.getElementById("import-feedback");
  const colorFeedback = document.getElementById("color-feedback");
  const credentialFeedback = document.getElementById("credential-feedback");
  const readyFeedback = document.getElementById("ready-feedback");
  const freeQuoteFeedback = document.getElementById("free-quote-feedback");
  const businessCardFeedback = document.getElementById("business-card-feedback");
  const flyerFeedback = document.getElementById("flyer-feedback");
  const blockSulfiteFeedback = document.getElementById("block-sulfite-feedback");
  const blockAutocopiativoFeedback = document.getElementById("block-autocopiativo-feedback");
  const resinFeedback = document.getElementById("resin-feedback");
  const linearMeterFeedback = document.getElementById("linear-meter-feedback");
  const configStatus = document.getElementById("config-status");
  const syncStatus = document.getElementById("sync-status");
  const spiralDiscountInput = document.getElementById("spiral-discount-input");
  const lockConfigButton = document.getElementById("lock-config-button");
  const confirmModal = document.getElementById("confirm-modal");
  const confirmModalKicker = document.getElementById("confirm-modal-kicker");
  const confirmModalTitle = document.getElementById("confirm-modal-title");
  const confirmModalMessage = document.getElementById("confirm-modal-message");
  const confirmModalConfirm = document.getElementById("confirm-modal-confirm");
  const confirmModalCancel = document.getElementById("confirm-modal-cancel");
  const confirmModalAlternative = document.getElementById("confirm-modal-alternative");
  const clientRecordName = document.getElementById("client-record-name");
  const clientRecordContact = document.getElementById("client-record-contact");
  const clientRecordCnpj = document.getElementById("client-record-cnpj");
  const clientRecordNotes = document.getElementById("client-record-notes");
  const clientsFeedback = document.getElementById("clients-feedback");

  const tabButtons = [...document.querySelectorAll(".tab-button")];
  const tabPanels = [...document.querySelectorAll(".tab-panel")];
  let activeClientEditorId = "";
  let clientSearchQuery = "";
  let historySearchQuery = "";
  let historyStatusFilter = "all";
  let serviceOrderSearchQuery = "";
  let serviceOrderClientQuery = "";
  let serviceOrderEmployeeQuery = "";
  let serviceOrderStatusFilter = "all";
  const serviceOrderCreationDrafts = new Map();
  let teamMembers = [];
  let salesAccess = null;
  let salesReport = null;
  let salesRequestId = 0;
  const pendingServiceOrderQuoteIds = new Set();
  const serviceOrderEmployeeDrafts = new Map();
  const pendingEmployeeChanges = new Set();
  const selectedServiceOrderIds = new Set();
  const editableSelector = "input:not([type='hidden']), select, textarea, button";
  let pointerIsDown = false;
  let pointerFocusBookmark = null;
  let tabIsMovingFocus = false;
  let renderingAll = false;
  let sharedRenderPending = false;

  function captureFocusBookmark(element, keepDraft = false) {
    if (!(element instanceof HTMLElement) || !element.matches(editableSelector)) return null;
    const row = element.closest("tr, [data-free-quote-row-index]");
    const rowSelector = row?.matches("tr") ? "tr" : "[data-free-quote-row-index]";
    const root = row?.closest("[id]") || element.closest("[id]");
    if (!root) return null;
    const scope = row && root !== element ? row : root;
    const controls = [...scope.querySelectorAll(editableSelector)];
    const index = controls.indexOf(element);
    if (!element.id && index < 0) return null;
    const isTextField = element instanceof HTMLTextAreaElement
      || element instanceof HTMLInputElement && !["checkbox", "radio", "file"].includes(element.type);
    return {
      element,
      id: element.id || "",
      rootId: root.id,
      rowSelector,
      rowIndex: row ? [...root.querySelectorAll(rowSelector)].indexOf(row) : -1,
      index,
      name: element.name || "",
      draft: keepDraft && isTextField ? element.value : null,
      selectionStart: isTextField ? element.selectionStart : null,
      selectionEnd: isTextField ? element.selectionEnd : null,
    };
  }

  function restoreFocusBookmark(bookmark) {
    if (!bookmark || bookmark.element.isConnected) return;
    let replacement = bookmark.id ? document.getElementById(bookmark.id) : null;
    if (!replacement) {
      const root = document.getElementById(bookmark.rootId);
      const scope = bookmark.rowIndex >= 0 ? root?.querySelectorAll(bookmark.rowSelector)[bookmark.rowIndex] : root;
      const controls = scope ? [...scope.querySelectorAll(editableSelector)] : [];
      replacement = bookmark.name ? controls.find((field) => field.name === bookmark.name) : null;
      replacement ||= controls[bookmark.index];
    }
    if (!(replacement instanceof HTMLElement) || replacement.matches(":disabled") || replacement.offsetParent === null) return;
    if (bookmark.draft !== null && "value" in replacement) replacement.value = bookmark.draft;
    replacement.focus({ preventScroll: true });
    if (bookmark.selectionStart !== null && bookmark.selectionEnd !== null && replacement.setSelectionRange) {
      replacement.setSelectionRange(bookmark.selectionStart, bookmark.selectionEnd);
    }
  }

  function focusBookmarkForRender() {
    if (tabIsMovingFocus) return null;
    return pointerIsDown ? pointerFocusBookmark : captureFocusBookmark(document.activeElement, true);
  }

  function restoreFocusAfterRender(bookmark) {
    if (!bookmark) return;
    if (pointerIsDown) requestAnimationFrame(() => restoreFocusBookmark(bookmark));
    else restoreFocusBookmark(bookmark);
  }

  function isUserEditing() {
    return document.activeElement instanceof HTMLElement
      && document.activeElement.matches("input:not([type='hidden']), select, textarea");
  }

  document.addEventListener("pointerdown", (event) => {
    pointerIsDown = true;
    const target = event.target instanceof Element
      ? event.target.closest(editableSelector) || event.target.closest("label")?.querySelector(editableSelector)
      : null;
    pointerFocusBookmark = captureFocusBookmark(target);
  }, true);
  const finishPointerFocus = () => requestAnimationFrame(() => {
    pointerIsDown = false;
    pointerFocusBookmark = null;
    if (sharedRenderPending && !isUserEditing()) {
      sharedRenderPending = false;
      renderAll();
    }
  });
  document.addEventListener("pointerup", finishPointerFocus, true);
  document.addEventListener("pointercancel", finishPointerFocus, true);

  function setStatusMessage(element, message, tone = "neutral") {
    if (!element) {
      return;
    }
    element.textContent = message;
    if (tone === "neutral") {
      delete element.dataset.tone;
      return;
    }
    element.dataset.tone = tone;
  }

  function setConfigStatus(message, tone = "neutral") {
    setStatusMessage(configStatus, message, tone);
  }

  function setMainFeedback(message, tone = "neutral") {
    setStatusMessage(feedback, message, tone);
  }

  function setColorFeedback(message, tone = "neutral") {
    setStatusMessage(colorFeedback, message, tone);
  }

  function setCredentialFeedback(message, tone = "neutral") {
    setStatusMessage(credentialFeedback, message, tone);
  }

  function setReadyFeedback(message, tone = "neutral") {
    setStatusMessage(readyFeedback, message, tone);
  }

  function setBusinessCardFeedback(message, tone = "neutral") {
    setStatusMessage(businessCardFeedback, message, tone);
  }

  function setFlyerFeedback(message, tone = "neutral") {
    setStatusMessage(flyerFeedback, message, tone);
  }

  function setBlockFeedback(tab, message, tone = "neutral") {
    setStatusMessage(tab === "autocopiativo" ? blockAutocopiativoFeedback : blockSulfiteFeedback, message, tone);
  }

  function setResinFeedback(message, tone = "neutral") {
    setStatusMessage(resinFeedback, message, tone);
  }

  function setLinearMeterFeedback(message, tone = "neutral") {
    setStatusMessage(linearMeterFeedback, message, tone);
  }

  function setClientsFeedback(message, tone = "neutral") {
    setStatusMessage(clientsFeedback, message, tone);
  }

  function setSyncStatus(message, tone = "neutral") {
    setStatusMessage(syncStatus, message, tone);
  }

  function readClientRecordForm() {
    return {
      name: clientRecordName?.value.trim() || "",
      contact: formatClientContact(clientRecordContact?.value.trim()),
      cnpj: clientRecordCnpj?.value.trim() || "",
      notes: clientRecordNotes?.value.trim() || "",
    };
  }

  function fillClientRecordForm(client = {}) {
    if (clientRecordName) {
      clientRecordName.value = client.name || "";
    }
    if (clientRecordContact) {
      clientRecordContact.value = formatClientContact(client.contact);
    }
    if (clientRecordCnpj) {
      clientRecordCnpj.value = client.cnpj || "";
    }
    if (clientRecordNotes) {
      clientRecordNotes.value = client.notes || "";
    }
  }

  function resetClientRecordForm() {
    activeClientEditorId = "";
    fillClientRecordForm();
  }

  function buildQuoteDocumentTitle() {
    const clientName = (state.client.name || "").trim();
    const safeClientName = clientName.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
    return safeClientName ? `Orçamento - ${safeClientName}` : "Orçamento";
  }

  function printServiceOrders(orders) {
    if (!orders.length) {
      setStatusMessage(serviceOrdersFeedback, "Selecione ao menos uma O.S. para imprimir.", "warning");
      return;
    }
    serviceOrderPrintRoot.innerHTML = createServiceOrderPrintMarkup(orders, state.company, config.serviceOrderTemplate);
    const previousTitle = document.title;
    let restored = false;
    let fallbackTimer;
    const restore = () => {
      if (restored) return;
      restored = true;
      clearTimeout(fallbackTimer);
      document.title = previousTitle;
      document.body.classList.remove("printing-os");
      serviceOrderPrintRoot.innerHTML = "";
      window.removeEventListener("afterprint", restore);
    };
    document.title = orders.length === 1 ? `O.S. ${orders[0].number}` : `${orders.length} Ordens de Serviço`;
    document.body.classList.add("printing-os");
    window.addEventListener("afterprint", restore);
    fallbackTimer = setTimeout(restore, 120000);
    window.print();
  }

  function corelDraftRevision(raw) {
    if (!raw) return "";
    try {
      return JSON.parse(raw)?.corelDraftRevision || "";
    } catch {
      return "";
    }
  }

  function showNewDraftInAnotherTab() {
    if (draftReloadDialog?.open) return;
    const dialog = document.createElement("dialog");
    dialog.setAttribute("aria-label", "Rascunho atualizado");
    const detail = document.createElement("p");
    detail.textContent = "Uma peça do CorelDRAW foi adicionada ao rascunho em outra aba. Recarregue esta aba antes de editar.";
    const reload = document.createElement("button");
    reload.type = "button";
    reload.className = "button button-primary";
    reload.textContent = "Recarregar rascunho";
    reload.addEventListener("click", () => window.location.reload());
    dialog.addEventListener("cancel", (event) => event.preventDefault());
    dialog.append(detail, reload);
    document.body.append(dialog);
    draftReloadDialog = dialog;
    dialog.showModal();
  }

  function persistLocalOnly() {
    if (corelBlocked) return false;
    const savedCorelRevision = corelDraftRevision(localStorage.getItem(STORAGE_KEYS.state));
    if (savedCorelRevision && savedCorelRevision !== corelRevisionSeen) {
      showNewDraftInAnotherTab();
      return false;
    }
    state.corelDraftRevision = corelRevisionSeen;
    if (corelBook) {
      try {
        const saved = corelBook.drafts.find((draft) => draft.id === corelBook.active);
        const next = deepClone(corelBook);
        const edited = corelSaveDraftInBook(next, state);
        if (edited.quoteId !== saved.quoteId || JSON.stringify(edited.snapshot) !== JSON.stringify(saved.snapshot)) {
          corelWriteBook(next);
          // Changing a name should not steal keyboard focus from the quote.
          if (edited.snapshot.client?.name !== saved.snapshot.client?.name) corelRenderRail();
        }
      } catch {
        corelSay("Falha no salvamento local. Não feche a aba. Libere espaço e tente novamente.");
        return false;
      }
    }
    saveToStorage(STORAGE_KEYS.state, state);
    saveToStorage(STORAGE_KEYS.config, config);
    return true;
  }

  function createSharedStateSnapshot() {
    return {
      clients: deepClone(state.clients),
      quoteHistory: deepClone(state.quoteHistory),
      serviceOrders: deepClone(state.serviceOrders),
    };
  }

  function createSharedPayload() {
    return {
      state: createSharedStateSnapshot(),
      config: deepClone(config),
    };
  }

  function applySharedStateSnapshot(sharedState) {
    if (!sharedState || typeof sharedState !== "object") {
      return;
    }

    if (Array.isArray(sharedState.clients)) {
      state.clients = mergeState({ clients: sharedState.clients }).clients;
    }

    if (Array.isArray(sharedState.quoteHistory)) {
      state.quoteHistory = mergeState({ quoteHistory: sharedState.quoteHistory }).quoteHistory;
    }
    if (Array.isArray(sharedState.serviceOrders)) {
      state.serviceOrders = mergeState({ serviceOrders: sharedState.serviceOrders }).serviceOrders;
    }
  }

  function applySharedPayload(payload, successMessage) {
    if (!payload || typeof payload !== "object") {
      return;
    }

    applySharedStateSnapshot(payload.state);
    Object.assign(config, mergeConfig(payload.config));
    persistLocalOnly();
    if (isUserEditing()) sharedRenderPending = true;
    else renderAll();
    if (successMessage) {
      setSyncStatus(successMessage, "success");
    }
  }

  async function flushSharedSave(force = false) {
    if (!sharedBootstrapComplete && !force) {
      return;
    }

    if (sharedSyncInFlight) {
      sharedSyncQueued = true;
      return;
    }

    const payload = createSharedPayload();
    const serialized = JSON.stringify(payload);
    if (!force && serialized === lastSharedSnapshot) {
      return;
    }

    sharedSyncInFlight = true;
    setSyncStatus("Salvando alterações na base compartilhada...", "warning");

    try {
      const result = await requestSharedState("PUT", payload);
      const savedPayload = result.payload || payload;
      lastSharedSnapshot = JSON.stringify(savedPayload);
      if (!sharedSyncQueued && JSON.stringify(savedPayload.state?.serviceOrders) !== JSON.stringify(payload.state.serviceOrders)) {
        applySharedStateSnapshot({ serviceOrders: savedPayload.state.serviceOrders });
        persistLocalOnly();
        if (isUserEditing()) sharedRenderPending = true;
        else renderServiceOrdersTab();
      }
      sharedUpdatedAt = result.updatedAt || new Date().toISOString();
      setSyncStatus("Tudo salvo e compartilhado entre os computadores.", "success");
    } catch {
      setSyncStatus("Não foi possível atualizar a base compartilhada agora. O app continua funcionando nesta máquina.", "error");
    } finally {
      sharedSyncInFlight = false;
      if (sharedSyncQueued) {
        sharedSyncQueued = false;
        void flushSharedSave(force);
      }
    }
  }

  function queueSharedSave(force = false) {
    if (sharedSyncTimer) {
      clearTimeout(sharedSyncTimer);
    }

    if (force) {
      void flushSharedSave(true);
      return;
    }

    if (!sharedBootstrapComplete) {
      return;
    }

    sharedSyncTimer = setTimeout(() => {
      sharedSyncTimer = null;
      void flushSharedSave(false);
    }, 500);
  }

  async function refreshSharedState(showMessage = false) {
    if (!sharedBootstrapComplete || sharedSyncInFlight || isUserEditing()) {
      return;
    }

    try {
      const result = await requestSharedState("GET");
      if (!result?.exists || !result.payload) {
        return;
      }

      const serialized = JSON.stringify(result.payload);
      if (serialized === lastSharedSnapshot || result.updatedAt === sharedUpdatedAt) {
        return;
      }

      sharedUpdatedAt = result.updatedAt || "";
      lastSharedSnapshot = serialized;
      applySharedPayload(
        result.payload,
        showMessage ? "Dados compartilhados atualizados com mudanças feitas em outro computador." : ""
      );
    } catch {
      if (showMessage) {
        setSyncStatus("A base compartilhada não respondeu agora. Tente novamente em instantes.", "error");
      }
    }
  }

  async function bootstrapSharedState() {
    setSyncStatus("Conectando a base compartilhada...", "warning");

    try {
      const result = await requestSharedState("GET");
      sharedBootstrapComplete = true;

      if (result?.exists && result.payload) {
        sharedUpdatedAt = result.updatedAt || "";
        lastSharedSnapshot = JSON.stringify(result.payload);
        applySharedPayload(result.payload, "Base compartilhada conectada com sucesso.");
        if (lastSharedSnapshot !== JSON.stringify(createSharedPayload())) {
          lastSharedSnapshot = "";
          await flushSharedSave(true);
        }
        return;
      }

      persistLocalOnly();
      await flushSharedSave(true);
    } catch {
      sharedBootstrapComplete = true;
      setSyncStatus("Não foi possível conectar a base compartilhada agora. O app segue disponível nesta máquina.", "error");
    }
  }

  function startSharedRefresh() {
    if (sharedRefreshHandle || typeof window === "undefined") {
      return;
    }

    sharedRefreshHandle = window.setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) {
        return;
      }
      void refreshSharedState(false);
      void refreshTeamMembers().catch(() => {});
      void refreshSalesDashboard();
    }, SHARED_SYNC_INTERVAL_MS);

    window.addEventListener("focus", () => {
      void refreshSharedState(true);
      void refreshTeamMembers().catch(() => {});
      void refreshSalesDashboard();
    });
    document.addEventListener("focusout", () => {
      setTimeout(() => {
        if (isUserEditing() || tabIsMovingFocus || pointerIsDown) return;
        if (sharedRenderPending) {
          sharedRenderPending = false;
          renderAll();
        }
        void refreshSharedState(false);
        void refreshTeamMembers().catch(() => {});
      }, 0);
    });
  }

  function focusConfigPasswordField() {
    requestAnimationFrame(() => {
      document.getElementById("config-password-input")?.focus();
    });
  }

  function updateConfigAccessUi() {
    const locked = !isConfigUnlocked;
    const configButtons = [
      document.getElementById("save-config-button"),
      document.getElementById("export-config-button"),
      document.getElementById("import-config-button"),
      document.getElementById("reset-config-button"),
    ];

    configButtons.forEach((button) => {
      if (button) {
        button.disabled = locked;
      }
    });

    if (spiralDiscountInput) {
      spiralDiscountInput.disabled = locked;
    }

    if (lockConfigButton) {
      lockConfigButton.hidden = locked;
      lockConfigButton.disabled = false;
    }
  }

  function lockConfiguration(message = "Configuração bloqueada novamente.", tone = "warning") {
    isConfigUnlocked = false;
    saveSessionFlag(SESSION_KEYS.configUnlocked, false);
    renderConfig();
    setConfigStatus(message, tone);
    focusConfigPasswordField();
  }

  async function unlockConfiguration(password) {
    try {
      const response = await fetch(SHARED_API_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "verify_config_access",
          password,
        }),
      });
      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.valid) {
        setConfigStatus("Senha incorreta. A configuração continua bloqueada.", "error");
        focusConfigPasswordField();
        return false;
      }

      isConfigUnlocked = true;
      saveSessionFlag(SESSION_KEYS.configUnlocked, true);
      renderConfig();
      setConfigStatus("Configuração desbloqueada nesta sessão.", "success");
      return true;
    } catch (error) {
      setConfigStatus("Não foi possível validar a senha agora.", "error");
      return false;
    }
  }

  function selectTab(tabName) {
    if (tabName === "orcamento" || tabName === "produtos-prontos") {
      renderRowsAndSummary();
    }
    if (tabName === "configuracao") {
      activeConfigSection = normalizeConfigSection(lastConfigSourceTab);
      saveConfigSection(activeConfigSection);
      renderConfig();
      if (!isConfigUnlocked) {
        setConfigStatus("Digite a senha para acessar a configuração.", "warning");
        focusConfigPasswordField();
      }
    } else if (tabName === "calculo" || tabName === "impressos" || tabName === "credenciais" || tabName === "produtos-prontos" || tabName === "cartoes" || tabName === "panfletos" || tabName === "blocos-sulfite" || tabName === "blocos-autocopiativo" || tabName === "m2" || tabName === "resinados" || tabName === "metro-linear" || tabName === "orcamento-livre") {
      lastConfigSourceTab = tabName;
    }
    tabButtons.forEach((button) => {
      button.classList.toggle("is-active", button.dataset.tabTarget === tabName);
    });
    tabPanels.forEach((panel) => {
      panel.classList.toggle("is-active", panel.dataset.tabPanel === tabName);
    });
  }

  function persist() {
    if (!persistLocalOnly()) return;
    queueSharedSave(false);
  }

  async function requestTeamAction(action, fields) {
    const response = await fetch(SHARED_API_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...fields }),
      cache: "no-store",
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(result.error || "Não foi possível atualizar a equipe.");
      error.status = response.status;
      throw error;
    }
    return result;
  }

  function renderSalesDashboard() {
    teamSalesLogin.hidden = Boolean(salesAccess);
    teamSalesArea.hidden = !salesAccess;
    if (!salesAccess || !salesReport) {
      teamSalesDashboard.innerHTML = "";
      teamCounterSaleSection.hidden = true;
      return;
    }
    document.getElementById("team-sales-view-label").textContent = salesReport.mode === "admin"
      ? "Acompanhamento geral da equipe" : `Vendas de ${salesReport.member.name}`;
    document.getElementById("team-sales-month").value = salesReport.month;
    const reasonDrafts = new Map([...teamSalesDashboard.querySelectorAll("[data-counter-sale-reason]")]
      .map((input) => [input.dataset.counterSaleReason, { value: input.value, focused: document.activeElement === input }]));
    teamSalesDashboard.innerHTML = createTeamSalesDashboardMarkup(salesReport);
    teamSalesDashboard.querySelectorAll("[data-counter-sale-reason]").forEach((input) => {
      const draft = reasonDrafts.get(input.dataset.counterSaleReason);
      if (!draft) return;
      input.value = draft.value;
      if (draft.focused) input.focus();
    });
    teamCounterSaleSection.hidden = salesReport.mode !== "member";
    const saleDateInput = document.getElementById("team-counter-sale-date");
    if (!saleDateInput.value) saleDateInput.value = salesReport.today;
  }

  function clearSalesAccess() {
    salesRequestId += 1;
    salesAccess = null;
    salesReport = null;
    document.getElementById("team-counter-sale-form").reset();
    renderSalesDashboard();
  }

  async function loadSalesDashboard(access, month = "") {
    const requestId = ++salesRequestId;
    try {
      const report = await requestTeamAction("get_sales_dashboard", { ...access, month });
      if (requestId !== salesRequestId) return null;
      salesAccess = access;
      salesReport = report;
      renderSalesDashboard();
      return report;
    } catch (error) {
      if (requestId === salesRequestId && error.status === 401 && salesAccess === access) clearSalesAccess();
      throw error;
    }
  }

  async function refreshSalesDashboard() {
    if (!salesAccess) return;
    try {
      await loadSalesDashboard(salesAccess, salesReport?.month);
    } catch (error) {
      setStatusMessage(teamSalesFeedback, error.message, "error");
    }
  }

  function applyTeamMembers(members) {
    teamMembers = members;
    if (isUserEditing()) {
      sharedRenderPending = true;
      return;
    }
    renderTeamTab();
    renderHistoryTab();
    renderServiceOrdersTab();
    renderQuoteClientHistory();
  }

  async function refreshTeamMembers() {
    if (isUserEditing()) return;
    const response = await fetch(`${SHARED_API_PATH}?resource=team`, { cache: "no-store" });
    if (!response.ok) throw new Error("team-unavailable");
    const result = await response.json();
    const members = Array.isArray(result.members) ? result.members : [];
    if (JSON.stringify(members) === JSON.stringify(teamMembers)) return;
    applyTeamMembers(members);
  }

  function renderPresetControls() {
    document.getElementById("calc-mode-select").value = state.calcMode;
    document.getElementById("color-print-calc-mode").value = state.colorPrintCalcMode;
    document.getElementById("m2-calc-mode-select").value = state.m2CalcMode;
    document.getElementById("linear-meter-calc-mode-select").value = state.linearMeterCalcMode;
    document.getElementById("preset-print-type").innerHTML = buildOptions(OPTIONS.printTypes, state.presets.printType);
    const innerPaperSelect = document.getElementById("preset-inner-paper");
    innerPaperSelect.innerHTML = buildOptions(APOSTILA_INNER_PAPERS, state.presets.printType === "Colorido laser" ? state.presets.innerPaper : "Sulfite 75g");
    innerPaperSelect.disabled = state.presets.printType !== "Colorido laser";
    document.getElementById("preset-product-type").innerHTML = buildOptions(OPTIONS.apostilaProducts, state.presets.productType);
    document.getElementById("preset-menu-lamination-scope").innerHTML = buildOptions(OPTIONS.menuLaminationScopes, state.presets.menuLaminationScope);
    document.getElementById("preset-menu-lamination-scope").disabled = state.presets.productType !== "Cardápio plastificado";
    document.getElementById("preset-size").innerHTML = buildOptions(getApostilaSizeOptions(state.presets.printType, state.presets.productType), state.presets.size);
    document.getElementById("preset-print-mode").innerHTML = buildOptions(OPTIONS.printModes, state.presets.printMode);
    const menuPreset = state.presets.productType === "Cardápio plastificado";
    document.getElementById("preset-pages-per-sheet").innerHTML = buildOptions(["1", "2", "4", "6"], String(getApostilaInnerPagesPerSheet(state.presets)));
    document.getElementById("preset-pages-per-sheet").disabled = hasAutomaticApostilaImposition(state.presets);
    document.getElementById("preset-finishing").innerHTML = buildOptions(OPTIONS.finishing, state.presets.productType === "Cardápio plastificado" ? "Encadernação espiral" : state.presets.finishing);
    document.getElementById("preset-finishing").disabled = state.presets.productType === "Cardápio plastificado";
    document.getElementById("preset-cover").innerHTML = buildOptions(OPTIONS.coverTypes, state.presets.coverType);
    document.getElementById("preset-cover-paper").innerHTML = buildOptions(OPTIONS.coverPapers, state.presets.coverPaper);
    document.getElementById("preset-back-cover").innerHTML = buildOptions(OPTIONS.backCoverTypes, state.presets.backCoverType);
    document.getElementById("preset-back-cover-paper").innerHTML = buildOptions(OPTIONS.coverPapers, state.presets.backCoverPaper);
    document.getElementById("preset-spiral-option").innerHTML = buildSpiralOptions(state.presets.spiralOption);
    renderPresetGroupOptions();
  }

  function renderPresetGroupOptions() {
    const select = document.getElementById("preset-group-select");
    const current = select.value;
    const groups = [...new Set(state.rows.map((row) => normalizeBindingGroup(row.bindingGroup)).filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, "pt-BR"));
    select.innerHTML = `<option value="">Selecione um grupo</option>${buildOptions(groups, current)}`;
    select.value = groups.includes(current) ? current : "";
    document.getElementById("apply-preset-group").disabled = groups.length === 0;
  }

  function renderClientFields() {
    const selectedClient = state.clients.find((client) => client.id === state.client.id)
      || findUniqueClientMatch(state.clients, state.client);
    document.getElementById("quote-client-select").innerHTML = `<option value="">Novo cliente ou não cadastrado</option>${state.clients.map((client) => `<option value="${escapeHtml(client.id)}"${selectedClient?.id === client.id ? " selected" : ""}>${escapeHtml(client.name)}</option>`).join("")}`;
    document.getElementById("client-name").value = state.client.name;
    document.getElementById("client-contact").value = formatClientContact(state.client.contact);
    document.getElementById("client-cnpj").value = state.client.cnpj;
    document.getElementById("payment-terms").value = state.paymentTerms;
    document.getElementById("production-deadline").value = state.productionDeadline;
    document.getElementById("quote-total-visibility").value = state.quoteTotalVisibility === "hide" ? "hide" : "show";
    document.getElementById("quote-discount-type").value = normalizeDiscountType(state.quoteDiscountType);
    document.getElementById("quote-discount-value").value = state.quoteDiscountValue || 0;
    document.getElementById("quote-notes").value = state.quoteNotes;
    document.getElementById("quote-urgency-scope").value = state.quoteUrgency.scope;
    for (const option of ["tomorrow", "today"]) {
      document.getElementById(`quote-urgency-${option}-type`).value = state.quoteUrgency[option].type;
      document.getElementById(`quote-urgency-${option}-value`).value = state.quoteUrgency[option].value || 0;
    }
    document.getElementById("company-name").value = state.company.name;
    document.getElementById("company-cnpj").value = state.company.cnpj;
    document.getElementById("company-contact").value = state.company.contact;
    document.getElementById("company-address").value = state.company.address;
  }

  function renderConfig() {
    configSections.innerHTML = isConfigUnlocked
      ? createConfigSectionsMarkup(config, configViewMode, activeConfigSection)
      : createConfigLockedMarkup();
    if (spiralDiscountInput) {
      spiralDiscountInput.value = config.spiralPlasticDiscount;
    }
    updateConfigAccessUi();
  }

  function saveConfiguration() {
    persist();
    renderAll();
    setConfigStatus("Alterações salvas com sucesso.", "success");
    const button = document.getElementById("save-config-button");
    if (button) {
      const original = button.textContent;
      button.textContent = "Alterações salvas";
      setTimeout(() => {
        button.textContent = original;
      }, 1500);
    }
  }

  function removeConfigRow(prefix, rowIndex) {
    const array = getConfigArrayByPrefix(config, prefix);
    if (!Array.isArray(array) || array.length <= 1 || !array[rowIndex]) {
      return false;
    }
    array.splice(rowIndex, 1);
    return true;
  }

  function removeM2Finish(rowIndex) {
    const finish = config.m2Finishes?.[rowIndex];
    if (!finish || config.m2Finishes.length <= 1) {
      return false;
    }
    config.m2Finishes.splice(rowIndex, 1);
    state.m2Items.forEach((row) => {
      row.finishIds = Array.isArray(row.finishIds) ? row.finishIds.filter((id) => id !== finish.id) : [];
      if (row.finishOverrides && typeof row.finishOverrides === "object") {
        delete row.finishOverrides[finish.id];
      }
    });
    return true;
  }

  function removeCatalogProduct(tab, visibleIndex) {
    const products = config.catalogSections.filter((item) => item?.tab === tab);
    const product = products[visibleIndex];
    if (!product) {
      return false;
    }

    const sourceIndex = config.catalogSections.findIndex((item) => item?.id === product.id && item?.tab === tab);
    if (sourceIndex === -1) {
      return false;
    }

    config.catalogSections.splice(sourceIndex, 1);
    if (tab === "m2") {
      const removedPricingKey = product.pricingKey;
      const isBaseKey = M2_CATALOG.some((item) => item.configKey === removedPricingKey);
      if (removedPricingKey && !isBaseKey) {
        delete config.m2Pricing[removedPricingKey];
      }
      state.m2Items.forEach((row) => {
        if (row.productId === product.id) {
          row.productId = M2_CATALOG[0].id;
        }
      });
    }
    return true;
  }

  function confirmAppAction(options = {}) {
    const {
      kicker = "Confirmação",
      title = "Confirmar ação",
      message = "Deseja realmente continuar?",
      confirmLabel = "Confirmar",
      alternativeLabel = "",
      danger = true,
    } = options;

    if (!confirmModal || !confirmModalKicker || !confirmModalTitle || !confirmModalMessage || !confirmModalConfirm || !confirmModalCancel) {
      return Promise.resolve(true);
    }

    confirmModalKicker.textContent = kicker;
    confirmModalTitle.textContent = title;
    confirmModalMessage.textContent = message;
    confirmModalConfirm.textContent = confirmLabel;
    confirmModalConfirm.classList.toggle("button-danger", danger);
    confirmModalConfirm.classList.toggle("button-primary", !danger);
    if (confirmModalAlternative) {
      confirmModalAlternative.hidden = !alternativeLabel;
      confirmModalAlternative.textContent = alternativeLabel;
    }
    confirmModal.hidden = false;
    document.body.style.overflow = "hidden";

    return new Promise((resolve) => {
      let settled = false;

      const finish = (result) => {
        if (settled) {
          return;
        }
        settled = true;
        confirmModal.hidden = true;
        document.body.style.overflow = "";
        confirmModalConfirm.removeEventListener("click", onConfirm);
        confirmModalCancel.removeEventListener("click", onCancel);
        confirmModalAlternative?.removeEventListener("click", onAlternative);
        confirmModal.removeEventListener("click", onBackdrop);
        document.removeEventListener("keydown", onKeydown);
        resolve(result);
      };

      const onConfirm = () => finish(true);
      const onCancel = () => finish(false);
      const onAlternative = () => finish("alternative");
      const onBackdrop = (event) => {
        if (event.target instanceof HTMLElement && event.target.hasAttribute("data-modal-close")) {
          finish(false);
        }
      };
      const onKeydown = (event) => {
        if (event.key === "Escape") {
          finish(false);
        }
      };

      confirmModalConfirm.addEventListener("click", onConfirm);
      confirmModalCancel.addEventListener("click", onCancel);
      confirmModalAlternative?.addEventListener("click", onAlternative);
      confirmModal.addEventListener("click", onBackdrop);
      document.addEventListener("keydown", onKeydown);
      confirmModalConfirm.focus();
    });
  }

  function confirmConfigDelete(message) {
    return confirmAppAction({
      kicker: "Exclusão",
      title: "Confirmar exclusão",
      message,
      confirmLabel: "Excluir",
      danger: true,
    });
  }

  function renderClientsTab() {
    const linkedQuotes = state.quoteHistory.filter((quote) => getQuoteClient(quote, state.clients));
    const approvedQuotes = linkedQuotes.filter((quote) => normalizeQuoteStatus(quote.status) === "Aprovado");
    document.getElementById("clients-count").textContent = formatInteger(state.clients.length);
    document.getElementById("clients-quotes-count").textContent = formatInteger(linkedQuotes.length);
    document.getElementById("clients-approved-count").textContent = formatInteger(approvedQuotes.length);
    document.getElementById("clients-approved-total").textContent = formatCurrency(approvedQuotes.reduce((sum, quote) => sum + quote.total, 0));
    const search = normalizeClientMatchValue(clientSearchQuery);
    const filteredClients = state.clients.filter((client) => normalizeClientMatchValue(`${client.name} ${client.contact} ${client.cnpj}`).includes(search));
    clientsList.innerHTML = filteredClients.length
      ? filteredClients.map((client) => {
        const stats = getClientQuoteStats(client, state.quoteHistory, state.clients, state.serviceOrders);
        const otherQuotes = stats.quotes.filter((quote) => normalizeQuoteStatus(quote.status) !== "Aprovado");
        return `
          <article class="list-card client-record-card" data-client-id="${escapeHtml(client.id)}">
            <div>
              <h3>${escapeHtml(client.name || "Sem nome")}</h3>
              <p>${escapeHtml(client.contact || "Sem contato")} · ${escapeHtml(client.cnpj || "Sem CNPJ")}</p>
              ${client.notes ? `<p class="list-notes">${escapeHtml(client.notes)}</p>` : ""}
              <div class="client-stat-row"><span>${formatInteger(stats.quoteCount)} orçamentos</span><span>${formatInteger(stats.approvedCount)} aprovados</span><strong>Total comprado: ${formatCurrency(stats.spent)}</strong></div>
              <details class="client-history-details"${filteredClients.length === 1 ? " open" : ""}><summary>Histórico do cliente · ${formatInteger(stats.approvedCount)} ${stats.approvedCount === 1 ? "compra" : "compras"}</summary>
                <div class="client-detail-content">
                  <h4>Compras e orçamentos aprovados</h4>
                  ${createClientPurchaseHistoryMarkup(stats.purchaseRecords)}
                  <h4>Orçamentos pendentes e recusados</h4>
                  ${otherQuotes.length ? `<div class="stack-list">${otherQuotes.map((quote) => createQuoteRecordMarkup(quote, state.clients, { compact: true, serviceOrders: state.serviceOrders, teamMembers })).join("")}</div>` : `<p class="list-meta">Nenhum outro orçamento.</p>`}
                </div>
              </details>
            </div>
            <div class="list-actions">
              <button class="button button-primary" type="button" data-client-action="load" data-client-id="${escapeHtml(client.id)}">Usar no orçamento</button>
              <button class="button" type="button" data-client-action="edit" data-client-id="${escapeHtml(client.id)}">Editar</button>
              <button class="button button-danger" type="button" data-client-action="delete" data-client-id="${escapeHtml(client.id)}">Excluir</button>
            </div>
          </article>`;
      }).join("")
      : `<div class="empty-state"><strong>${state.clients.length ? "Nenhum cliente encontrado" : "Nenhum cliente salvo ainda"}</strong><span>Cadastre um cliente ou ajuste a busca.</span></div>`;
  }

  function renderTeamTab() {
    const salesMemberSelect = document.getElementById("team-sales-member");
    const selectedMemberId = salesMemberSelect.value;
    salesMemberSelect.innerHTML = buildTeamMemberOptions(teamMembers, selectedMemberId);
    teamList.innerHTML = teamMembers.length ? teamMembers.map((member) => `
      <article class="list-card team-member-card" data-team-id="${escapeHtml(member.id)}">
        <div><strong>${escapeHtml(member.name)}</strong><span class="list-meta">${member.active === false ? "Inativo" : "Ativo"}</span></div>
        <label><span>Nome</span><input data-team-name value="${escapeHtml(member.name)}" maxlength="80"></label>
        <label><span>Nova senha (opcional)</span><input data-team-password type="password" minlength="8" autocomplete="new-password" placeholder="Deixe vazio para manter"></label>
        <div class="list-actions"><button class="button" type="button" data-team-action="save">Salvar alterações</button><button class="button" type="button" data-team-action="toggle">${member.active === false ? "Ativar" : "Desativar"}</button></div>
      </article>`).join("") : '<div class="empty-state"><strong>Nenhum colaborador cadastrado</strong><span>Cadastre a equipe para selecionar responsáveis nas O.S.</span></div>';
  }

  function renderHistoryTab() {
    const totalQuotes = state.quoteHistory.length;
    const approvedQuotes = state.quoteHistory.filter((item) => normalizeQuoteStatus(item.status) === "Aprovado");
    const pendingQuotes = state.quoteHistory.filter((item) => normalizeQuoteStatus(item.status) === "Pendente");
    document.getElementById("history-count").textContent = formatInteger(totalQuotes);
    document.getElementById("history-pending").textContent = formatInteger(pendingQuotes.length);
    document.getElementById("history-approved").textContent = formatInteger(approvedQuotes.length);
    document.getElementById("history-total").textContent = formatCurrency(approvedQuotes.reduce((sum, item) => sum + item.total, 0));
    const search = normalizeClientMatchValue(historySearchQuery);
    const filteredQuotes = state.quoteHistory.filter((item) => {
      if (historyStatusFilter !== "all" && normalizeQuoteStatus(item.status) !== historyStatusFilter) return false;
      const searchable = `${item.title} ${item.clientName} ${getQuoteClient(item, state.clients)?.name || ""} ${getQuoteHistoryItems(item).map((entry) => `${entry.description} ${entry.detail}`).join(" ")}`;
      return normalizeClientMatchValue(searchable).includes(search);
    });
    historyList.innerHTML = filteredQuotes.length
      ? filteredQuotes.map((item) => createQuoteRecordMarkup(item, state.clients, { serviceOrders: state.serviceOrders, employeeDraft: serviceOrderCreationDrafts.get(item.id) || "", teamMembers })).join("")
      : `<div class="empty-state"><strong>${totalQuotes ? "Nenhum orçamento encontrado" : "Nenhum orçamento salvo ainda"}</strong><span>${totalQuotes ? "Ajuste a busca ou a situação selecionada." : "Salve o orçamento atual para começar o histórico."}</span></div>`;
  }

  function renderServiceOrdersTab() {
    document.getElementById("os-count").textContent = formatInteger(state.serviceOrders.length);
    document.getElementById("os-production-count").textContent = formatInteger(state.serviceOrders.filter((order) => normalizeServiceOrderStatus(order.status) === "Em produção").length);
    document.getElementById("os-ready-count").textContent = formatInteger(state.serviceOrders.filter((order) => normalizeServiceOrderStatus(order.status) === "Pronto pra entrega").length);
    document.getElementById("os-collected-count").textContent = formatInteger(state.serviceOrders.filter((order) => normalizeServiceOrderStatus(order.status) === "Retirado").length);
    const updateSuggestions = (element, values) => {
      const names = [...new Set(values.map((value) => String(value || "").trim()).filter(Boolean))]
        .sort((left, right) => left.localeCompare(right, "pt-BR"));
      const signature = JSON.stringify(names);
      if (element.dataset.signature === signature) return;
      element.innerHTML = names.map((name) => `<option value="${escapeHtml(name)}"></option>`).join("");
      element.dataset.signature = signature;
    };
    updateSuggestions(document.getElementById("os-client-options"), [...state.clients.map((client) => client.name), ...state.serviceOrders.map((order) => order.clientName)]);
    updateSuggestions(document.getElementById("os-employee-options"), teamMembers.map((member) => member.name));
    const filteredOrders = filterServiceOrders(state.serviceOrders, {
      search: serviceOrderSearchQuery,
      client: serviceOrderClientQuery,
      employee: serviceOrderEmployeeQuery,
      status: serviceOrderStatusFilter,
    }, teamMembers);
    const hasFilters = Boolean(serviceOrderSearchQuery.trim() || serviceOrderClientQuery.trim() || serviceOrderEmployeeQuery.trim() || serviceOrderStatusFilter !== "all");
    document.getElementById("os-filter-summary").textContent = hasFilters
      ? `Exibindo ${formatInteger(filteredOrders.length)} de ${formatInteger(state.serviceOrders.length)} O.S. com os filtros atuais.`
      : `Exibindo todas as ${formatInteger(state.serviceOrders.length)} O.S.`;
    document.getElementById("os-clear-filters").hidden = !hasFilters;
    serviceOrdersList.innerHTML = filteredOrders.length
      ? filteredOrders.map((order) => createServiceOrderMarkup(order, { employeeDraft: serviceOrderEmployeeDrafts.get(order.id) || order.assignedMemberId || teamMembers.find((member) => member.name === order.employeeName)?.id || "", selectedForPrint: selectedServiceOrderIds.has(order.id), teamMembers })).join("")
      : `<div class="empty-state"><strong>${state.serviceOrders.length ? "Nenhuma O.S. encontrada" : "Nenhuma O.S. gerada"}</strong><span>${state.serviceOrders.length ? "Ajuste os filtros ou a etapa selecionada." : "Aprove um orçamento, informe o funcionário responsável e clique em Gerar O.S."}</span></div>`;
    printSelectedServiceOrdersButton.disabled = selectedServiceOrderIds.size === 0;
    printSelectedServiceOrdersButton.textContent = `Imprimir selecionadas (${selectedServiceOrderIds.size})`;
  }

  function renderQuoteClientHistory() {
    const client = state.clients.find((item) => item.id === state.client.id)
      || findUniqueClientMatch(state.clients, state.client);
    if (!client) {
      quoteClientHistory.innerHTML = `<div class="empty-state"><strong>Selecione um cliente cadastrado</strong><span>Você também pode preencher o nome acima e salvar o orçamento para criar o cadastro automaticamente.</span></div>`;
      return;
    }
    const stats = getClientQuoteStats(client, state.quoteHistory, state.clients, state.serviceOrders);
    quoteClientHistory.innerHTML = `
      <div class="client-stat-row"><span>${formatInteger(stats.quoteCount)} orçamentos</span><span>${formatInteger(stats.approvedCount)} aprovados</span><strong>Total comprado: ${formatCurrency(stats.spent)}</strong></div>
      ${stats.quotes.length ? stats.quotes.map((quote) => createQuoteRecordMarkup(quote, state.clients, { serviceOrders: state.serviceOrders, employeeDraft: serviceOrderCreationDrafts.get(quote.id) || "", teamMembers })).join("") : `<div class="empty-state"><strong>Nenhum orçamento salvo para ${escapeHtml(client.name)}</strong><span>Salve a proposta atual para iniciar o histórico.</span></div>`}`;
  }

  function renderRowsAndSummary({ preserveEditingTableId = "" } = {}) {
    const focusBookmark = renderingAll ? null : focusBookmarkForRender();
    const workbook = calculateWorkbook(state, config);
    const pageSummary = summarizeApostilaPages(workbook.activeRows);
    const colorWorkbook = calculateColorPrintWorkbook(state, config);
    const credentialWorkbook = calculateCredentialWorkbook(state, config);
    const readyWorkbook = calculateReadyProductWorkbook(state, config);
    const freeQuoteWorkbook = calculateFreeQuoteWorkbook(state);
    const businessCardWorkbook = calculateBusinessCardWorkbook(state, config);
    const flyerWorkbook = calculateFlyerWorkbook(state, config);
    const blockSulfiteWorkbook = calculateBlockWorkbook(state, "sulfite");
    const blockAutocopiativoWorkbook = calculateBlockWorkbook(state, "autocopiativo");
    const linearMeterWorkbook = calculateLinearMeterWorkbook(state, config);
    const m2Workbook = calculateM2WorkbookFromConfig(state, config);
    const resinWorkbook = calculateResinWorkbook(state, config);
    const m2Catalog = getM2Catalog(config);

    document.getElementById("summary-active-lines").textContent = formatInteger(workbook.totals.activeLines);
    document.getElementById("summary-booklets").textContent = formatInteger(workbook.totals.totalQuantity);
    document.getElementById("summary-total").textContent = formatCurrency(workbook.totals.totalGeneral);
    document.getElementById("summary-average").textContent = formatCurrency(workbook.totals.averageValue);
    document.getElementById("apostila-page-summary").innerHTML = createApostilaPageSummaryMarkup(pageSummary, state.calcMode);
    renderPresetGroupOptions();

    document.getElementById("color-summary-active").textContent = formatInteger(colorWorkbook.totals.activeLines);
    document.getElementById("color-summary-quantity").textContent = formatInteger(colorWorkbook.totals.totalQuantity);
    document.getElementById("color-summary-total").textContent = formatCurrency(colorWorkbook.totals.totalGeneral);
    document.getElementById("color-summary-average").textContent = formatCurrency(colorWorkbook.totals.averageValue);

    document.getElementById("credential-summary-active").textContent = formatInteger(credentialWorkbook.totals.activeLines);
    document.getElementById("credential-summary-quantity").textContent = formatInteger(credentialWorkbook.totals.totalQuantity);
    document.getElementById("credential-summary-total").textContent = formatCurrency(credentialWorkbook.totals.totalGeneral);
    document.getElementById("credential-summary-average").textContent = formatCurrency(credentialWorkbook.totals.averageValue);

    document.getElementById("ready-summary-active").textContent = formatInteger(readyWorkbook.totals.activeLines);
    document.getElementById("ready-summary-quantity").textContent = formatInteger(readyWorkbook.totals.totalQuantity);
    document.getElementById("ready-summary-total").textContent = formatCurrency(readyWorkbook.totals.totalGeneral);
    document.getElementById("ready-summary-average").textContent = formatCurrency(readyWorkbook.totals.averageValue);

    document.getElementById("free-quote-summary-active").textContent = formatInteger(freeQuoteWorkbook.totals.activeLines);
    document.getElementById("free-quote-summary-total").textContent = formatCurrency(freeQuoteWorkbook.totals.totalGeneral);

    document.getElementById("business-summary-active").textContent = formatInteger(businessCardWorkbook.totals.activeLines);
    document.getElementById("business-summary-quantity").textContent = formatInteger(businessCardWorkbook.totals.totalQuantity);
    document.getElementById("business-summary-total").textContent = formatCurrency(businessCardWorkbook.totals.totalGeneral);
    document.getElementById("business-summary-average").textContent = formatCurrency(businessCardWorkbook.totals.averageValue);

    document.getElementById("flyer-summary-active").textContent = formatInteger(flyerWorkbook.totals.activeLines);
    document.getElementById("flyer-summary-quantity").textContent = formatInteger(flyerWorkbook.totals.totalQuantity);
    document.getElementById("flyer-summary-total").textContent = formatCurrency(flyerWorkbook.totals.totalGeneral);
    document.getElementById("flyer-summary-average").textContent = formatCurrency(flyerWorkbook.totals.averageValue);

    document.getElementById("block-sulfite-summary-active").textContent = formatInteger(blockSulfiteWorkbook.totals.activeLines);
    document.getElementById("block-sulfite-summary-quantity").textContent = formatInteger(blockSulfiteWorkbook.totals.totalQuantity);
    document.getElementById("block-sulfite-summary-total").textContent = formatCurrency(blockSulfiteWorkbook.totals.totalGeneral);
    document.getElementById("block-sulfite-summary-average").textContent = formatCurrency(blockSulfiteWorkbook.totals.averageValue);

    document.getElementById("block-autocopiativo-summary-active").textContent = formatInteger(blockAutocopiativoWorkbook.totals.activeLines);
    document.getElementById("block-autocopiativo-summary-quantity").textContent = formatInteger(blockAutocopiativoWorkbook.totals.totalQuantity);
    document.getElementById("block-autocopiativo-summary-total").textContent = formatCurrency(blockAutocopiativoWorkbook.totals.totalGeneral);
    document.getElementById("block-autocopiativo-summary-average").textContent = formatCurrency(blockAutocopiativoWorkbook.totals.averageValue);

    document.getElementById("linear-meter-summary-active").textContent = formatInteger(linearMeterWorkbook.totals.activeLines);
    document.getElementById("linear-meter-summary-quantity").textContent = `${formatMeasure(linearMeterWorkbook.totals.totalQuantity)} m`;
    document.getElementById("linear-meter-summary-total").textContent = formatCurrency(linearMeterWorkbook.totals.totalGeneral);
    document.getElementById("linear-meter-summary-average").textContent = formatCurrency(linearMeterWorkbook.totals.averageValue);

    document.getElementById("m2-summary-active").textContent = formatInteger(m2Workbook.totals.activeLines);
    document.getElementById("m2-summary-quantity").textContent = formatInteger(m2Workbook.totals.totalQuantity);
    document.getElementById("m2-summary-total").textContent = formatCurrency(m2Workbook.totals.totalGeneral);
    document.getElementById("m2-summary-average").textContent = formatCurrency(m2Workbook.totals.averageValue);

    document.getElementById("resin-summary-active").textContent = formatInteger(resinWorkbook.totals.activeLines);
    document.getElementById("resin-summary-quantity").textContent = formatInteger(resinWorkbook.totals.totalQuantity);
    document.getElementById("resin-summary-total").textContent = formatCurrency(resinWorkbook.totals.totalGeneral);
    document.getElementById("resin-summary-average").textContent = formatCurrency(resinWorkbook.totals.averageValue);
    setResinFeedback(resinWorkbook.message, resinWorkbook.tone || "neutral");

    rowsTableBody.innerHTML = workbook.rows
      .map((row, index) => {
        const rowClass = row.active ? "" : "is-empty";
        const isMenu = row.productType === "Cardápio plastificado";
        const automaticImposition = hasAutomaticApostilaImposition(row);
        return `
          <tr class="${rowClass}" data-row-index="${index}">
            <td><input type="checkbox" class="row-selector" data-row-id="${escapeHtml(row.id)}"${selectedRowIds.has(row.id) ? " checked" : ""}></td>
            <td><strong>${String(index + 1).padStart(2, "0")}</strong></td>
            <td><input class="cell-input description" name="description" value="${escapeHtml(row.description)}"></td>
            <td><select class="cell-select" name="productType">${buildOptions(OPTIONS.apostilaProducts, row.productType)}</select></td>
            <td><select class="cell-select" name="printType">${buildOptions(OPTIONS.printTypes, row.printType)}</select></td>
            <td><select class="cell-select" name="innerPaper"${row.printType === "Colorido laser" ? "" : " disabled"}>${buildOptions(APOSTILA_INNER_PAPERS, row.printType === "Colorido laser" ? row.innerPaper : "Sulfite 75g")}</select></td>
            <td><select class="cell-select" name="size">${buildOptions(getApostilaSizeOptions(row.printType, row.productType), row.size)}</select></td>
            <td><select class="cell-select" name="printMode">${buildOptions(OPTIONS.printModes, row.printMode)}</select></td>
            <td><select class="cell-select" name="finishing"${isMenu ? " disabled" : ""}>${buildOptions(OPTIONS.finishing, row.finishing)}</select></td>
            <td><input class="cell-input" name="bindingGroup" value="${escapeHtml(row.bindingGroup)}" placeholder="Ex.: Grupo A"></td>
            <td><input class="cell-input" name="quantity" type="number" min="0" step="1" value="${row.quantity > 0 ? escapeHtml(row.quantity) : ""}"></td>
            <td><input class="cell-input" name="pages" type="number" min="0" step="1" value="${row.pages > 0 ? escapeHtml(row.pages) : ""}"></td>
            <td><select class="cell-select" name="pagesPerSheet"${automaticImposition ? " disabled" : ""}>${buildOptions(["1", "2", "4", "6"], String(getApostilaInnerPagesPerSheet(row)))}</select></td>
            <td><input class="cell-input" name="colorPages" type="number" min="0" step="1" value="${row.colorPages > 0 ? escapeHtml(row.colorPages) : ""}"></td>
            <td><select class="cell-select" name="coverType">${buildOptions(OPTIONS.coverTypes, row.coverType)}</select></td>
            <td><select class="cell-select" name="coverPaper">${buildOptions(OPTIONS.coverPapers, row.coverPaper)}</select></td>
            <td><select class="cell-select" name="backCoverType">${buildOptions(OPTIONS.backCoverTypes, row.backCoverType)}</select></td>
            <td><select class="cell-select" name="backCoverPaper">${buildOptions(OPTIONS.coverPapers, row.backCoverPaper)}</select></td>
            <td><select class="cell-select" name="spiralOption">${buildSpiralOptions(row.spiralOption)}</select></td>
            <td><select class="cell-select" name="menuLaminationScope"${isMenu ? "" : " disabled"}>${buildOptions(OPTIONS.menuLaminationScopes, row.menuLaminationScope)}</select></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.innerTotal)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.coverTotal)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.backTotal)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.finishingTotal)}${row.groupedFinishing ? `<br><small>${row.bindingGroupLeader ? `Grupo ${escapeHtml(row.bindingGroup)}` : `Grupo ${escapeHtml(row.bindingGroup)} (na 1a linha)`}</small>` : ""}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.menuLaminationTotal)}${row.menuPolasealCount > 0 ? `<br><small>${formatInteger(row.menuPolasealCount)} Polaseal A4</small>` : ""}</span></td>
            <td><input class="cell-input" name="artCreationFee" type="number" min="0" step="0.01" value="${escapeHtml(row.artCreationFee ?? 0)}" placeholder="0,00"></td>
            <td><select class="cell-select" name="discountType">${buildOptions(["R$", "%"], row.discountType)}</select></td>
            <td><input class="cell-input" name="discountValue" type="number" min="0" step="0.01" value="${escapeHtml(row.discountValue ?? 0)}" placeholder="0,00"></td>
            <td><span class="readonly-value">${formatCurrency(row.total)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.unitValue)}</span></td>
          </tr>
        `;
      })
      .join("");

    colorRowsTableBody.innerHTML = colorWorkbook.rows
      .map(
        (row, index) => {
          const usesCustomSize = usesCustomColorPrintSize(row.size);
          return `
          <tr class="${row.active ? "" : "is-empty"}" data-color-row-index="${index}">
            <td><strong>${String(index + 1).padStart(2, "0")}</strong></td>
            <td><input class="cell-input description" name="description" value="${escapeHtml(row.description)}"></td>
            <td><select class="cell-select" name="size">${buildColorPrintSizeOptions(row)}</select></td>
            <td><input class="cell-input" name="widthMm" type="number" min="0" step="0.1" value="${usesCustomSize && row.widthMm > 0 ? escapeHtml(row.widthMm) : ""}" placeholder="${usesCustomSize ? "0,0" : "não usado"}"${usesCustomSize ? "" : " disabled"}></td>
            <td><input class="cell-input" name="heightMm" type="number" min="0" step="0.1" value="${usesCustomSize && row.heightMm > 0 ? escapeHtml(row.heightMm) : ""}" placeholder="${usesCustomSize ? "0,0" : "não usado"}"${usesCustomSize ? "" : " disabled"}></td>
            <td><input class="cell-input" name="bleedMm" type="number" min="0" step="0.1" value="${usesCustomSize && row.bleedMm > 0 ? escapeHtml(row.bleedMm) : ""}" placeholder="${usesCustomSize ? "0,0" : "não usado"}"${usesCustomSize ? "" : " disabled"}></td>
            <td><select class="cell-select" name="printMode"${row.specialCut && SPECIAL_CUT_ONLY_PAPERS.includes(row.paperType) ? " disabled" : ""}>${buildOptions(OPTIONS.printModes, row.printMode)}</select></td>
            <td><select class="cell-select" name="paperType">${buildOptions(OPTIONS.colorPaperTypes, row.paperType)}</select></td>
            <td><input class="cell-input" name="quantity" type="number" min="0" step="1" value="${row.quantity > 0 ? escapeHtml(row.quantity) : ""}"></td>
            <td><span class="readonly-value subtle">${formatInteger(row.itemsPerSheet)}</span></td>
            <td><span class="readonly-value subtle">${formatInteger(row.a4Sheets)}${usesHeavyCoucheSheet(row.paperType) && (row.size === "A3" || usesCustomColorPrintSize(row.size)) ? `<br><small>${escapeHtml(HEAVY_COUCHE_SHEET_LABEL)}</small>` : ""}</span></td>
            <td><span class="readonly-value subtle">${formatInteger(row.a4Impressions)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.printTotal)}${row.backPrintTotal > 0 ? `<br><small>Corte: ${formatCurrency(row.specialCutPrintTotal)} | Verso: ${formatCurrency(row.backPrintTotal)}</small>` : ""}</span></td>
            <td>${createColorFinishPickerMarkup(row)}</td>
            <td><select class="cell-select" name="laminationOption">${buildOptions(COLOR_EXTRA_OPTIONS.lamination, normalizeColorLaminationOption(row.laminationOption))}</select></td>
            <td>${row.size === "Tamanho personalizado" ? `<select class="cell-select" name="polasealSize">
              <option value="auto"${row.polasealSize === "auto" ? " selected" : ""}>Automático (${escapeHtml(row.polasealLabel)})</option>
              ${POLASEAL_SIZES.map((sheet) => `<option value="${sheet.id}"${row.polasealSize === sheet.id ? " selected" : ""}>${escapeHtml(sheet.label)}</option>`).join("")}
            </select>` : `<span class="readonly-value subtle">-</span>`}</td>
            <td><span class="readonly-value subtle">${escapeHtml(row.size === "Tamanho personalizado" ? row.polasealUtilization : "Plastificação inteira")}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.colorExtrasTotal || 0)}</span></td>
            <td><input class="cell-input" name="artCreationFee" type="number" min="0" step="0.01" value="${escapeHtml(row.artCreationFee ?? 0)}" placeholder="0,00"></td>
            <td><select class="cell-select" name="discountType">${buildOptions(["R$", "%"], row.discountType)}</select></td>
            <td><input class="cell-input" name="discountValue" type="number" min="0" step="0.01" value="${escapeHtml(row.discountValue ?? 0)}" placeholder="0,00"></td>
            <td><span class="readonly-value">${formatCurrency(row.total)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.unitValue)}</span></td>
          </tr>
        `;
        }
      )
      .join("");

    // During typing, update calculated cells without replacing the active input.
    if (preserveEditingTableId !== credentialRowsTableBody.id) {
    credentialRowsTableBody.innerHTML = credentialWorkbook.rows
      .map(
        (row, index) => `
          <tr class="${row.active ? "" : "is-empty"}" data-credential-row-index="${index}">
            <td><strong>${String(index + 1).padStart(2, "0")}</strong></td>
            <td><input class="cell-input description" name="description" value="${escapeHtml(row.description)}" placeholder="Ex.: Credencial evento"></td>
            <td><select class="cell-select" name="materialType">${buildOptions(OPTIONS.credentialMaterials, row.materialType)}</select></td>
            <td><select class="cell-select" name="printMode">${buildOptions(OPTIONS.printModes, row.printMode)}</select></td>
            <td><select class="cell-select" name="lamination">${buildOptions(OPTIONS.credentialLamination, row.lamination)}</select></td>
            <td>
              <div class="finish-picker">
                <button class="button finish-picker-button" type="button" data-credential-lanyard-toggle>
                  <span>${escapeHtml(row.lanyardLabel || "Sem cordão")}</span>
                  <span class="finish-picker-chevron">▾</span>
                </button>
              </div>
            </td>
            <td><input class="cell-input" name="widthCm" type="text" inputmode="decimal" value="${row.widthCm > 0 ? escapeHtml(row.widthCm) : ""}" placeholder="0,0"></td>
            <td><input class="cell-input" name="heightCm" type="text" inputmode="decimal" value="${row.heightCm > 0 ? escapeHtml(row.heightCm) : ""}" placeholder="0,0"></td>
            <td><input class="cell-input" name="quantity" type="text" inputmode="numeric" value="${row.quantity > 0 ? escapeHtml(row.quantity) : ""}" placeholder="0"></td>
            <td><span class="readonly-value subtle">${formatAreaM2(row.areaM2)}</span></td>
            <td><span class="readonly-value subtle">${row.itemsPerSheet > 0 ? formatInteger(row.itemsPerSheet) : "-"}</span></td>
            <td><span class="readonly-value subtle">${row.sheetsNeeded > 0 ? formatInteger(row.sheetsNeeded) : "-"}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.baseTotal)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.laminationTotal)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.lanyardTotal)}</span></td>
            <td><input class="cell-input" name="artCreationFee" type="text" inputmode="decimal" value="${escapeHtml(row.artCreationFee ?? 0)}" placeholder="0,00"></td>
            <td><select class="cell-select" name="discountType">${buildOptions(["R$", "%"], row.discountType)}</select></td>
            <td><input class="cell-input" name="discountValue" type="text" inputmode="decimal" value="${escapeHtml(row.discountValue ?? 0)}" placeholder="0,00"></td>
            <td><span class="readonly-value">${formatCurrency(row.total)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.unitValue)}</span></td>
          </tr>
        `
      )
      .join("");
    credentialRowsTableBody.querySelectorAll("input[name]").forEach((field) => {
      field.addEventListener("input", () => {
        if (isCredentialEditableField(field)) {
          refreshCredentialTableFromDom(field, { preserveFocus: true });
        }
      });
    });
    } else {
      credentialRowsTableBody.querySelectorAll("tr").forEach((element, index) => {
        const row = credentialWorkbook.rows[index];
        if (!row) return;
        element.classList.toggle("is-empty", !row.active);
        const values = [formatAreaM2(row.areaM2), row.itemsPerSheet > 0 ? formatInteger(row.itemsPerSheet) : "-", row.sheetsNeeded > 0 ? formatInteger(row.sheetsNeeded) : "-", formatCurrency(row.baseTotal), formatCurrency(row.laminationTotal), formatCurrency(row.lanyardTotal), formatCurrency(row.total), formatCurrency(row.unitValue)];
        element.querySelectorAll(".readonly-value").forEach((output, outputIndex) => {
          output.textContent = values[outputIndex];
        });
      });
    }
    warningList.innerHTML = workbook.warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning)}</div>`).join("");
    colorWarningList.innerHTML = colorWorkbook.warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning)}</div>`).join("");
    credentialWarningList.innerHTML = credentialWorkbook.warnings.length
      ? credentialWorkbook.warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning)}</div>`).join("")
      : `<div class="warning-item is-success">Sem alertas no momento. Couche e offset puxam a base dos impressos coloridos. PS, laminação e cordões usam as bases já configuradas no sistema.</div>`;
    setCredentialFeedback(
      credentialWorkbook.activeRows.length > 0
        ? "Cálculo de credenciais atualizado com sucesso."
        : "Use esta aba para calcular várias credenciais no mesmo orçamento, reaproveitando os preços que já estão configurados no sistema.",
      credentialWorkbook.activeRows.length > 0 ? "success" : "neutral"
    );

    if (preserveEditingTableId !== readyRowsTableBody.id) {
    readyRowsTableBody.innerHTML = readyWorkbook.rows
      .map(
        (row, index) => `
          <tr class="${row.active ? "" : "is-empty"}" data-ready-row-index="${index}">
            <td><strong>${String(index + 1).padStart(2, "0")}</strong></td>
            <td><select class="cell-select" name="productType">${buildReadyProductOptions(row.productType, config)}</select></td>
            <td><input class="cell-input description" name="description" value="${escapeHtml(row.description === row.productLabel ? "" : row.description)}" placeholder="${escapeHtml(row.productLabel)}"></td>
            <td><input class="cell-input" name="quantity" type="text" inputmode="numeric" value="${row.quantity > 0 ? escapeHtml(row.quantity) : ""}" placeholder="0"></td>
            <td><span class="readonly-value subtle">${formatUnitCurrency(row.unitPrice)}</span></td>
            <td><input class="cell-input" name="artCreationFee" type="text" inputmode="decimal" value="${escapeHtml(row.artCreationFee ?? 0)}" placeholder="0,00"></td>
            <td><select class="cell-select" name="discountType">${buildOptions(["R$", "%"], row.discountType)}</select></td>
            <td><input class="cell-input" name="discountValue" type="text" inputmode="decimal" value="${escapeHtml(row.discountValue ?? 0)}" placeholder="0,00"></td>
            <td><span class="readonly-value">${formatCurrency(row.total)}</span></td>
          </tr>
        `
      )
      .join("");
    } else {
      readyRowsTableBody.querySelectorAll("tr").forEach((element, index) => {
        const row = readyWorkbook.rows[index];
        if (!row) return;
        element.classList.toggle("is-empty", !row.active);
        const outputs = element.querySelectorAll(".readonly-value");
        if (outputs[0]) outputs[0].textContent = formatUnitCurrency(row.unitPrice);
        if (outputs[1]) outputs[1].textContent = formatCurrency(row.total);
      });
    }

    const customReadyProducts = normalizeCustomReadyProducts(config.customReadyProducts);
    readyCustomCatalog.innerHTML = customReadyProducts.length
      ? `<details><summary>Itens personalizados salvos (${customReadyProducts.length})</summary>
          <div class="ready-custom-catalog-list">${customReadyProducts.map((product) => `
            <div class="ready-custom-catalog-item">
              <span><strong>${escapeHtml(product.label)}</strong>${product.quoteDescription ? `<small>${escapeHtml(product.quoteDescription)}</small>` : ""}</span>
              <strong>${formatUnitCurrency(product.unitPrice)} / un.</strong>
              <button class="button" type="button" data-use-custom-ready-product="${escapeHtml(product.id)}">Usar</button>
            </div>
          `).join("")}</div>
        </details>`
      : "";

    readyWarningList.innerHTML = readyWorkbook.warnings.length
      ? readyWorkbook.warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning)}</div>`).join("")
      : `<div class="warning-item is-success">Sem alertas no momento. Esta aba mistura cordões configuráveis com carimbos e acessórios prontos para venda.</div>`;
    setReadyFeedback(
      readyWorkbook.activeRows.length > 0
        ? "Produtos prontos atualizados com sucesso."
        : "Use esta aba para vender cordões, carimbos e outros itens prontos por unidade, separados da credencial.",
      readyWorkbook.activeRows.length > 0 ? "success" : "neutral"
    );

    freeQuoteRowsTableBody.innerHTML = freeQuoteWorkbook.rows
      .map(
        (row, index) => `
          <div class="free-quote-item${row.active ? "" : " is-empty"}" data-free-quote-row-index="${index}">
            <span class="free-quote-item-number">${String(index + 1).padStart(2, "0")}</span>
            <div class="free-quote-item-fields">
              <label><span>Nome do item</span><input name="itemName" value="${escapeHtml(row.itemName)}" placeholder="Ex.: Criação de arte"></label>
              <label><span>Descrição</span><textarea name="description" rows="2" placeholder="Detalhes para o cliente">${escapeHtml(row.description)}</textarea></label>
              <button class="button free-quote-save-product" type="button" data-save-free-quote-product="${index}">Salvar em Produtos prontos</button>
            </div>
            <div class="free-quote-item-pricing">
              <label><span>Quantidade</span><input name="quantity" type="number" min="1" step="1" value="${row.quantity > 0 ? escapeHtml(row.quantity) : ""}" placeholder="1"></label>
              <label><span>Valor unitário</span><input name="unitValue" type="number" min="0" step="any" value="${formatUnitInput(row.unitValue)}" placeholder="0,00"></label>
              <label class="free-quote-item-total"><span>Valor total</span><input name="totalValue" type="number" min="0" step="0.01" value="${row.totalValue > 0 ? escapeHtml(row.totalValue) : ""}" placeholder="0,00"></label>
            </div>
          </div>
        `
      )
      .join("");

    freeQuoteWarningList.innerHTML = freeQuoteWorkbook.warnings.length
      ? freeQuoteWorkbook.warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning)}</div>`).join("")
      : `<div class="warning-item is-success">Sem alertas no momento. Use esta aba para lançar serviços personalizados com valor livre.</div>`;
    setStatusMessage(
      freeQuoteFeedback,
      freeQuoteWorkbook.activeRows.length > 0
        ? "Orçamento livre atualizado com sucesso."
        : "Use esta aba para lançar serviços personalizados que também entram no orçamento final.",
      freeQuoteWorkbook.activeRows.length > 0 ? "success" : "neutral"
    );

    businessCardRowsTableBody.innerHTML = businessCardWorkbook.rows
      .map((row, index) => {
        const material = getBusinessCardMaterial(row.materialId, row.productionType);
        return `
          <tr class="${row.active ? "" : "is-empty"}" data-business-card-row-index="${index}">
            <td><strong>${String(index + 1).padStart(2, "0")}</strong></td>
            <td><input class="cell-input description" name="description" value="${escapeHtml(row.description)}" placeholder="Ex.: Cartão de visita"></td>
            <td><select class="cell-select" name="productionType">${buildOptions(OPTIONS.businessCardProductions, row.productionType)}</select></td>
            <td><select class="cell-select" name="materialId">${buildBusinessCardMaterialOptions(row.productionType, row.materialId)}</select></td>
            <td><select class="cell-select" name="printMode">${buildBusinessCardPrintModeOptions(material, row.printMode)}</select></td>
            <td><select class="cell-select" name="quantity">${buildBusinessCardQuantityOptions(material, row.printMode, row.quantity, config)}</select></td>
            <td><span class="readonly-value subtle">${escapeHtml(row.packageLabel || "-")}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.baseTotal)}</span></td>
            <td><select class="cell-select" name="extraFinish">${buildOptions(OPTIONS.businessCardExtraFinish, row.extraFinish)}</select></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.extraFinishTotal || 0)}</span></td>
            <td><input class="cell-input" name="artCreationFee" type="number" min="0" step="0.01" value="${escapeHtml(row.artCreationFee ?? 0)}" placeholder="0,00"></td>
            <td><select class="cell-select" name="discountType">${buildOptions(["R$", "%"], row.discountType)}</select></td>
            <td><input class="cell-input" name="discountValue" type="number" min="0" step="0.01" value="${escapeHtml(row.discountValue ?? 0)}" placeholder="0,00"></td>
            <td><span class="readonly-value">${formatCurrency(row.total)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.unitValue)}</span></td>
          </tr>
        `;
      })
      .join("");

    businessCardWarningList.innerHTML = businessCardWorkbook.warnings.length
      ? businessCardWorkbook.warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning)}</div>`).join("")
      : `<div class="warning-item is-success">Sem alertas no momento. Escolha a quantidade na lista para usar somente os pacotes cadastrados.</div>`;
    setBusinessCardFeedback(
      businessCardWorkbook.activeRows.length > 0
        ? "Cartões de visitas atualizados com sucesso."
        : "Use esta aba para orçar vários modelos de cartões de visita no mesmo orçamento.",
      businessCardWorkbook.activeRows.length > 0 ? "success" : "neutral"
    );

    flyerRowsTableBody.innerHTML = flyerWorkbook.rows
      .map((row, index) => {
        const item = getFlyerSelection(row.catalogId, row.productionType);
        return `
          <tr class="${row.active ? "" : "is-empty"}" data-flyer-row-index="${index}">
            <td><strong>${String(index + 1).padStart(2, "0")}</strong></td>
            <td><input class="cell-input description" name="description" value="${escapeHtml(row.description)}" placeholder="Ex.: Folder promocional"></td>
            <td><select class="cell-select" name="productionType">${buildOptions(OPTIONS.flyerProductions, row.productionType)}</select></td>
            <td><select class="cell-select" name="catalogId">${buildFlyerCatalogOptions(row.productionType, row.catalogId)}</select></td>
            <td><span class="readonly-value subtle">${escapeHtml(row.size || item?.size || "-")}</span></td>
            <td><select class="cell-select" name="printMode">${buildFlyerPrintModeOptions(item, row.printMode)}</select></td>
            <td><select class="cell-select" name="quantity">${buildFlyerQuantityOptions(item, row.printMode, row.quantity, config)}</select></td>
            <td><select class="cell-select" name="foldType">${buildOptions(OPTIONS.flyerFolds, row.foldType)}</select></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.baseTotal)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.foldTotal)}</span></td>
            <td><input class="cell-input" name="artCreationFee" type="number" min="0" step="0.01" value="${escapeHtml(row.artCreationFee ?? 0)}" placeholder="0,00"></td>
            <td><select class="cell-select" name="discountType">${buildOptions(["R$", "%"], row.discountType)}</select></td>
            <td><input class="cell-input" name="discountValue" type="number" min="0" step="0.01" value="${escapeHtml(row.discountValue ?? 0)}" placeholder="0,00"></td>
            <td><span class="readonly-value">${formatCurrency(row.total)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.unitValue)}</span></td>
          </tr>
        `;
      })
      .join("");

    flyerWarningList.innerHTML = flyerWorkbook.warnings.length
      ? flyerWorkbook.warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning)}</div>`).join("")
      : `<div class="warning-item is-success">Sem alertas no momento. Escolha uma quantidade da tabela para fechar o valor.</div>`;
    setFlyerFeedback(
      flyerWorkbook.activeRows.length > 0
        ? "Panfletos e folders atualizados com sucesso."
        : "Use esta aba para orçar vários panfletos ou folders no mesmo orçamento.",
      flyerWorkbook.activeRows.length > 0 ? "success" : "neutral"
    );

    function renderBlockRows(tab, blockWorkbook, tableBody, warningList) {
      tableBody.innerHTML = blockWorkbook.rows
        .map((row, index) => `
          <tr class="${row.active ? "" : "is-empty"}" data-block-tab="${escapeHtml(tab)}" data-block-row-index="${index}">
            <td><strong>${String(index + 1).padStart(2, "0")}</strong></td>
            <td><input class="cell-input description" name="description" value="${escapeHtml(row.description)}" placeholder="Ex.: Bloco de pedido"></td>
            <td><select class="cell-select" name="format">${buildBlockFormatOptions(tab, row.format)}</select></td>
            <td><span class="readonly-value subtle">${escapeHtml(row.measure || "-")}</span></td>
            <td><select class="cell-select" name="vias">${buildBlockViasOptions(tab, row.format, row.vias)}</select></td>
            <td><select class="cell-select" name="quantity">${buildBlockQuantityOptions(tab, row.format, row.vias, row.quantity)}</select></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.baseTotal || 0)}</span></td>
            <td><input class="cell-input" name="artCreationFee" type="number" min="0" step="0.01" value="${escapeHtml(row.artCreationFee ?? 0)}" placeholder="0,00"></td>
            <td><select class="cell-select" name="discountType">${buildOptions(["R$", "%"], row.discountType)}</select></td>
            <td><input class="cell-input" name="discountValue" type="number" min="0" step="0.01" value="${escapeHtml(row.discountValue ?? 0)}" placeholder="0,00"></td>
            <td><span class="readonly-value">${formatCurrency(row.total || 0)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.unitValue || 0)}</span></td>
          </tr>
        `)
        .join("");

      warningList.innerHTML = blockWorkbook.warnings.length
        ? blockWorkbook.warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning)}</div>`).join("")
        : `<div class="warning-item is-success">Sem alertas no momento. Escolha uma quantidade da tabela para fechar o valor.</div>`;
      setBlockFeedback(
        tab,
        blockWorkbook.activeRows.length > 0
          ? `${BLOCK_TAB_LABELS[tab]} atualizados com sucesso.`
          : `Use esta aba para orçar ${BLOCK_TAB_LABELS[tab].toLowerCase()} no mesmo orçamento.`,
        blockWorkbook.activeRows.length > 0 ? "success" : "neutral"
      );
    }

    renderBlockRows("sulfite", blockSulfiteWorkbook, blockSulfiteRowsTableBody, blockSulfiteWarningList);
    renderBlockRows("autocopiativo", blockAutocopiativoWorkbook, blockAutocopiativoRowsTableBody, blockAutocopiativoWarningList);

    linearMeterRowsTableBody.innerHTML = linearMeterWorkbook.rows
      .map(
        (row, index) => `
          <tr class="${row.active ? "" : "is-empty"}" data-linear-meter-row-index="${index}">
            <td><strong>${String(index + 1).padStart(2, "0")}</strong></td>
            <td><select class="cell-select" name="productType">${buildLinearMeterProductOptions(row.productType, config)}</select></td>
            <td><select class="cell-select" name="variantType">${buildLinearMeterVariantOptions(getLinearMeterProduct(row.productType, config), row.variantType)}</select></td>
            <td><input class="cell-input description" name="description" value="${escapeHtml(row.description)}" placeholder="${escapeHtml(row.productLabel || "Ex.: DTF têxtil")}"></td>
            <td><span class="readonly-value subtle">${escapeHtml(row.fixedWidthLabel || "-")}</span></td>
            <td><input class="cell-input" name="widthCm" type="number" min="0" step="0.1" value="${row.widthCm > 0 ? escapeHtml(row.widthCm) : ""}" placeholder="0"></td>
            <td><input class="cell-input" name="heightCm" type="number" min="0" step="0.1" value="${row.heightCm > 0 ? escapeHtml(row.heightCm) : ""}" placeholder="0"></td>
            <td><input class="cell-input" name="quantity" type="number" min="0" step="1" value="${row.quantity > 0 ? escapeHtml(row.quantity) : ""}" placeholder="0"></td>
            <td><span class="readonly-value subtle">${row.columns > 0 ? `${row.columns} col. x ${row.rows} lin.${row.rotated ? " | girado" : ""}` : "-"}</span></td>
            <td>${row.productType === "magneto-automotivo"
              ? `<input class="cell-input" name="linearMeters" type="number" min="0" step="0.01" value="${row.linearMeters > 0 ? escapeHtml(row.linearMeters) : ""}" placeholder="Metros">`
              : `<span class="readonly-value subtle">${formatMeasure(row.linearMeters)} m</span>`}${row.groupId ? `<small>${formatMeasure(row.groupLinearMeters)} m no grupo</small>` : ""}</td>
            <td><span class="readonly-value subtle">${formatCurrency(row.baseTotal)}</span></td>
            <td><input class="cell-input" name="artCreationFee" type="number" min="0" step="0.01" value="${escapeHtml(row.artCreationFee ?? 0)}" placeholder="0,00"></td>
            <td><select class="cell-select" name="discountType">${buildOptions(["R$", "%"], row.discountType)}</select></td>
            <td><input class="cell-input" name="discountValue" type="number" min="0" step="0.01" value="${escapeHtml(row.discountValue ?? 0)}" placeholder="0,00"></td>
            <td><span class="readonly-value">${formatCurrency(row.total)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.unitValue)}</span></td>
          </tr>
        `
      )
      .join("");

    linearMeterLayouts.innerHTML = createLinearMeterLayoutsMarkup(linearMeterWorkbook.rows, linearMeterWorkbook.groupLayouts);

    linearMeterWarningList.innerHTML = linearMeterWorkbook.warnings.length
      ? linearMeterWorkbook.warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning)}</div>`).join("")
      : `<div class="warning-item is-success">Sem alertas no momento. Use esta aba para DTF têxtil, DTF UV, canvas, tecido e papéis por metro linear.</div>`;
    setLinearMeterFeedback(
      linearMeterWorkbook.activeRows.length > 0
        ? "Cálculo de metro linear atualizado com sucesso."
        : "Use esta aba para calcular materiais vendidos por metro linear.",
      linearMeterWorkbook.activeRows.length > 0 ? "success" : "neutral"
    );

    m2WarningList.innerHTML = m2Workbook.warnings.length
      ? m2Workbook.warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning)}</div>`).join("")
      : `<div class="warning-item is-success">Sem alertas no momento. Preencha as medidas e acabamentos para o app montar o valor final com segurança.</div>`;

    m2RowsTableBody.innerHTML = m2Workbook.rows
      .map(
        (row, index) => `
          <tr class="${row.active ? "" : "is-empty"}" data-m2-row-index="${index}">
            <td><strong>${String(index + 1).padStart(2, "0")}</strong></td>
            <td>
              <select class="cell-select" name="productId">
                ${m2Catalog.map((product) => `<option value="${escapeHtml(product.id)}"${product.id === row.productId ? " selected" : ""}>${escapeHtml(product.label)}</option>`).join("")}
              </select>
            </td>
            <td><select class="cell-select m2-media-select" name="mediaId">${buildM2MediaOptions(row.mediaId, config)}</select></td>
            <td>
              ${createM2FinishPickerMarkup(row, config)}
            </td>
            <td><input class="cell-input description" name="description" value="${escapeHtml(row.description)}" placeholder="${escapeHtml(getDefaultM2Description(row.productId) || row.productLabel)}"></td>
            <td>
              <select class="cell-select" name="measureUnit">
                <option value="cm"${row.measureUnit === "cm" ? " selected" : ""}>cm</option>
                <option value="m"${row.measureUnit === "m" ? " selected" : ""}>m</option>
              </select>
            </td>
            <td><input class="cell-input" name="widthMm" type="number" min="0" step="0.1" value="${row.widthMm > 0 ? escapeHtml(row.widthMm) : ""}" placeholder="0,0"></td>
            <td><input class="cell-input" name="heightMm" type="number" min="0" step="0.1" value="${row.heightMm > 0 ? escapeHtml(row.heightMm) : ""}" placeholder="0,0"></td>
            <td><input class="cell-input" name="quantity" type="number" min="0" step="1" value="${row.quantity > 0 ? escapeHtml(row.quantity) : ""}" placeholder="0"></td>
            <td><span class="readonly-value subtle">${formatAreaM2(row.areaM2)}</span></td>
            <td><span class="readonly-value subtle">${escapeHtml(row.tierLabel)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.tierValue)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.configuredFinishExtraTotal || 0)}</span></td>
            <td><input class="cell-input" name="extraCharge" type="number" min="0" step="0.01" value="${escapeHtml(row.extraCharge ?? 0)}" placeholder="0,00"></td>
            <td><input class="cell-input" name="artCreationFee" type="number" min="0" step="0.01" value="${escapeHtml(row.artCreationFee ?? 0)}" placeholder="0,00"></td>
            <td><select class="cell-select" name="discountType">${buildOptions(["R$", "%"], row.discountType)}</select></td>
            <td><input class="cell-input" name="discountValue" type="number" min="0" step="0.01" value="${escapeHtml(row.discountValue ?? 0)}" placeholder="0,00"></td>
            <td><span class="readonly-value">${formatCurrency(row.total)}</span></td>
          </tr>
        `
      )
      .join("");

    resinRowsTableBody.innerHTML = resinWorkbook.rows
      .map(
        (row, index) => `
          <tr class="${row.active ? "" : "is-empty"}" data-resin-row-index="${index}">
            <td><strong>${String(index + 1).padStart(2, "0")}</strong></td>
            <td><input class="cell-input description" name="description" value="${escapeHtml(row.description)}"></td>
            <td>
              <select class="cell-select" name="materialType">
                <option value="white"${row.materialType === "white" ? " selected" : ""}>Adesivo branco</option>
                <option value="transparent"${row.materialType === "transparent" ? " selected" : ""}>Adesivo transparente</option>
                <option value="holo-gold"${row.materialType === "holo-gold" ? " selected" : ""}>Adesivo holográfico dourado</option>
                <option value="holo-silver"${row.materialType === "holo-silver" ? " selected" : ""}>Adesivo holográfico prateado</option>
              </select>
            </td>
            <td><input class="cell-input" name="widthMm" type="number" min="0" step="0.01" value="${row.widthMm > 0 ? escapeHtml(row.widthMm / 10) : ""}" placeholder="0,0"></td>
            <td><input class="cell-input" name="heightMm" type="number" min="0" step="0.01" value="${row.heightMm > 0 ? escapeHtml(row.heightMm / 10) : ""}" placeholder="0,0"></td>
            <td><input class="cell-input" name="quantity" type="number" min="0" step="1" value="${row.quantity > 0 ? escapeHtml(row.quantity) : ""}" placeholder="0"></td>
            <td><span class="readonly-value subtle">${row.finalWidthMm > 0 && row.finalHeightMm > 0 ? `${formatResinMeasureCm(row.finalWidthMm)} x ${formatResinMeasureCm(row.finalHeightMm)} cm` : "-"}</span></td>
            <td><span class="readonly-value subtle">${escapeHtml(row.orientation || "-")}</span></td>
            <td><span class="readonly-value subtle">${formatInteger(row.piecesPerSheet || 0)}</span></td>
            <td><span class="readonly-value subtle">${formatInteger(row.sheetsNeeded || 0)}</span></td>
            <td><span class="readonly-value subtle">${formatInteger(row.producedQuantity || 0)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.sheetPrice || 0)}</span></td>
            <td><input class="cell-input" name="artCreationFee" type="number" min="0" step="0.01" value="${escapeHtml(row.artCreationFee ?? 0)}" placeholder="0,00"></td>
            <td><select class="cell-select" name="discountType">${buildOptions(["R$", "%"], row.discountType)}</select></td>
            <td><input class="cell-input" name="discountValue" type="number" min="0" step="0.01" value="${escapeHtml(row.discountValue ?? 0)}" placeholder="0,00"></td>
            <td><span class="readonly-value">${formatCurrency(row.total || 0)}</span></td>
            <td><span class="readonly-value subtle">${formatCurrency(row.unitValue || 0)}</span></td>
          </tr>
        `
      )
      .join("");

    resinWarningList.innerHTML = resinWorkbook.warnings.length
      ? resinWorkbook.warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning)}</div>`).join("")
      : `<div class="warning-item is-success">Sem alertas no momento. Você pode montar várias medidas de resinados no mesmo orçamento por aqui.</div>`;

    labelBudgetCardFields();

    const urgencyItems = collectQuoteUrgencyItems([workbook, colorWorkbook, credentialWorkbook, readyWorkbook, freeQuoteWorkbook, businessCardWorkbook, flyerWorkbook, blockSulfiteWorkbook, blockAutocopiativoWorkbook, linearMeterWorkbook, m2Workbook, resinWorkbook]);
    document.getElementById("quote-urgency-item-picker").hidden = state.quoteUrgency.scope !== "selected";
    document.getElementById("quote-urgency-item-list").innerHTML = urgencyItems.length
      ? urgencyItems.map((item, index) => `<label class="quote-urgency-item"><input type="checkbox" data-urgency-item-key="${escapeHtml(item.key)}" ${state.quoteUrgency.selectedItemKeys.includes(item.key) ? "checked" : ""}><span>Item ${index + 1}: ${escapeHtml(item.description)} <small>${formatCurrency(item.total)}</small></span></label>`).join("")
      : `<p class="panel-copy">Adicione itens ao orçamento para selecionar os serviços urgentes.</p>`;

    try {
      quotePreview.innerHTML = createQuoteHtml(
        state,
        workbook,
        colorWorkbook,
        credentialWorkbook,
        readyWorkbook,
        freeQuoteWorkbook,
        businessCardWorkbook,
        flyerWorkbook,
        blockSulfiteWorkbook,
        blockAutocopiativoWorkbook,
        linearMeterWorkbook,
        m2Workbook,
        resinWorkbook
      );
    } catch (error) {
      console.error("Falha ao montar a previa do orcamento.", error);
      quotePreview.innerHTML = `
        <div class="quote-empty-state">
          Nao foi possivel atualizar a previa do orcamento agora. Os calculos seguem disponiveis.
        </div>
      `;
    }
    restoreFocusAfterRender(focusBookmark);
    return { workbook, colorWorkbook, credentialWorkbook, readyWorkbook, freeQuoteWorkbook, businessCardWorkbook, flyerWorkbook, blockSulfiteWorkbook, blockAutocopiativoWorkbook, linearMeterWorkbook, m2Workbook, resinWorkbook };
  }

  function resetAllBudgetItems() {
    resetBudgetRowsToDefaults(state);
    state.editingQuoteId = "";
    selectedRowIds.clear();
    state.quoteUrgency.selectedItemKeys = [];
    persistLocalOnly();
    renderRowsAndSummary();
  }

  function resetLocalCalculationAreas() {
    resetBudgetRowsToDefaults(state);
    selectedRowIds.clear();
    persistLocalOnly();
  }

  function deleteBudgetItemFromQuote(source, index) {
    const removeFrom = (items, factory, minimumCount = INITIAL_BUDGET_ROWS) => {
      if (!Array.isArray(items) || index < 0 || index >= items.length) {
        return;
      }
      items.splice(index, 1);
      while (items.length < minimumCount) {
        items.push(factory(items.length));
      }
    };

    switch (source) {
      case "apostila":
        removeFrom(state.rows, createDefaultRow);
        break;
      case "color":
        removeFrom(state.colorPrintItems, createDefaultColorPrintRow);
        break;
      case "credential":
        removeFrom(state.credentialItems, createDefaultCredentialRow);
        break;
      case "ready":
        removeFrom(state.readyProductItems, createDefaultReadyProductRow);
        break;
      case "freeQuote":
        removeFrom(state.freeQuoteItems, createDefaultFreeQuoteRow);
        break;
      case "businessCard":
        removeFrom(state.businessCardItems, createDefaultBusinessCardRow);
        break;
      case "flyer":
        removeFrom(state.flyerItems, createDefaultFlyerRow);
        break;
      case "blockSulfite":
        removeFrom(state.blockItems.sulfite, (rowIndex) => createDefaultBlockRow(rowIndex, "sulfite"));
        break;
      case "blockAutocopiativo":
        removeFrom(state.blockItems.autocopiativo, (rowIndex) => createDefaultBlockRow(rowIndex, "autocopiativo"));
        break;
      case "linearMeter":
        removeFrom(state.linearMeterItems, createDefaultLinearMeterRow);
        break;
      case "m2":
        removeFrom(state.m2Items, createDefaultM2Row);
        break;
      case "resin":
        removeFrom(state.resinItems, createDefaultResinRow);
        break;
      default:
        return;
    }

    persistLocalOnly();
    renderRowsAndSummary();
  }

  function closeM2FinishPopover() {
    const existing = document.getElementById("m2-finish-popover");
    if (existing) {
      existing.remove();
    }
  }

  function closeColorFinishPopover() {
    const existing = document.getElementById("color-finish-popover");
    if (existing) {
      existing.remove();
    }
  }

  function closeCredentialLanyardPopover() {
    const existing = document.getElementById("credential-lanyard-popover");
    if (existing) {
      existing.remove();
    }
  }

  function closeBusinessCardQuantityPopover() {
    const existing = document.getElementById("business-card-quantity-popover");
    if (existing) {
      existing.remove();
    }
  }

  function openBusinessCardQuantityPopover(rowIndex, anchor) {
    const row = state.businessCardItems[rowIndex];
    if (!row || !anchor) {
      return;
    }

    closeBusinessCardQuantityPopover();

    const material = getBusinessCardMaterial(row.materialId, row.productionType);
    const printMode = getBusinessCardValidPrintMode(material, row.printMode);
    const options = getBusinessCardQuantityOptions(material, printMode, config);
    const selectedQuantity = toWholeNumber(row.quantity);
    const popover = document.createElement("div");
    popover.id = "business-card-quantity-popover";
    popover.className = "finish-popover";
    popover.innerHTML = `
      <div class="finish-popover-header">
        <div class="finish-popover-title">
          <strong>Quantidade de cartões</strong>
          <span>${escapeHtml(row.productionType)} | ${escapeHtml(material?.label || "")} | ${escapeHtml(printMode)}</span>
        </div>
        <button type="button" class="button finish-popover-close" data-business-card-quantity-close>Fechar</button>
      </div>
      <div class="finish-popover-list">
        ${options.length ? options.map((tier) => `
          <label class="finish-picker-option">
            <input type="radio" name="business-card-quantity-option" value="${escapeHtml(tier.quantity)}"${selectedQuantity === tier.quantity ? " checked" : ""} data-business-card-quantity-option>
            <span class="finish-option-copy">
              <span class="finish-option-label">${formatInteger(tier.quantity)} cartões</span>
              <small>${formatCurrency(tier.total)}</small>
            </span>
          </label>
        `).join("") : `<div class="empty-state"><strong>Sem tabela para esta combinação</strong><span>Troque o papel/acabamento ou o modo de impressão.</span></div>`}
      </div>
    `;

    document.body.appendChild(popover);
    const rect = anchor.getBoundingClientRect();
    popover.style.top = `${window.scrollY + rect.bottom + 8}px`;
    popover.style.left = `${Math.min(window.scrollX + rect.left, window.scrollX + window.innerWidth - popover.offsetWidth - 16)}px`;

    popover.addEventListener("change", (event) => {
      const option = event.target.closest("[data-business-card-quantity-option]");
      if (!option) {
        return;
      }
      row.quantity = toWholeNumber(option.value);
      persistLocalOnly();
      closeBusinessCardQuantityPopover();
      renderRowsAndSummary();
    });

    popover.addEventListener("click", (event) => {
      if (event.target.closest("[data-business-card-quantity-close]")) {
        closeBusinessCardQuantityPopover();
      }
    });
  }

  function openColorFinishPopover(rowIndex, anchor) {
    const row = state.colorPrintItems[rowIndex];
    if (!row || !anchor) {
      return;
    }

    closeColorFinishPopover();

    const selectedCount = getColorFinishSelectionCount(row);
    const specialCutAvailable = Boolean(getSpecialCutPaper(row.paperType));
    const activeTotal = (row.finalCutPrice || 0) + (row.colorExtrasTotal || 0);
    const popover = document.createElement("div");
    popover.id = "color-finish-popover";
    popover.className = "finish-popover";
    popover.innerHTML = `
      <div class="finish-popover-header">
        <div class="finish-popover-title">
          <strong>Acabamentos</strong>
          <span>Ajuste corte, furo e dobra desta linha.</span>
        </div>
        <button type="button" class="button finish-popover-close" data-color-finish-close>Fechar</button>
      </div>
      <label class="finish-picker-option is-none finish-popover-empty">
        <input type="radio" name="color-finish-none" value="none"${selectedCount === 0 ? " checked" : ""} data-color-finish-none>
        <div class="finish-picker-option-body">
          <div class="finish-option-copy">
            <span class="finish-option-label">Sem acabamento</span>
            <small>Use esta opção quando o item não tiver corte adicional, furo ou dobra.</small>
          </div>
        </div>
      </label>
      <div class="finish-popover-list">
        <label class="finish-picker-option">
          <input type="checkbox" value="special-cut"${row.specialCut ? " checked" : ""}${specialCutAvailable ? "" : " disabled"} data-color-finish-field="specialCut">
          <div class="finish-picker-option-body"><div class="finish-option-copy">
            <span class="finish-option-label">Corte especial em máquina</span>
            <small>${specialCutAvailable ? `Impressão e corte pela tabela de ${escapeHtml(getSpecialCutPaper(row.paperType).size)}.${SPECIAL_CUT_ONLY_PAPERS.includes(row.paperType) ? " Este adesivo ainda não tem preço para imprimir o verso." : " Frente e verso acrescenta a impressão comum do verso."}` : "Disponível para os papéis e adesivos da tabela de corte especial."}</small>
          </div></div>
        </label>
        <label class="finish-picker-option">
          <input type="checkbox" value="cut"${row.cutPriceOverride !== "" ? " checked" : ""}${row.specialCut ? " disabled" : ""} data-color-finish-card>
          <div class="finish-picker-option-body">
            <div class="finish-option-copy">
              <span class="finish-option-label">Corte</span>
              <small>Valor sugerido pela tabela: ${escapeHtml(formatCurrency(row.suggestedCutPrice || 0))}</small>
            </div>
            <div class="finish-eyelet-settings">
              <span>Valor final</span>
              <input type="number" min="0" step="0.01" value="${row.cutPriceOverride === "" ? "" : escapeHtml(row.cutPriceOverride)}" placeholder="${row.suggestedCutPrice > 0 ? row.suggestedCutPrice.toFixed(2) : "0.00"}"${row.specialCut ? " disabled" : ""} data-color-finish-field="cutPriceOverride">
              <span>R$</span>
            </div>
          </div>
        </label>
        <label class="finish-picker-option">
          <input type="checkbox" value="hole"${row.holeOption && row.holeOption !== "Sem furo" ? " checked" : ""} data-color-finish-card>
          <div class="finish-picker-option-body">
            <div class="finish-option-copy">
              <span class="finish-option-label">Furo</span>
              <small>Aplicado pela quantidade desta linha.</small>
            </div>
            <div class="finish-eyelet-settings">
              <span>Tipo</span>
              <select class="cell-select" data-color-finish-field="holeOption">
                ${buildOptions(COLOR_EXTRA_OPTIONS.holes, row.holeOption || "Sem furo")}
              </select>
            </div>
          </div>
        </label>
        <label class="finish-picker-option">
          <input type="checkbox" value="fold"${row.foldOption !== "Sem dobra" ? " checked" : ""} data-color-finish-card>
          <div class="finish-picker-option-body">
            <div class="finish-option-copy">
              <span class="finish-option-label">Dobra</span>
              <small>Aplicado pela quantidade desta linha.</small>
            </div>
            <div class="finish-eyelet-settings">
              <span>Tipo</span>
              <select class="cell-select" data-color-finish-field="foldOption">
                ${buildOptions(COLOR_EXTRA_OPTIONS.folds, row.foldOption || "Sem dobra")}
              </select>
            </div>
          </div>
        </label>
      </div>
      <div class="finish-popover-footer">
        <span class="finish-popover-summary">${escapeHtml(selectedCount ? `${selectedCount} acabamento(s) ativo(s) | ${row.specialCut ? "Corte especial incluído na impressão" : formatCurrency(activeTotal)}` : "Nenhum acabamento selecionado")}</span>
        <button type="button" class="button finish-popover-clear" data-color-finish-clear>Limpar seleção</button>
      </div>
    `;

    document.body.appendChild(popover);
    const rect = anchor.getBoundingClientRect();
    popover.style.position = "fixed";
    popover.style.visibility = "hidden";
    popover.style.top = "12px";
    popover.style.left = "12px";
    const popoverRect = popover.getBoundingClientRect();
    const spacing = 12;
    const fitsBelow = rect.bottom + spacing + popoverRect.height <= window.innerHeight - spacing;
    const top = fitsBelow
      ? rect.bottom + spacing
      : Math.max(spacing, rect.top - popoverRect.height - spacing);
    const left = Math.min(
      Math.max(spacing, rect.left),
      Math.max(spacing, window.innerWidth - popoverRect.width - spacing)
    );
    popover.style.top = `${top}px`;
    popover.style.left = `${left}px`;
    popover.style.visibility = "visible";

    const updateRowFromPopover = () => {
      const cutInput = popover.querySelector('[data-color-finish-field="cutPriceOverride"]');
      const specialCutInput = popover.querySelector('[data-color-finish-field="specialCut"]');
      const holeSelect = popover.querySelector('[data-color-finish-field="holeOption"]');
      const foldSelect = popover.querySelector('[data-color-finish-field="foldOption"]');

      if (cutInput instanceof HTMLInputElement) {
        row.cutPriceOverride = cutInput.value === "" ? "" : toMoneyNumber(cutInput.value);
      }
      if (specialCutInput instanceof HTMLInputElement) {
        row.specialCut = specialCutAvailable && specialCutInput.checked;
      }
      if (holeSelect instanceof HTMLSelectElement) {
        row.holeOption = holeSelect.value || "Sem furo";
      }
      if (foldSelect instanceof HTMLSelectElement) {
        row.foldOption = foldSelect.value || "Sem dobra";
      }

      normalizeColorPrintRowBySize(row);
      persist();
      renderRowsAndSummary();
    };

    popover.addEventListener("change", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }

      if (target.closest("[data-color-finish-none]")) {
        row.cutPriceOverride = "";
        row.specialCut = false;
        row.holeOption = "Sem furo";
        row.foldOption = "Sem dobra";
        normalizeColorPrintRowBySize(row);
        persist();
        renderRowsAndSummary();
        closeColorFinishPopover();
        return;
      }

      updateRowFromPopover();
      if (target.closest('[data-color-finish-field="specialCut"]')) closeColorFinishPopover();
    });

    popover.addEventListener("click", (event) => {
      if (event.target.closest("[data-color-finish-close]")) {
        closeColorFinishPopover();
        return;
      }
      if (event.target.closest("[data-color-finish-clear]")) {
        row.cutPriceOverride = "";
        row.specialCut = false;
        row.holeOption = "Sem furo";
        row.foldOption = "Sem dobra";
        normalizeColorPrintRowBySize(row);
        persist();
        renderRowsAndSummary();
        closeColorFinishPopover();
      }
    });
  }

  function openCredentialLanyardPopover(rowIndex, anchor) {
    const row = state.credentialItems[rowIndex];
    if (!row || !anchor) {
      return;
    }

    closeCredentialLanyardPopover();

    const quantity = toWholeNumber(row.quantity);
    const options = getCredentialLanyardOptions(config, quantity);
    const selected = getCredentialLanyardSelection(config, row.lanyardType, quantity);
    const popover = document.createElement("div");
    popover.id = "credential-lanyard-popover";
    popover.className = "finish-popover";
    popover.innerHTML = `
      <div class="finish-popover-header">
        <div class="finish-popover-title">
          <strong>Cordão da credencial</strong>
          <span>Escolha o modelo que será somado automaticamente ao valor desta linha.</span>
        </div>
        <button type="button" class="button finish-popover-close" data-credential-lanyard-close>Fechar</button>
      </div>
      <div class="finish-popover-list">
        ${options.map((option) => `
          <label class="finish-picker-option${option.id === "none" ? " is-none" : ""}">
            <input type="radio" name="credential-lanyard-option" value="${escapeHtml(option.id)}"${selected.id === option.id ? " checked" : ""} data-credential-lanyard-option>
            <div class="finish-picker-option-body">
              <div class="finish-option-copy">
                <span class="finish-option-label">${escapeHtml(option.label)}</span>
                <small>${escapeHtml(option.hint)}</small>
              </div>
            </div>
          </label>
        `).join("")}
      </div>
      <div class="finish-popover-footer">
        <span class="finish-popover-summary">${quantity > 0 ? `${formatInteger(quantity)} un na linha` : "Defina a quantidade para calcular a faixa certa"}</span>
        <button type="button" class="button finish-popover-clear" data-credential-lanyard-clear>Sem cordão</button>
      </div>
    `;

    document.body.appendChild(popover);

    const rect = anchor.getBoundingClientRect();
    popover.style.position = "fixed";
    popover.style.visibility = "hidden";
    popover.style.top = "12px";
    popover.style.left = "12px";
    const popoverRect = popover.getBoundingClientRect();
    const spacing = 12;
    const fitsBelow = rect.bottom + spacing + popoverRect.height <= window.innerHeight - spacing;
    const top = fitsBelow
      ? rect.bottom + spacing
      : Math.max(spacing, rect.top - popoverRect.height - spacing);
    const left = Math.min(
      Math.max(spacing, rect.left),
      Math.max(spacing, window.innerWidth - popoverRect.width - spacing)
    );
    popover.style.position = "fixed";
    popover.style.top = `${top}px`;
    popover.style.left = `${left}px`;
    popover.style.visibility = "visible";
    popover.dataset.rowIndex = String(rowIndex);

    popover.addEventListener("change", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement) || target.type !== "radio") {
        return;
      }
      row.lanyardType = target.value || "none";
      persistLocalOnly();
      renderRowsAndSummary();
      closeCredentialLanyardPopover();
    });

    popover.addEventListener("click", (event) => {
      if (event.target.closest("[data-credential-lanyard-close]")) {
        closeCredentialLanyardPopover();
        return;
      }
      if (event.target.closest("[data-credential-lanyard-clear]")) {
        row.lanyardType = "none";
        persistLocalOnly();
        renderRowsAndSummary();
        closeCredentialLanyardPopover();
      }
    });
  }

  function openM2FinishPopover(rowIndex, anchor) {
    const row = state.m2Items[rowIndex];
    if (!row || !anchor) {
      return;
    }

    closeM2FinishPopover();

    const finishes = Array.isArray(config.m2Finishes) ? config.m2Finishes : [];
    const selectedIds = Array.isArray(row.finishIds) ? row.finishIds : [];
    const selectedLabels = selectedIds
      .map((finishId) => finishes.find((finish) => finish.id === finishId)?.label)
      .filter(Boolean);
    const popover = document.createElement("div");
    popover.id = "m2-finish-popover";
    popover.className = "finish-popover";
    popover.innerHTML = `
      <div class="finish-popover-header">
        <div class="finish-popover-title">
          <strong>Acabamentos</strong>
          <span>Selecione um ou mais opcionais para este item.</span>
        </div>
        <button type="button" class="button finish-popover-close" data-finish-popover-close>Fechar</button>
      </div>
      <label class="finish-picker-option is-none finish-popover-empty">
        <input type="radio" name="m2-finish-none" value="none"${selectedIds.length === 0 ? " checked" : ""} data-finish-popover-option>
        <div class="finish-picker-option-body">
          <div class="finish-option-copy">
            <span class="finish-option-label">Sem acabamento</span>
            <small>Use esta opção quando o item não tiver nenhum adicional de produção.</small>
          </div>
        </div>
      </label>
      <div class="finish-popover-list">
        ${finishes.map((finish) => {
          const checked = selectedIds.includes(finish.id);
          const isEyelet = finish.type === "eyelet";
          const overrideValue = row.finishOverrides?.[finish.id];
          const finishHint = isEyelet
            ? "Calculado pela quantidade de ilhós, com espaçamento automático ou quantidade manual."
            : finish.type === "perimeter"
              ? "Calculado pelo perímetro total da peça."
              : "Calculado pela área total em m².";
          return `
          <label class="finish-picker-option">
            <input type="checkbox" value="${escapeHtml(finish.id)}"${checked ? " checked" : ""} data-finish-popover-option data-finish-id="${escapeHtml(finish.id)}">
            <div class="finish-picker-option-body">
              <div class="finish-option-copy">
                <span class="finish-option-label">${escapeHtml(finish.label)}</span>
                <small>${escapeHtml(finishHint)}</small>
              </div>
              ${isEyelet ? `
                <div class="finish-eyelet-settings"${checked ? "" : " hidden"}>
                  <span>Espaçamento</span>
                  <input type="number" min="1" step="1" value="${escapeHtml(finish.spacingCm || 20)}" data-finish-spacing-id="${escapeHtml(finish.id)}">
                  <span>cm</span>
                </div>
                <div class="finish-eyelet-settings"${checked ? "" : " hidden"}>
                  <span>Qtd. manual</span>
                  <input type="number" min="0" step="1" value="${overrideValue > 0 ? escapeHtml(overrideValue) : ""}" placeholder="Auto" data-finish-override-id="${escapeHtml(finish.id)}">
                  <span>ilhós</span>
                </div>
              ` : ""}
            </div>
          </label>
        `;}).join("")}
      </div>
      <div class="finish-popover-footer">
        <span class="finish-popover-summary">${escapeHtml(selectedLabels.length ? `${selectedLabels.length} selecionado(s)` : "Nenhum acabamento selecionado")}</span>
        <button type="button" class="button finish-popover-clear" data-finish-popover-clear>Limpar seleção</button>
      </div>
    `;

    document.body.appendChild(popover);

    const rect = anchor.getBoundingClientRect();
    popover.style.position = "fixed";
    popover.style.visibility = "hidden";
    popover.style.top = "12px";
    popover.style.left = "12px";
    const popoverRect = popover.getBoundingClientRect();
    const spacing = 12;
    const fitsBelow = rect.bottom + spacing + popoverRect.height <= window.innerHeight - spacing;
    const top = fitsBelow
      ? rect.bottom + spacing
      : Math.max(spacing, rect.top - popoverRect.height - spacing);
    const left = Math.min(
      Math.max(spacing, rect.left),
      Math.max(spacing, window.innerWidth - popoverRect.width - spacing)
    );
    popover.style.position = "fixed";
    popover.style.top = `${top}px`;
    popover.style.left = `${left}px`;
    popover.style.visibility = "visible";
    popover.dataset.rowIndex = String(rowIndex);

    const syncSelection = () => {
      const checked = Array.from(popover.querySelectorAll('input[type="checkbox"][data-finish-popover-option]:checked')).map((input) => input.value);
      row.finishIds = checked;
      persist();
      renderRowsAndSummary();
    };

    popover.addEventListener("change", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLInputElement)) {
        return;
      }

      if (target.type === "radio" && target.value === "none") {
        row.finishIds = [];
        persist();
        renderRowsAndSummary();
        closeM2FinishPopover();
        return;
      }

      if (target.type === "checkbox") {
        const noneRadio = popover.querySelector('input[type="radio"][value="none"]');
        if (noneRadio) {
          noneRadio.checked = false;
        }
        const rowLabel = target.closest(".finish-picker-option");
        rowLabel?.querySelectorAll(".finish-eyelet-settings").forEach((item) => {
          item.hidden = !target.checked;
        });
        const hasAny = Array.from(popover.querySelectorAll('input[type="checkbox"][data-finish-popover-option]')).some((input) => input.checked);
        if (!hasAny && noneRadio) {
          noneRadio.checked = true;
        }
        syncSelection();
        return;
      }

      if (target.type === "number" && target.dataset.finishSpacingId) {
        const finish = config.m2Finishes.find((item) => item.id === target.dataset.finishSpacingId);
        if (finish) {
          finish.spacingCm = toWholeNumber(target.value);
          persist();
          renderRowsAndSummary();
        }
        return;
      }

      if (target.type === "number" && target.dataset.finishOverrideId) {
        const finishId = target.dataset.finishOverrideId;
        if (!row.finishOverrides || typeof row.finishOverrides !== "object") {
          row.finishOverrides = {};
        }
        const rawValue = String(target.value || "").trim();
        if (!rawValue) {
          delete row.finishOverrides[finishId];
        } else {
          const overrideValue = toWholeNumber(rawValue);
          if (overrideValue > 0) {
            row.finishOverrides[finishId] = overrideValue;
          } else {
            delete row.finishOverrides[finishId];
          }
        }
        persist();
        renderRowsAndSummary();
      }
    });

    popover.addEventListener("click", (event) => {
      if (event.target.closest("[data-finish-popover-close]")) {
        closeM2FinishPopover();
        return;
      }

      if (event.target.closest("[data-finish-popover-clear]")) {
        row.finishIds = [];
        persist();
        renderRowsAndSummary();
        closeM2FinishPopover();
      }
    });
  }

  function renderAll() {
    const focusBookmark = focusBookmarkForRender();
    renderingAll = true;
    try {
      const sections = [
        renderPresetControls,
        renderClientFields,
        renderConfig,
        renderClientsTab,
        renderTeamTab,
        renderHistoryTab,
        renderServiceOrdersTab,
        renderQuoteClientHistory,
      ];

      for (const renderSection of sections) {
        try {
          renderSection();
        } catch (error) {
          console.warn("Falha ao atualizar uma area do GrafiCalc.", error);
        }
      }

      try {
        const rendered = renderRowsAndSummary();
        saveSessionFlag(SESSION_KEYS.renderRecovery, false);
        return rendered;
      } catch (error) {
        console.error("Falha ao atualizar as linhas de orcamento.", error);
        if (!loadSessionFlag(SESSION_KEYS.renderRecovery)) {
          saveSessionFlag(SESSION_KEYS.renderRecovery, true);
          try {
            resetLocalCalculationAreas();
            const recovered = renderRowsAndSummary();
            setSyncStatus("Encontramos dados antigos nesta máquina e restauramos as linhas locais automaticamente.", "warning");
            return recovered;
          } catch (recoveryError) {
            console.error("Falha ao recuperar as linhas locais desta máquina.", recoveryError);
          }
        }
        setSyncStatus("Algumas linhas nao puderam ser exibidas. Atualize a pagina; se continuar, chame o Codi.", "error");
        return null;
      }
    } finally {
      renderingAll = false;
      restoreFocusAfterRender(focusBookmark);
    }
  }

  function updatePreset(name, value) {
    state.presets[name] = name === "pagesPerSheet" ? toWholeNumber(value) : value;
    state.presets.size = getValidApostilaSize(state.presets.printType, state.presets.size, state.presets.productType);
    state.presets.innerPaper = getValidApostilaInnerPaper(state.presets.innerPaper);
    persist();
    renderPresetControls();
  }

  function applyPreset(scope) {
    state.rows.forEach((row) => {
      if (scope === "active" && !isRowActive(row)) {
        return;
      }
      applyPresetToRow(row, state.presets);
    });
    persist();
    renderRowsAndSummary();
  }

  function applyPresetForSelectedGroup() {
    const groupName = document.getElementById("preset-group-select").value;
    const changed = applyPresetToGroup(state.rows, state.presets, groupName);
    if (!changed) {
      setMainFeedback("Selecione um grupo com linhas de apostila para aplicar as configurações.", "warning");
      return;
    }
    persist();
    renderRowsAndSummary();
    setMainFeedback(`Configurações aplicadas às ${changed} linha(s) do grupo ${groupName}.`, "success");
  }

  async function importPdfFiles(fileList) {
    const files = [...fileList].filter((file) => file.name.toLowerCase().endsWith(".pdf"));
    if (files.length === 0) {
      setMainFeedback("Nenhum PDF válido foi selecionado. Escolha um ou mais arquivos em PDF para preencher as linhas automaticamente.", "warning");
      return;
    }

    const firstFreeIndex = state.rows.findIndex((row) => !isRowActive(row));
    const startIndex = firstFreeIndex === -1 ? state.rows.length : firstFreeIndex;
    ensureRowCount(state, startIndex + files.length);

  let imported = 0;
    let failedFiles = 0;
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      const row = state.rows[startIndex + index];
      applyPresetToRow(row, state.presets);
      row.description = file.name.replace(/\.pdf$/i, "");
      row.quantity = 1;
      row.colorPages = 0;
      row.pages = 0;

      try {
        const pages = await countPdfPages(file);
        row.pages = pages || 0;
      } catch (error) {
        failedFiles += 1;
        console.warn(`Nao foi possivel ler a quantidade de paginas do arquivo "${file.name}".`, error);
      }

      imported += 1;
    }

    persist();
    renderRowsAndSummary();
    if (failedFiles > 0) {
      setMainFeedback(`${imported} PDF(s) importado(s). ${failedFiles} arquivo(s) vieram sem a contagem automática de páginas, mas o nome foi mantido para você ajustar na linha.`, "warning");
      return;
    }

      setMainFeedback(`${imported} PDF(s) importado(s) com sucesso. Se a contagem de páginas de algum arquivo vier diferente, você pode corrigir direto na linha.`, "success");
  }

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      if (button.dataset.tabTarget === "os") {
        clearServiceOrderFilters();
        renderServiceOrdersTab();
      }
      selectTab(button.dataset.tabTarget);
    });
  });

  document.getElementById("import-button").addEventListener("click", () => {
    document.getElementById("pdf-input").click();
  });

  document.getElementById("pdf-input").addEventListener("change", async (event) => {
    if (event.target.files?.length) {
      await importPdfFiles(event.target.files);
      event.target.value = "";
    }
  });

  document.getElementById("add-row-button").addEventListener("click", () => {
    state.rows.push(createDefaultRow(state.rows.length));
    persist();
    renderRowsAndSummary();
  });

  document.getElementById("add-color-row-button").addEventListener("click", () => {
    state.colorPrintItems.push(createDefaultColorPrintRow(state.colorPrintItems.length));
    persist();
    renderRowsAndSummary();
  });

  document.getElementById("add-credential-row-button").addEventListener("click", () => {
    state.credentialItems.push(createDefaultCredentialRow(state.credentialItems.length));
    persistLocalOnly();
    renderRowsAndSummary();
  });

  document.getElementById("add-ready-row-button").addEventListener("click", () => {
    state.readyProductItems.push(createDefaultReadyProductRow(state.readyProductItems.length));
    persistLocalOnly();
    renderRowsAndSummary();
  });

  document.getElementById("add-business-card-row-button").addEventListener("click", () => {
    state.businessCardItems.push(createDefaultBusinessCardRow(state.businessCardItems.length));
    persistLocalOnly();
    renderRowsAndSummary();
  });

  document.getElementById("add-flyer-row-button").addEventListener("click", () => {
    state.flyerItems.push(createDefaultFlyerRow(state.flyerItems.length));
    persistLocalOnly();
    renderRowsAndSummary();
  });

  document.getElementById("add-block-sulfite-row-button").addEventListener("click", () => {
    state.blockItems.sulfite.push(createDefaultBlockRow(state.blockItems.sulfite.length, "sulfite"));
    persist();
    renderRowsAndSummary();
  });

  document.getElementById("add-block-autocopiativo-row-button").addEventListener("click", () => {
    state.blockItems.autocopiativo.push(createDefaultBlockRow(state.blockItems.autocopiativo.length, "autocopiativo"));
    persist();
    renderRowsAndSummary();
  });

  document.getElementById("add-m2-row-button").addEventListener("click", () => {
    state.m2Items.push(createDefaultM2Row(state.m2Items.length));
    persist();
    renderRowsAndSummary();
  });

  document.getElementById("add-resin-row-button").addEventListener("click", () => {
    state.resinItems.push(createDefaultResinRow(state.resinItems.length));
    persistLocalOnly();
    renderRowsAndSummary();
  });

  document.getElementById("clear-all-button").addEventListener("click", async () => {
    if (!(await confirmAppAction({
      kicker: "Limpeza",
      title: "Limpar linhas de apostila",
      message: "Deseja realmente limpar todas as linhas da aba de cálculo de apostila?",
      confirmLabel: "Limpar",
      danger: true,
    }))) {
      setMainFeedback("A limpeza das linhas de apostila foi cancelada.", "warning");
      return;
    }
    selectedRowIds.clear();
    state.rows = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultRow(index));
    persist();
    renderRowsAndSummary();
    setMainFeedback("As linhas de cálculo de apostila foram limpas.", "warning");
  });

  document.getElementById("clear-color-rows-button").addEventListener("click", async () => {
    if (!(await confirmAppAction({
      kicker: "Limpeza",
      title: "Limpar impressos coloridos",
      message: "Deseja realmente limpar todas as linhas da aba de impressos coloridos?",
      confirmLabel: "Limpar",
      danger: true,
    }))) {
      setColorFeedback("A limpeza dos impressos coloridos foi cancelada.", "warning");
      return;
    }
    state.colorPrintItems = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultColorPrintRow(index));
    persist();
    renderRowsAndSummary();
    setColorFeedback("As linhas de impressos coloridos foram limpas.", "warning");
  });

  document.getElementById("clear-credential-rows-button").addEventListener("click", async () => {
    if (!(await confirmAppAction({
      kicker: "Limpeza",
      title: "Limpar credenciais",
      message: "Deseja realmente limpar todas as linhas da aba de credenciais?",
      confirmLabel: "Limpar",
      danger: true,
    }))) {
      setCredentialFeedback("A limpeza das credenciais foi cancelada.", "warning");
      return;
    }
    state.credentialItems = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultCredentialRow(index));
    persistLocalOnly();
    renderRowsAndSummary();
    setCredentialFeedback("As linhas de credenciais foram limpas.", "warning");
  });

  document.getElementById("clear-ready-rows-button").addEventListener("click", async () => {
    if (!(await confirmAppAction({
      kicker: "Limpeza",
      title: "Limpar produtos prontos",
      message: "Deseja realmente limpar todas as linhas da aba de produtos prontos?",
      confirmLabel: "Limpar",
      danger: true,
    }))) {
      setReadyFeedback("A limpeza dos produtos prontos foi cancelada.", "warning");
      return;
    }
    state.readyProductItems = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultReadyProductRow(index));
    persistLocalOnly();
    renderRowsAndSummary();
    setReadyFeedback("As linhas de produtos prontos foram limpas.", "warning");
  });

  document.getElementById("clear-business-card-rows-button").addEventListener("click", async () => {
    if (!(await confirmAppAction({
      kicker: "Limpeza",
      title: "Limpar cartões de visitas",
      message: "Deseja realmente limpar todas as linhas da aba de cartões de visitas?",
      confirmLabel: "Limpar",
      danger: true,
    }))) {
      setBusinessCardFeedback("A limpeza dos cartões foi cancelada.", "warning");
      return;
    }
    state.businessCardItems = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultBusinessCardRow(index));
    persistLocalOnly();
    renderRowsAndSummary();
    setBusinessCardFeedback("As linhas de cartões de visitas foram limpas.", "warning");
  });

  document.getElementById("clear-flyer-rows-button").addEventListener("click", async () => {
    if (!(await confirmAppAction({
      kicker: "Limpeza",
      title: "Limpar panfletos e folders",
      message: "Deseja realmente limpar todas as linhas da aba de panfletos e folders?",
      confirmLabel: "Limpar",
      danger: true,
    }))) {
      setFlyerFeedback("A limpeza dos panfletos e folders foi cancelada.", "warning");
      return;
    }
    state.flyerItems = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultFlyerRow(index));
    persistLocalOnly();
    renderRowsAndSummary();
    setFlyerFeedback("As linhas de panfletos e folders foram limpas.", "warning");
  });

  document.getElementById("clear-block-sulfite-rows-button").addEventListener("click", async () => {
    if (!(await confirmAppAction({
      kicker: "Limpeza",
      title: "Limpar blocos sulfite",
      message: "Deseja realmente limpar todas as linhas da aba de blocos sulfite?",
      confirmLabel: "Limpar",
      danger: true,
    }))) {
      setBlockFeedback("sulfite", "A limpeza dos blocos sulfite foi cancelada.", "warning");
      return;
    }
    state.blockItems.sulfite = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultBlockRow(index, "sulfite"));
    persist();
    renderRowsAndSummary();
    setBlockFeedback("sulfite", "As linhas de blocos sulfite foram limpas.", "warning");
  });

  document.getElementById("clear-block-autocopiativo-rows-button").addEventListener("click", async () => {
    if (!(await confirmAppAction({
      kicker: "Limpeza",
      title: "Limpar blocos autocopiativos",
      message: "Deseja realmente limpar todas as linhas da aba de blocos autocopiativos?",
      confirmLabel: "Limpar",
      danger: true,
    }))) {
      setBlockFeedback("autocopiativo", "A limpeza dos blocos autocopiativos foi cancelada.", "warning");
      return;
    }
    state.blockItems.autocopiativo = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultBlockRow(index, "autocopiativo"));
    persist();
    renderRowsAndSummary();
    setBlockFeedback("autocopiativo", "As linhas de blocos autocopiativos foram limpas.", "warning");
  });

  document.getElementById("clear-m2-rows-button").addEventListener("click", async () => {
    if (!(await confirmAppAction({
      kicker: "Limpeza",
      title: "Limpar cálculo de m²",
      message: "Deseja realmente limpar todas as linhas da aba de cálculo de m²?",
      confirmLabel: "Limpar",
      danger: true,
    }))) {
      setConfigStatus("Limpeza cancelada.", "warning");
      return;
    }
    state.m2Items = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultM2Row(index));
    persist();
    renderRowsAndSummary();
    setConfigStatus("Linhas de cálculo de m² limpas.", "warning");
  });

  document.getElementById("clear-resin-rows-button").addEventListener("click", async () => {
    if (!(await confirmAppAction({
      kicker: "Limpeza",
      title: "Limpar resinados",
      message: "Deseja realmente limpar todas as linhas da aba de resinados?",
      confirmLabel: "Limpar",
      danger: true,
    }))) {
      setResinFeedback("A limpeza dos resinados foi cancelada.", "warning");
      return;
    }
    state.resinItems = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultResinRow(index));
    persistLocalOnly();
    renderRowsAndSummary();
    setResinFeedback("As linhas de resinados foram limpas.", "warning");
  });

  document.getElementById("calc-mode-select").addEventListener("change", (event) => {
    state.calcMode = event.target.value;
    persist();
    renderRowsAndSummary();
  });

  document.getElementById("color-print-calc-mode").addEventListener("change", (event) => {
    state.colorPrintCalcMode = event.target.value === "Somar mesmo papel" ? "Somar mesmo papel" : "Independente";
    persist();
    renderRowsAndSummary();
  });

  document.getElementById("m2-calc-mode-select").addEventListener("change", (event) => {
    state.m2CalcMode = OPTIONS.m2CalcModes.includes(event.target.value) ? event.target.value : "Independente";
    persist();
    renderRowsAndSummary();
  });

  document.getElementById("linear-meter-calc-mode-select").addEventListener("change", (event) => {
    state.linearMeterCalcMode = event.target.value === "Juntar mesma base" ? "Juntar mesma base" : "Independente";
    persist();
    renderRowsAndSummary();
  });

  [
    ["preset-print-type", "printType"],
    ["preset-inner-paper", "innerPaper"],
    ["preset-size", "size"],
    ["preset-print-mode", "printMode"],
    ["preset-pages-per-sheet", "pagesPerSheet"],
    ["preset-product-type", "productType"],
    ["preset-menu-lamination-scope", "menuLaminationScope"],
    ["preset-finishing", "finishing"],
    ["preset-cover", "coverType"],
    ["preset-cover-paper", "coverPaper"],
    ["preset-back-cover", "backCoverType"],
    ["preset-back-cover-paper", "backCoverPaper"],
    ["preset-spiral-option", "spiralOption"],
  ].forEach(([elementId, key]) => {
    document.getElementById(elementId).addEventListener("change", (event) => {
      updatePreset(key, event.target.value);
    });
  });

  const zeroClearingFields = new Set([
    "quantity",
    "pages",
    "colorPages",
    "widthMm",
    "heightMm",
    "widthCm",
    "heightCm",
    "bleedMm",
    "linearMeters",
  ]);
  const zeroClearingFieldSelector = [
    "#rows-table-body input",
    "#color-rows-table-body input",
    "#m2-rows-table-body input",
    "#credential-rows-table-body input",
    "#ready-rows-table-body input",
    "#resin-rows-table-body input",
    "#linear-meter-rows-table-body input",
    "#free-quote-rows-table-body input",
  ].join(", ");

  const clearInitialZero = (target) => {
    if (!(target instanceof HTMLInputElement)
      || target.disabled
      || target.readOnly
      || !target.matches(zeroClearingFieldSelector)
      || !zeroClearingFields.has(target.name)
      || Number(target.value.replace(",", ".")) !== 0) {
      return;
    }

    target.value = "";
  };

  document.addEventListener("pointerdown", (event) => clearInitialZero(event.target));
  document.addEventListener("focusin", (event) => clearInitialZero(event.target));

  const calculationTableBodySelector = [
    "#rows-table-body",
    "#color-rows-table-body",
    "#credential-rows-table-body",
    "#ready-rows-table-body",
    "#free-quote-rows-table-body",
    "#business-card-rows-table-body",
    "#flyer-rows-table-body",
    "#block-sulfite-rows-table-body",
    "#block-autocopiativo-rows-table-body",
    "#linear-meter-rows-table-body",
    "#m2-rows-table-body",
    "#resin-rows-table-body",
  ].join(", ");
  const calculationTabFieldSelector = [
    'input:not([type="hidden"]):not([type="checkbox"]):not([disabled]):not([readonly])',
    "select:not([disabled])",
    "textarea:not([disabled]):not([readonly])",
    "button[data-credential-lanyard-toggle]:not([disabled])",
    "button[data-finish-picker-toggle]:not([disabled])",
    "button[data-color-finish-toggle]:not([disabled])",
  ].join(", ");

  function getCalculationTabFields(tableBody) {
    return [...tableBody.querySelectorAll(calculationTabFieldSelector)].filter((field) => field.offsetParent !== null);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const target = event.target;
    if (!(target instanceof HTMLElement) || target.closest(".finish-picker-popover")) {
      return;
    }

    const tableBody = target.closest(calculationTableBodySelector);
    if (!(tableBody instanceof HTMLTableSectionElement) && tableBody !== freeQuoteRowsTableBody) {
      return;
    }

    const fields = getCalculationTabFields(tableBody);
    const currentIndex = fields.indexOf(target);
    const nextIndex = currentIndex + (event.shiftKey ? -1 : 1);
    if (currentIndex === -1 || nextIndex < 0 || nextIndex >= fields.length) {
      return;
    }

    event.preventDefault();
    const nextBookmark = captureFocusBookmark(fields[nextIndex]);
    tabIsMovingFocus = true;
    target.blur();
    requestAnimationFrame(() => {
      const updatedTableBody = document.getElementById(tableBody.id);
      const updatedFields = updatedTableBody ? getCalculationTabFields(updatedTableBody) : [];
      if (nextBookmark?.element.isConnected) nextBookmark.element.focus();
      else if (nextBookmark) restoreFocusBookmark(nextBookmark);
      if (document.activeElement === document.body) updatedFields[nextIndex]?.focus();
      tabIsMovingFocus = false;
    });
  });

  document.getElementById("apply-preset-active").addEventListener("click", () => {
    applyPreset("active");
  });

  document.getElementById("apply-preset-all").addEventListener("click", () => {
    applyPreset("all");
  });

  document.getElementById("apply-preset-group").addEventListener("click", applyPresetForSelectedGroup);

  rowsTableBody.addEventListener("change", (event) => {
    const target = event.target;
    if (target.classList.contains("row-selector")) {
      const rowId = target.dataset.rowId;
      if (!rowId) {
        return;
      }
      if (target.checked) {
        selectedRowIds.add(rowId);
      } else {
        selectedRowIds.delete(rowId);
      }
      return;
    }

    const rowElement = target.closest("tr[data-row-index]");
    if (!rowElement) {
      return;
    }
    const row = state.rows[Number(rowElement.dataset.rowIndex)];
    const field = target.name;
    if (!field || !row) {
      return;
    }
    if (field === "quantity" || field === "pages" || field === "colorPages") {
      row[field] = toWholeNumber(target.value);
    } else if (field === "pagesPerSheet") {
      const pagesPerSheet = toWholeNumber(target.value);
      row.pagesPerSheet = [1, 2, 4, 6].includes(pagesPerSheet) ? pagesPerSheet : 1;
    } else if (field === "artCreationFee" || field === "discountValue") {
      row[field] = toMoneyNumber(target.value);
    } else if (field === "discountType") {
      row[field] = normalizeDiscountType(target.value);
    } else {
      row[field] = target.value;
    }
    if (field === "productType") {
      row.productType = OPTIONS.apostilaProducts.includes(row.productType) ? row.productType : "Apostila";
      if (row.productType === "Cardápio plastificado") row.finishing = "Encadernação espiral";
    }
    if (field === "menuLaminationScope") {
      row.menuLaminationScope = OPTIONS.menuLaminationScopes.includes(row.menuLaminationScope) ? row.menuLaminationScope : "Todas as folhas";
    }
    if (field === "printType" || field === "size" || field === "productType") {
      row.size = getValidApostilaSize(row.printType, row.size, row.productType);
    }
    if (field === "innerPaper") {
      row.innerPaper = getValidApostilaInnerPaper(row.innerPaper);
    }
    persist();
    renderRowsAndSummary();
  });

  resinRowsTableBody.addEventListener("change", (event) => {
    const target = event.target;
    const rowElement = target.closest("tr[data-resin-row-index]");
    if (!rowElement) {
      return;
    }
    const row = state.resinItems[Number(rowElement.dataset.resinRowIndex)];
    const field = target.name;
    if (!field || !row) {
      return;
    }
    if (field === "quantity") {
      row[field] = toWholeNumber(target.value);
    } else if (field === "widthMm" || field === "heightMm") {
      row[field] = toDecimalNumber(target.value) * 10;
    } else if (field === "artCreationFee" || field === "discountValue") {
      row[field] = toMoneyNumber(target.value);
    } else if (field === "discountType") {
      row[field] = normalizeDiscountType(target.value);
    } else {
      row[field] = target.value;
    }
    persistLocalOnly();
    renderRowsAndSummary();
  });

  colorRowsTableBody.addEventListener("change", (event) => {
    const target = event.target;
    const rowElement = target.closest("tr[data-color-row-index]");
    if (!rowElement) {
      return;
    }

    const row = state.colorPrintItems[Number(rowElement.dataset.colorRowIndex)];
    const field = target.name;
    if (!field || !row) {
      return;
    }

    if (field === "quantity") {
      row[field] = toWholeNumber(target.value);
    } else if (field === "widthMm" || field === "heightMm" || field === "bleedMm") {
      row[field] = toDecimalNumber(target.value);
    } else if (field === "size") {
      row[field] = target.value;
      normalizeColorPrintRowBySize(row);
    } else if (field === "cutPriceOverride") {
      row[field] = target.value === "" ? "" : toMoneyNumber(target.value);
    } else if (field === "artCreationFee" || field === "discountValue") {
      row[field] = toMoneyNumber(target.value);
    } else if (field === "discountType") {
      row[field] = normalizeDiscountType(target.value);
    } else {
      row[field] = target.value;
    }

    normalizeColorPrintRowBySize(row);
    persist();
    renderRowsAndSummary();
  });

  function normalizeOptionValue(value, options, fallback) {
    return options.includes(value) ? value : fallback;
  }

  function updateCredentialRowField(target, options = {}) {
    const { rerender = true, persist: shouldPersist = true } = options;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)) {
      return false;
    }
    const rowElement = target.closest("tr[data-credential-row-index]");
    if (!rowElement) {
      return false;
    }
    const row = state.credentialItems[Number(rowElement.dataset.credentialRowIndex)];
    const field = target.name;
    if (!field || !row) {
      return false;
    }

    if (field === "description") {
      row.description = target.value;
    } else if (field === "materialType") {
      row.materialType = normalizeOptionValue(target.value, OPTIONS.credentialMaterials, row.materialType || "Couche 250g");
    } else if (field === "printMode") {
      row.printMode = normalizeOptionValue(target.value, OPTIONS.printModes, row.printMode || "Só frente");
    } else if (field === "lamination") {
      row.lamination = normalizeOptionValue(target.value, OPTIONS.credentialLamination, row.lamination || "Sem laminação");
    } else if (field === "quantity") {
      row[field] = target.value;
    } else if (field === "widthCm" || field === "heightCm") {
      row[field] = target.value;
    } else if (field === "artCreationFee" || field === "discountValue") {
      row[field] = toMoneyNumber(target.value);
    } else if (field === "discountType") {
      row[field] = normalizeDiscountType(target.value);
    } else {
      row[field] = target.value;
    }
    if (shouldPersist) {
      persistLocalOnly();
    }
    if (rerender) {
      renderRowsAndSummary();
    }
    return true;
  }

  function isCredentialEditableField(target) {
    return target instanceof HTMLInputElement
      && ["widthCm", "heightCm", "quantity", "artCreationFee", "discountValue", "description"].includes(target.name);
  }

  function synchronizeCredentialRowsFromDom() {
    if (!credentialRowsTableBody?.isConnected) {
      return;
    }

    credentialRowsTableBody
      .querySelectorAll("tr[data-credential-row-index]")
      .forEach((rowElement) => {
        const row = state.credentialItems[Number(rowElement.dataset.credentialRowIndex)];
        if (!row) {
          return;
        }
        rowElement.querySelectorAll("input[name], select[name], textarea[name]").forEach((field) => {
          if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) {
            return;
          }
          updateCredentialRowField(field, { rerender: false, persist: false });
        });
      });
  }

  function refreshCredentialTableFromDom(target, options = {}) {
    const { preserveFocus = false } = options;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)) {
      return;
    }
    synchronizeCredentialRowsFromDom();
    persistLocalOnly();
    if (preserveFocus && target instanceof HTMLInputElement) {
      renderRowsAndSummary({ preserveEditingTableId: credentialRowsTableBody.id });
      return;
    }
    renderRowsAndSummary();
  }

  credentialRowsTableBody.addEventListener("change", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)) {
      return;
    }
    refreshCredentialTableFromDom(target);
  });


  function updateReadyProductRowField(target, options = {}) {
    const { rerender = true, preserveEditor = false } = options;
    const rowElement = target.closest("tr[data-ready-row-index]");
    if (!rowElement) {
      return false;
    }
    const row = state.readyProductItems[Number(rowElement.dataset.readyRowIndex)];
    const field = target.name;
    if (!field || !row) {
      return false;
    }
    if (field === "quantity") {
      row[field] = toWholeNumber(target.value);
    } else if (field === "artCreationFee" || field === "discountValue") {
      row[field] = toMoneyNumber(target.value);
    } else if (field === "discountType") {
      row[field] = normalizeDiscountType(target.value);
    } else {
      row[field] = target.value;
    }
    persistLocalOnly();
    if (rerender) {
      renderRowsAndSummary(preserveEditor ? { preserveEditingTableId: readyRowsTableBody.id } : {});
    }
    return true;
  }

  readyRowsTableBody.addEventListener("input", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    if (!["description", "quantity", "artCreationFee", "discountValue"].includes(target.name)) {
      return;
    }
    updateReadyProductRowField(target, { preserveEditor: true });
  });

  readyRowsTableBody.addEventListener("change", (event) => {
    const target = event.target;
    updateReadyProductRowField(target);
  });

  readyCustomCatalog.addEventListener("click", (event) => {
    const button = event.target.closest("[data-use-custom-ready-product]");
    if (!button) return;
    const product = normalizeCustomReadyProducts(config.customReadyProducts)
      .find((item) => item.id === button.dataset.useCustomReadyProduct);
    if (!product) return;
    let row = state.readyProductItems.find((item) => !isReadyProductRowActive(item));
    if (!row) {
      ensureReadyProductRowCount(state, state.readyProductItems.length + 1);
      row = state.readyProductItems.at(-1);
    }
    row.productType = product.id;
    row.description = "";
    row.quantity = 1;
    persistLocalOnly();
    renderRowsAndSummary();
  });

  function updateFreeQuoteRowField(event) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement)) return;
    const rowElement = target.closest("[data-free-quote-row-index]");
    if (!rowElement) {
      return;
    }
    const row = state.freeQuoteItems[Number(rowElement.dataset.freeQuoteRowIndex)];
    const field = target.name;
    if (!field || !row) {
      return;
    }
    if (!["itemName", "description", "quantity", "unitValue", "totalValue"].includes(field)) return;
    row[field] = field === "quantity" ? toWholeNumber(target.value)
      : field === "unitValue" || field === "totalValue" ? toMoneyNumber(target.value) : target.value;
    if (field === "unitValue") row.priceMode = "unit";
    if (field === "totalValue") row.priceMode = "total";
    Object.assign(row, calculateFreeQuotePricing(row));
    persistLocalOnly();
    const workbook = calculateFreeQuoteWorkbook(state);
    const unitInput = rowElement.querySelector('input[name="unitValue"]');
    const totalInput = rowElement.querySelector('input[name="totalValue"]');
    if (field !== "unitValue" && unitInput) unitInput.value = formatUnitInput(row.unitValue);
    if (field !== "totalValue" && totalInput) totalInput.value = row.totalValue > 0 ? String(row.totalValue) : "";
    if (field === "totalValue" && event.type === "change") target.value = row.totalValue > 0 ? String(row.totalValue) : "";
    document.getElementById("free-quote-summary-active").textContent = formatInteger(workbook.totals.activeLines);
    document.getElementById("free-quote-summary-total").textContent = formatCurrency(workbook.totals.totalGeneral);
    freeQuoteWarningList.innerHTML = workbook.warnings.length
      ? workbook.warnings.map((warning) => `<div class="warning-item">${escapeHtml(warning)}</div>`).join("")
      : `<div class="warning-item is-success">Sem alertas no momento.</div>`;
  }

  freeQuoteRowsTableBody.addEventListener("input", updateFreeQuoteRowField);
  freeQuoteRowsTableBody.addEventListener("change", updateFreeQuoteRowField);

  freeQuoteRowsTableBody.addEventListener("click", (event) => {
    const saveButton = event.target.closest("[data-save-free-quote-product]");
    if (!saveButton) return;
    const index = Number(saveButton.dataset.saveFreeQuoteProduct);
    const row = state.freeQuoteItems[index];
    const saved = row && saveFreeQuoteProduct(config, row);
    if (!saved) {
      setStatusMessage(freeQuoteFeedback, "Para salvar, informe o nome do item e um valor unitário maior que zero.", "warning");
      return;
    }
    persist();
    renderRowsAndSummary();
    setStatusMessage(
      freeQuoteFeedback,
      `${saved.product.label} ${saved.updated ? "atualizado" : "salvo"} em Produtos prontos. Selecione-o nessa aba e informe a quantidade para reutilizar.`,
      "success"
    );
  });

  businessCardRowsTableBody.addEventListener("change", (event) => {
    const target = event.target;
    const rowElement = target.closest("tr[data-business-card-row-index]");
    if (!rowElement) {
      return;
    }
    const row = state.businessCardItems[Number(rowElement.dataset.businessCardRowIndex)];
    const field = target.name;
    if (!field || !row) {
      return;
    }

    if (field === "quantity") {
      row[field] = toWholeNumber(target.value);
    } else if (field === "artCreationFee" || field === "discountValue") {
      row[field] = toMoneyNumber(target.value);
    } else if (field === "discountType") {
      row[field] = normalizeDiscountType(target.value);
    } else if (field === "productionType") {
      row.productionType = OPTIONS.businessCardProductions.includes(target.value) ? target.value : "Laser";
      const material = getBusinessCardMaterials(row.productionType)[0];
      row.materialId = material?.id || "";
      row.printMode = getBusinessCardValidPrintMode(material, row.printMode);
      normalizeBusinessCardRowChoice(row);
    } else if (field === "materialId") {
      const material = getBusinessCardMaterial(target.value, row.productionType);
      row.materialId = material?.id || "";
      row.printMode = getBusinessCardValidPrintMode(material, row.printMode);
      normalizeBusinessCardRowChoice(row);
    } else if (field === "printMode") {
      const material = getBusinessCardMaterial(row.materialId, row.productionType);
      row.printMode = getBusinessCardValidPrintMode(material, target.value);
      normalizeBusinessCardRowChoice(row);
    } else {
      row[field] = target.value;
    }
    persistLocalOnly();
    renderRowsAndSummary();
  });

  flyerRowsTableBody.addEventListener("change", (event) => {
    const target = event.target;
    const rowElement = target.closest("tr[data-flyer-row-index]");
    if (!rowElement) {
      return;
    }
    const row = state.flyerItems[Number(rowElement.dataset.flyerRowIndex)];
    const field = target.name;
    if (!field || !row) {
      return;
    }

    if (field === "quantity") {
      row[field] = toWholeNumber(target.value);
    } else if (field === "artCreationFee" || field === "discountValue") {
      row[field] = toMoneyNumber(target.value);
    } else if (field === "discountType") {
      row[field] = normalizeDiscountType(target.value);
    } else if (field === "productionType") {
      row.productionType = OPTIONS.flyerProductions.includes(target.value) ? target.value : "Laser";
      row.catalogId = getFlyerCatalogByProduction(row.productionType)[0]?.id || "";
      normalizeFlyerRowChoice(row);
    } else if (field === "catalogId") {
      row.catalogId = target.value;
      normalizeFlyerRowChoice(row);
    } else if (field === "printMode") {
      const item = getFlyerSelection(row.catalogId, row.productionType);
      row.printMode = getFlyerValidPrintMode(item, target.value);
      normalizeFlyerRowChoice(row);
    } else if (field === "foldType") {
      row.foldType = OPTIONS.flyerFolds.includes(target.value) ? target.value : "Sem dobra";
    } else {
      row[field] = target.value;
    }

    persistLocalOnly();
    renderRowsAndSummary();
  });

  function handleBlockTableChange(event, tab) {
    const target = event.target;
    const rowElement = target.closest("tr[data-block-row-index]");
    if (!rowElement) {
      return;
    }
    const row = state.blockItems[tab][Number(rowElement.dataset.blockRowIndex)];
    const field = target.name;
    if (!field || !row) {
      return;
    }

    if (field === "vias" || field === "quantity") {
      row[field] = toWholeNumber(target.value);
    } else if (field === "artCreationFee") {
      const amount = toMoneyNumber(target.value);
      row[field] = amount > 0 ? Math.max(35, amount) : 0;
    } else if (field === "discountValue") {
      row[field] = toMoneyNumber(target.value);
    } else if (field === "discountType") {
      row[field] = normalizeDiscountType(target.value);
    } else {
      row[field] = target.value;
    }

    if (field === "format" || field === "vias") {
      normalizeBlockRowChoice(row, tab);
      if (field === "format") {
        row.quantity = 0;
      }
    }

    persist();
    renderRowsAndSummary();
  }

  blockSulfiteRowsTableBody.addEventListener("change", (event) => handleBlockTableChange(event, "sulfite"));
  blockAutocopiativoRowsTableBody.addEventListener("change", (event) => handleBlockTableChange(event, "autocopiativo"));

  document.getElementById("add-linear-meter-row-button").addEventListener("click", () => {
    state.linearMeterItems.push(createDefaultLinearMeterRow(state.linearMeterItems.length));
    persistLocalOnly();
    renderRowsAndSummary();
    setLinearMeterFeedback("Linha de metro linear adicionada.", "success");
  });

  document.getElementById("clear-linear-meter-rows-button").addEventListener("click", async () => {
    if (!(await confirmAppAction({
      kicker: "Limpeza",
      title: "Limpar metro linear",
      message: "Deseja realmente limpar todas as linhas da aba de metro linear?",
      confirmLabel: "Limpar",
      danger: true,
    }))) {
      setLinearMeterFeedback("A limpeza do metro linear foi cancelada.", "warning");
      return;
    }

    state.linearMeterItems = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultLinearMeterRow(index));
    persistLocalOnly();
    renderRowsAndSummary();
    setLinearMeterFeedback("As linhas de metro linear foram limpas.", "warning");
  });

  credentialRowsTableBody.addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-credential-lanyard-toggle]");
    if (!toggle) {
      return;
    }
    event.preventDefault();
    const rowElement = toggle.closest("tr[data-credential-row-index]");
    if (!rowElement) {
      return;
    }
    openCredentialLanyardPopover(Number(rowElement.dataset.credentialRowIndex), toggle);
  });

  linearMeterRowsTableBody.addEventListener("change", (event) => {
    const target = event.target;
    const rowElement = target.closest("tr[data-linear-meter-row-index]");
    if (!rowElement) {
      return;
    }

    const row = state.linearMeterItems[Number(rowElement.dataset.linearMeterRowIndex)];
    const field = target.name;
    if (!field || !row) {
      return;
    }

    if (field === "widthCm" || field === "heightCm") {
      row[field] = toDecimalNumber(target.value);
      row.linearMeters = 0;
    } else if (field === "quantity") {
      row[field] = toWholeNumber(target.value);
      row.linearMeters = 0;
    } else if (field === "linearMeters" && row.productType === "magneto-automotivo") {
      row.linearMeters = toDecimalNumber(target.value);
      row.widthCm = 0;
      row.heightCm = 0;
      row.quantity = 0;
    } else if (field === "artCreationFee" || field === "discountValue") {
      row[field] = toMoneyNumber(target.value);
    } else if (field === "discountType") {
      row[field] = normalizeDiscountType(target.value);
    } else if (field === "productType") {
      const product = getLinearMeterProduct(target.value, config);
      row.productType = product?.id || LINEAR_METER_CATALOG[0]?.id || "dtf-textil";
      row.variantType = product?.variants?.[0]?.id || "";
    } else if (field === "variantType") {
      row[field] = target.value;
    } else {
      row[field] = target.value;
    }

    persistLocalOnly();
    renderRowsAndSummary();
  });

  m2RowsTableBody.addEventListener("change", (event) => {
    const target = event.target;
    const rowElement = target.closest("tr[data-m2-row-index]");
    if (!rowElement) {
      return;
    }

    const row = state.m2Items[Number(rowElement.dataset.m2RowIndex)];
    const field = target.name;
    if (!field || !row) {
      return;
    }

    if (field === "productId") {
      const previousProductId = row.productId;
      const previousDefaultDescription = getDefaultM2Description(previousProductId);
      const currentDescription = (row.description || "").trim();
      row.productId = target.value;
      const nextDefaultDescription = getDefaultM2Description(row.productId);
      if (!currentDescription || currentDescription === previousDefaultDescription) {
        row.description = nextDefaultDescription;
      }
    } else if (field === "mediaId") {
      row.mediaId = target.value;
      row.mediaLabel = getM2MediaLabel(row, config);
    } else if (field === "widthMm" || field === "heightMm") {
      row[field] = toDecimalNumber(target.value);
    } else if (field === "measureUnit") {
      row.measureUnit = target.value === "m" ? "m" : "cm";
    } else if (field === "quantity") {
      row[field] = toWholeNumber(target.value);
    } else if (field === "extraCharge" || field === "artCreationFee" || field === "finishingExtra") {
      if (field === "finishingExtra") {
        row.extraCharge = toMoneyNumber(target.value);
      } else {
        row[field] = toMoneyNumber(target.value);
      }
    } else if (field === "discountValue") {
      row[field] = toMoneyNumber(target.value);
    } else if (field === "discountType") {
      row[field] = normalizeDiscountType(target.value);
    } else {
      row[field] = target.value;
    }

    persist();
    renderRowsAndSummary();
  });

  colorRowsTableBody.addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-color-finish-toggle]");
    if (toggle) {
      event.preventDefault();
      const rowElement = toggle.closest("tr[data-color-row-index]");
      if (!rowElement) {
        return;
      }
      openColorFinishPopover(Number(rowElement.dataset.colorRowIndex), toggle);
    }
  });

  m2RowsTableBody.addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-finish-picker-toggle]");
    if (toggle) {
      event.preventDefault();
      const rowElement = toggle.closest("tr[data-m2-row-index]");
      if (!rowElement) {
        return;
      }
      openM2FinishPopover(Number(rowElement.dataset.m2RowIndex), toggle);
      return;
    }
  });

  document.addEventListener("click", (event) => {
    if (
      event.target.closest("[data-finish-picker-toggle]")
      || event.target.closest("#m2-finish-popover")
      || event.target.closest("[data-color-finish-toggle]")
      || event.target.closest("#color-finish-popover")
      || event.target.closest("[data-credential-lanyard-toggle]")
      || event.target.closest("#credential-lanyard-popover")
      || event.target.closest("[data-business-card-quantity-toggle]")
      || event.target.closest("#business-card-quantity-popover")
    ) {
      return;
    }
    closeM2FinishPopover();
    closeColorFinishPopover();
    closeCredentialLanyardPopover();
    closeBusinessCardQuantityPopover();
  });

  document.getElementById("apply-group-selected").addEventListener("click", () => {
    const groupName = normalizeBindingGroup(document.getElementById("group-name-input").value);
    if (!groupName) {
      setMainFeedback("Digite um nome de grupo antes de aplicar o acabamento em lote.", "warning");
      return;
    }

    let changed = 0;
    state.rows.forEach((row) => {
      if (selectedRowIds.has(row.id)) {
        row.bindingGroup = groupName;
        changed += 1;
      }
    });

    persist();
    renderRowsAndSummary();
    setMainFeedback(changed > 0 ? `Grupo ${groupName} aplicado em ${changed} linha(s).` : "Selecione pelo menos uma linha para aplicar o grupo.", changed > 0 ? "success" : "warning");
  });

  document.getElementById("clear-group-selected").addEventListener("click", () => {
    let changed = 0;
    state.rows.forEach((row) => {
      if (selectedRowIds.has(row.id)) {
        row.bindingGroup = "";
        changed += 1;
      }
    });

    persist();
    renderRowsAndSummary();
    setMainFeedback(changed > 0 ? `Grupo removido de ${changed} linha(s).` : "Selecione pelo menos uma linha para remover o grupo.", changed > 0 ? "success" : "warning");
  });

  spiralDiscountInput.addEventListener("input", (event) => {
    if (!isConfigUnlocked) {
      event.target.value = config.spiralPlasticDiscount;
      return;
    }
    config.spiralPlasticDiscount = toMoneyNumber(event.target.value);
    persist();
    renderRowsAndSummary();
    setConfigStatus("Desconto da espiral atualizado.", "success");
  });

  configSections.addEventListener("submit", async (event) => {
    if (event.target.id !== "config-lock-form") {
      return;
    }

    event.preventDefault();
    const passwordInput = document.getElementById("config-password-input");
    const password = passwordInput?.value || "";
    if (passwordInput) {
      passwordInput.value = "";
    }
    await unlockConfiguration(password);
  });

  configSections.addEventListener("input", (event) => {
    if (!isConfigUnlocked) {
      return;
    }

    const target = event.target;
    const prefix = target.dataset.configPrefix;
    const rowIndex = Number(target.dataset.configRow);
    const key = target.dataset.configKey;
    const readyProductId = target.dataset.readyProductId;
    const readyProductTier = Number(target.dataset.readyProductTier);
    const catalogProductTab = target.dataset.catalogProductTab;
    const catalogProductIndex = Number(target.dataset.catalogProductIndex);
    const catalogProductKey = target.dataset.catalogProductKey;
    if ("m2MediaIndex" in target.dataset) {
      const media = config.m2Media[Number(target.dataset.m2MediaIndex)];
      const label = target.value.trim();
      if (!media || !label) return;
      media.label = label;
      state.m2Items.forEach((row) => {
        if (row.mediaId === media.id) row.mediaLabel = label;
      });
      persist();
      renderRowsAndSummary();
      setConfigStatus("Nome da mídia atualizado.", "success");
      return;
    }
    if (!prefix || !key) {
      if (catalogProductTab && catalogProductKey && Number.isFinite(catalogProductIndex)) {
        const product = config.catalogSections.filter((item) => item?.tab === catalogProductTab)[catalogProductIndex];
        if (!product) {
          return;
        }
        const previousId = product.id;
        if (catalogProductKey === "bleedMm") {
          product[catalogProductKey] = toDecimalNumber(target.value);
        } else {
          product[catalogProductKey] = target.value;
        }
        if (catalogProductKey === "id" && catalogProductTab === "m2" && previousId && product.id && previousId !== product.id) {
          state.m2Items.forEach((row) => {
            if (row.productId === previousId) {
              row.productId = product.id;
            }
          });
        }
        persist();
        renderRowsAndSummary();
        setConfigStatus("Produto extra atualizado.", "success");
      }
      return;
    }

    if (prefix === "service-order-template") {
      if (!Object.hasOwn(DEFAULT_SERVICE_ORDER_TEMPLATE, key)) return;
      config.serviceOrderTemplate[key] = target.value;
      configSections.querySelectorAll("[data-os-template-preview-key]").forEach((element) => {
        if (element.dataset.osTemplatePreviewKey === key) element.textContent = target.value;
      });
      persist();
      setConfigStatus("Texto da O.S. atualizado.", "success");
      return;
    }

    if (prefix === "business-card-price" || prefix === "flyer-price") {
      const pricing = prefix === "business-card-price" ? config.businessCardPricing : config.flyerPricing;
      const quantity = target.dataset.configQuantity;
      const modePricing = pricing?.[target.dataset.configProductId]?.[target.dataset.configMode];
      const value = Number(target.value);
      if (key !== "total" || !modePricing || !Object.hasOwn(modePricing, quantity)
        || target.value === "" || !Number.isFinite(value) || value < 0) return;
      modePricing[quantity] = Math.round(value * 100) / 100;
      persist();
      renderRowsAndSummary();
      setConfigStatus("Preço da tiragem atualizado.", "success");
      return;
    }

    if (prefix === "linear-meter") {
      const path = key.split(".");
      let destination = config.linearMeterPricing;
      for (let index = 0; index < path.length - 1; index += 1) {
        const segment = path[index];
        if (!destination || typeof destination !== "object" || !(segment in destination)) {
          return;
        }
        destination = destination[segment];
      }
      const field = path[path.length - 1];
      if (!destination || typeof destination !== "object" || !(field in destination)) {
        return;
      }
      destination[field] = field === "widthLabel" ? target.value : toMoneyNumber(target.value);
      persist();
      renderRowsAndSummary();
      setConfigStatus("Tabela de metro linear atualizada.", "success");
      return;
    }

    if (prefix === "ready-product") {
      const productPricing = config.readyProductPricing?.[readyProductId];
      if (!productPricing) {
        return;
      }
      if (Number.isFinite(readyProductTier)) {
        const tier = productPricing.tiers?.[readyProductTier];
        if (!tier) {
          return;
        }
        if (key === "min") {
          tier.min = toWholeNumber(target.value);
        } else if (key === "value") {
          tier.value = toMoneyNumber(target.value);
        } else if (key === "label") {
          tier.label = target.value;
        } else {
          return;
        }
      } else if (key === "unitPrice") {
        productPricing.unitPrice = toMoneyNumber(target.value);
      } else if (key === "minQuantity") {
        productPricing.minQuantity = toWholeNumber(target.value);
      } else if (key === "quoteDescription") {
        productPricing.quoteDescription = target.value;
      } else {
        return;
      }
      persist();
      renderRowsAndSummary();
      setConfigStatus("Produto pronto atualizado.", "success");
      return;
    }

    if (prefix === "m2-finish") {
      const finish = config.m2Finishes?.[rowIndex];
      if (!finish) {
        return;
      }
      if (key === "spacingCm") {
        finish[key] = toWholeNumber(target.value);
      } else if (key === "price" || key === "minimumPrice") {
        finish[key] = toMoneyNumber(target.value);
      } else {
        finish[key] = target.value;
      }
      persist();
      renderRowsAndSummary();
      setConfigStatus("Acabamento de m² atualizado.", "success");
      return;
    }

    if (prefix === "credential-lanyard-fixed") {
      if (!config.credentialLanyardPricing) {
        return;
      }
      config.credentialLanyardPricing[key] = toMoneyNumber(target.value);
      persist();
      renderRowsAndSummary();
      setConfigStatus("Preço de cordão atualizado.", "success");
      return;
    }

    if (prefix === "resin") {
      if (key === "minimumOrderPrice" || key === "markupPercent") {
        config.resinPricing[key] = toMoneyNumber(target.value);
      } else {
        const match = key.match(/^(standard|special)-(tier1|tier2|tier5|tier10)$/);
        if (!match) {
          return;
        }
        const [, group, tierKey] = match;
        config.resinPricing.pricingByMaterial[group][tierKey] = toMoneyNumber(target.value);
      }
      persist();
      renderRowsAndSummary();
      setConfigStatus("Tabela de resinados atualizada.", "success");
      return;
    }

    if (prefix === "wire-o") {
      if (!Object.hasOwn(config.wireOPricing, key)) return;
      config.wireOPricing[key] = toMoneyNumber(target.value);
      persist();
      renderRowsAndSummary();
      setConfigStatus("Preço de wire-o atualizado.", "success");
      return;
    }

    if (prefix === "color-sheet-area") {
      if (!config.colorPrintSheetArea) {
        return;
      }
      if (key === "widthMm" || key === "heightMm") {
        config.colorPrintSheetArea[key] = toWholeNumber(target.value);
      } else {
        config.colorPrintSheetArea[key] = target.value;
      }
      persist();
      renderRowsAndSummary();
      setConfigStatus("Área imprimível do tamanho personalizado atualizada.", "success");
      return;
    }

    const array = getConfigArrayByPrefix(config, prefix);
    if (!array || !array[rowIndex]) {
      return;
    }

    if (prefix === "spiral" && key.startsWith("rate-")) {
      const rateKey = key.replace("rate-", "");
      array[rowIndex].rates[rateKey] = toMoneyNumber(target.value);
    } else if (prefix === "cut-above5") {
      array[key] = toMoneyNumber(target.value);
    } else if (prefix.startsWith("m2-")) {
      if (key === "min") {
        array[rowIndex][key] = toDecimalNumber(target.value);
      } else if (key === "value") {
        array[rowIndex][key] = toMoneyNumber(target.value);
      } else {
        array[rowIndex][key] = target.value;
      }
    } else if (key === "min" || key === "maxSheets" || key === "quantity") {
      array[rowIndex][key] = toWholeNumber(target.value);
    } else if (key === "minUp") {
      array[rowIndex][key] = toWholeNumber(target.value);
    } else if (key === "value" || key === "total") {
      array[rowIndex][key] = toMoneyNumber(target.value);
    } else {
      array[rowIndex][key] = target.value;
    }

    persist();
    renderRowsAndSummary();
    setConfigStatus("Preço atualizado.", "success");
  });

  configSections.addEventListener("click", async (event) => {
    if (!isConfigUnlocked) {
      return;
    }

    const modeButton = event.target.closest("[data-config-view-mode]");
    if (modeButton) {
      configViewMode = modeButton.dataset.configViewMode === "advanced" ? "advanced" : "basic";
      saveConfigViewMode(configViewMode);
      renderConfig();
      setConfigStatus(
        configViewMode === "advanced"
          ? "Modo avançado ativado."
          : "Modo iniciante ativado.",
        "success"
      );
      return;
    }

    const sectionButton = event.target.closest("[data-config-section]");
    if (sectionButton) {
      activeConfigSection = normalizeConfigSection(sectionButton.dataset.configSection);
      saveConfigSection(activeConfigSection);
      renderConfig();
      setConfigStatus("Seção da configuração atualizada.", "success");
      return;
    }

    const deleteButton = event.target.closest("[data-config-delete]");
    if (deleteButton) {
      const deleteType = deleteButton.dataset.configDelete;
      if (deleteType === "m2-media") {
        const index = Number(deleteButton.dataset.mediaIndex);
        const media = config.m2Media[index];
        if (!media) return;
        if (!(await confirmConfigDelete(`Deseja realmente excluir a mídia "${media.label}"?`))) {
          setConfigStatus("Exclusão cancelada.", "warning");
          return;
        }
        config.m2Media.splice(index, 1);
        state.m2Items.forEach((row) => {
          if (row.mediaId === media.id) {
            row.mediaId = "";
            row.mediaLabel = "";
          }
        });
        persist();
        renderConfig();
        renderRowsAndSummary();
        setConfigStatus("Mídia excluída com sucesso.", "warning");
        return;
      }
      if (deleteType === "config-row") {
        const prefix = deleteButton.dataset.configPrefix;
        const rowIndex = Number(deleteButton.dataset.configRow);
        if (!(await confirmConfigDelete("Deseja realmente excluir esta faixa de preço?"))) {
          setConfigStatus("Exclusão cancelada.", "warning");
          return;
        }
        if (removeConfigRow(prefix, rowIndex)) {
          persist();
          renderConfig();
          renderRowsAndSummary();
          setConfigStatus("Faixa excluída com sucesso.", "warning");
        }
        return;
      }

      if (deleteType === "m2-finish") {
        const rowIndex = Number(deleteButton.dataset.finishRow);
        if (!(await confirmConfigDelete("Deseja realmente excluir este acabamento de m²?"))) {
          setConfigStatus("Exclusão cancelada.", "warning");
          return;
        }
        if (removeM2Finish(rowIndex)) {
          persist();
          renderConfig();
          renderRowsAndSummary();
          setConfigStatus("Acabamento excluído com sucesso.", "warning");
        }
        return;
      }

      if (deleteType === "catalog-product") {
        const tab = deleteButton.dataset.catalogTab;
        const rowIndex = Number(deleteButton.dataset.catalogIndex);
        if (!(await confirmConfigDelete("Deseja realmente excluir este produto extra?"))) {
          setConfigStatus("Exclusão cancelada.", "warning");
          return;
        }
        if (removeCatalogProduct(tab, rowIndex)) {
          persist();
          renderConfig();
          renderRowsAndSummary();
          setConfigStatus("Produto extra excluído com sucesso.", "warning");
        }
        return;
      }
    }

    const addMediaButton = event.target.closest("[data-add-m2-media]");
    if (addMediaButton) {
      const usedIds = new Set(config.m2Media.map((item) => item.id));
      let nextId = 1;
      while (usedIds.has(`midia-${nextId}`)) nextId += 1;
      config.m2Media.push({ id: `midia-${nextId}`, label: "Nova mídia" });
      persist();
      renderConfig();
      renderRowsAndSummary();
      setConfigStatus("Nova mídia adicionada. Edite o nome antes de usá-la.", "success");
      return;
    }

    const button = event.target.closest("[data-add-m2-pricing]");
    if (!button) {
      const addBandButton = event.target.closest("[data-add-m2-band]");
      if (addBandButton) {
        const pricingKey = addBandButton.dataset.addM2Band;
        if (!pricingKey) {
          return;
        }
        const bands = config.m2Pricing[pricingKey] || (config.m2Pricing[pricingKey] = []);
        const lastBand = bands[bands.length - 1] || { min: 0, value: 0, label: "Nova faixa" };
        bands.push({
          min: Number(lastBand.min || 0) + 1,
          value: Number(lastBand.value || 0),
          label: lastBand.label ? `acima de ${lastBand.min || 0} m²` : "nova faixa",
        });
        persist();
        renderConfig();
        setConfigStatus("Nova faixa criada para este produto.", "success");
        return;
      }

      const addFinishButton = event.target.closest("[data-add-m2-finish]");
      if (addFinishButton) {
        config.m2Finishes.push({
          id: `acabamento-${Date.now()}`,
          label: "Novo acabamento",
          type: "area",
          price: 0,
          minimumPrice: 0,
          spacingCm: 20,
        });
        persist();
        renderConfig();
        setConfigStatus("Novo acabamento criado.", "success");
        return;
      }

    const addCredentialLanyardBandButton = event.target.closest("[data-add-credential-lanyard-band]");
    if (addCredentialLanyardBandButton) {
        const bands = config.credentialLanyardPricing?.printedPackages || (config.credentialLanyardPricing.printedPackages = []);
        const lastBand = bands[bands.length - 1] || { quantity: 0, total: 0, label: "Novo pacote" };
        const nextQuantity = Number(lastBand.quantity || 0) + 10;
        bands.push({
          quantity: nextQuantity,
          total: Number(lastBand.total || 0),
          label: `${nextQuantity} un`,
        });
        persist();
        renderConfig();
        setConfigStatus("Novo pacote criado para cordão estampado.", "success");
        return;
      }

      const addProductButton = event.target.closest("[data-add-catalog-product]");
      if (addProductButton) {
        const tab = addProductButton.dataset.addCatalogProduct;
        if (!tab) {
          return;
        }
        const sectionProducts = config.catalogSections.filter((item) => item?.tab === tab);
        const existingKeys = new Set(Object.keys(config.m2Pricing || {}));
        const newPricingKey = tab === "m2" ? createUniqueM2PricingKey("lona", existingKeys) : "";
        config.catalogSections.push({
          id: `produto-${Date.now()}`,
          label: "Novo produto",
          tab,
          pricingKey: newPricingKey,
          note: "",
        });
        if (tab === "m2") {
          config.m2Pricing[newPricingKey] = deepClone(config.m2Pricing.banner || []);
        }
        persist();
        renderConfig();
        setConfigStatus("Novo produto extra criado.", "success");
      }
      return;
    }

    const configKey = button.dataset.addM2Pricing;
    const bands = config.m2Pricing?.[configKey];
    if (!Array.isArray(bands)) {
      return;
    }

    const lastBand = bands[bands.length - 1] || { min: 0, value: 0 };
    const lastMin = Number(lastBand.min || 0);
    const nextMin = lastMin >= 1000000 ? 1000000 : lastMin + 1;
    bands.push({
      min: nextMin,
      value: Number(lastBand.value || 0),
      label: lastMin >= 1000000 ? "nova faixa" : `acima de ${lastMin} m²`,
    });

    persist();
    renderAll();
    setConfigStatus("Nova faixa de preço adicionada.", "success");
  });

  document.getElementById("save-config-button").addEventListener("click", () => {
    saveConfiguration();
  });

  lockConfigButton.addEventListener("click", () => {
    lockConfiguration();
  });

  document.getElementById("reset-config-button").addEventListener("click", async () => {
    if (!(await confirmAppAction({
      kicker: "Restauração",
      title: "Restaurar configuração padrão",
      message: "Deseja realmente restaurar os preços e ajustes originais da configuração?",
      confirmLabel: "Restaurar",
      danger: true,
    }))) {
      setConfigStatus("Restauração cancelada.", "warning");
      return;
    }
    const reset = createDefaultConfig();
    Object.assign(config, reset);
    persist();
    renderAll();
    setConfigStatus("Configuração restaurada para o padrão.", "warning");
  });

  document.getElementById("export-config-button").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "configuracao-graficalc.json";
    link.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("import-config-button").addEventListener("click", () => {
    document.getElementById("config-file-input").click();
  });

  document.getElementById("config-file-input").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      const text = await file.text();
      const imported = mergeConfig(JSON.parse(text));
      Object.assign(config, imported);
      persist();
      renderAll();
      setMainFeedback("Configuração importada com sucesso. Os novos valores já foram aplicados ao app.", "success");
      setConfigStatus("Configuração importada com sucesso.", "success");
    } catch {
      setMainFeedback("Não foi possível ler esse arquivo de configuração. Confira se o arquivo está em JSON válido.", "error");
      setConfigStatus("Não foi possível importar esse arquivo de configuração.", "error");
    }

    event.target.value = "";
  });

  [
    ["client-name", "client", "name"],
    ["client-contact", "client", "contact"],
    ["client-cnpj", "client", "cnpj"],
    ["payment-terms", null, "paymentTerms"],
    ["production-deadline", null, "productionDeadline"],
    ["quote-total-visibility", null, "quoteTotalVisibility"],
    ["quote-discount-type", null, "quoteDiscountType"],
    ["quote-discount-value", null, "quoteDiscountValue"],
    ["quote-notes", null, "quoteNotes"],
    ["company-name", "company", "name"],
    ["company-cnpj", "company", "cnpj"],
    ["company-contact", "company", "contact"],
    ["company-address", "company", "address"],
  ].forEach(([elementId, section, field]) => {
    const element = document.getElementById(elementId);
    const updateField = (event) => {
      if (elementId === "client-contact") maskClientContactInput(event.target);
      if (section) {
        state[section][field] = event.target.value;
        if (section === "client" && state.client.id) {
          const linkedClient = state.clients.find((client) => client.id === state.client.id);
          if (!linkedClient || (field === "name" && normalizeClientMatchValue(linkedClient.name) !== normalizeClientMatchValue(state.client.name)) || (field === "cnpj" && String(linkedClient.cnpj || "").replace(/\D/g, "") !== String(state.client.cnpj || "").replace(/\D/g, ""))) {
            state.client.id = "";
          }
        }
      } else if (field === "quoteDiscountValue") {
        state[field] = toMoneyNumber(event.target.value);
      } else if (field === "quoteDiscountType") {
        state[field] = normalizeDiscountType(event.target.value);
      } else {
        state[field] = event.target.value;
      }
      persist();
      renderRowsAndSummary();
      if (section === "client") {
        renderQuoteClientHistory();
        document.getElementById("quote-client-select").value = state.client.id || findUniqueClientMatch(state.clients, state.client)?.id || "";
      }
    };
    element.addEventListener("input", updateField);
    if (element.tagName === "SELECT") {
      element.addEventListener("change", updateField);
    }
  });

  clientRecordContact.addEventListener("input", (event) => maskClientContactInput(event.target));

  document.getElementById("quote-client-select").addEventListener("change", (event) => {
    const client = state.clients.find((item) => item.id === event.target.value);
    state.client = client
      ? { id: client.id, name: client.name, contact: client.contact, cnpj: client.cnpj }
      : { id: "", name: "", contact: "", cnpj: "" };
    persistLocalOnly();
    renderAll();
  });
  document.getElementById("clients-search").addEventListener("input", (event) => {
    clientSearchQuery = event.target.value;
    renderClientsTab();
  });
  document.getElementById("history-search").addEventListener("input", (event) => {
    historySearchQuery = event.target.value;
    renderHistoryTab();
  });
  document.getElementById("history-status-filter").addEventListener("change", (event) => {
    historyStatusFilter = event.target.value;
    renderHistoryTab();
  });
  function clearServiceOrderFilters() {
    serviceOrderSearchQuery = "";
    serviceOrderClientQuery = "";
    serviceOrderEmployeeQuery = "";
    serviceOrderStatusFilter = "all";
    document.getElementById("os-search").value = "";
    document.getElementById("os-client-filter").value = "";
    document.getElementById("os-employee-filter").value = "";
    document.getElementById("os-status-filter").value = "all";
  }

  document.getElementById("os-clear-filters").addEventListener("click", () => {
    clearServiceOrderFilters();
    renderServiceOrdersTab();
  });
  document.getElementById("os-search").addEventListener("input", (event) => {
    serviceOrderSearchQuery = event.target.value;
    renderServiceOrdersTab();
  });
  document.getElementById("os-client-filter").addEventListener("input", (event) => {
    serviceOrderClientQuery = event.target.value;
    renderServiceOrdersTab();
  });
  document.getElementById("os-employee-filter").addEventListener("input", (event) => {
    serviceOrderEmployeeQuery = event.target.value;
    renderServiceOrdersTab();
  });
  document.getElementById("os-status-filter").addEventListener("change", (event) => {
    serviceOrderStatusFilter = event.target.value;
    renderServiceOrdersTab();
  });

  document.getElementById("quote-urgency-scope").addEventListener("change", (event) => {
    state.quoteUrgency.scope = event.target.value === "selected" ? "selected" : "all";
    persist();
    renderRowsAndSummary();
  });
  for (const option of ["tomorrow", "today"]) {
    for (const field of ["type", "value"]) {
      const element = document.getElementById(`quote-urgency-${option}-${field}`);
      const updateFee = (event) => {
        state.quoteUrgency[option][field] = field === "type" ? normalizeDiscountType(event.target.value) : toMoneyNumber(event.target.value);
        persist();
        renderRowsAndSummary();
      };
      element.addEventListener(field === "type" ? "change" : "input", updateFee);
    }
  }
  document.getElementById("quote-urgency-item-list").addEventListener("change", (event) => {
    const key = event.target.dataset?.urgencyItemKey;
    if (!key) return;
    const selected = new Set(state.quoteUrgency.selectedItemKeys);
    if (event.target.checked) selected.add(key);
    else selected.delete(key);
    state.quoteUrgency.selectedItemKeys = [...selected];
    persist();
    renderRowsAndSummary();
  });

  document.getElementById("company-logo-input").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      state.company.logoDataUrl = typeof reader.result === "string" ? reader.result : "";
      persist();
      renderRowsAndSummary();
    };
    reader.readAsDataURL(file);
  });

  document.getElementById("copy-quote-button").addEventListener("click", async () => {
    const workbook = calculateWorkbook(state, config);
    const colorWorkbook = calculateColorPrintWorkbook(state, config);
    const credentialWorkbook = calculateCredentialWorkbook(state, config);
    const readyWorkbook = calculateReadyProductWorkbook(state, config);
    const freeQuoteWorkbook = calculateFreeQuoteWorkbook(state);
    const businessCardWorkbook = calculateBusinessCardWorkbook(state, config);
    const flyerWorkbook = calculateFlyerWorkbook(state, config);
    const linearMeterWorkbook = calculateLinearMeterWorkbook(state, config);
    const m2Workbook = calculateM2WorkbookFromConfig(state, config);
    const resinWorkbook = calculateResinWorkbook(state, config);
    const blockSulfiteWorkbook = calculateBlockWorkbook(state, "sulfite");
    const blockAutocopiativoWorkbook = calculateBlockWorkbook(state, "autocopiativo");
    const text = createQuoteText(state, workbook, colorWorkbook, credentialWorkbook, readyWorkbook, freeQuoteWorkbook, businessCardWorkbook, flyerWorkbook, blockSulfiteWorkbook, blockAutocopiativoWorkbook, linearMeterWorkbook, m2Workbook, resinWorkbook);
    try {
      await navigator.clipboard.writeText(text);
      setMainFeedback("Resumo do orçamento copiado com sucesso.", "success");
    } catch {
      setMainFeedback("Não foi possível copiar automaticamente, mas a prévia continua disponível na tela para conferência.", "warning");
    }
  });

  document.getElementById("print-quote-button").addEventListener("click", () => {
    const previousTitle = document.title;
    const restoreTitle = () => {
      document.title = previousTitle;
      window.removeEventListener("afterprint", restoreTitle);
    };

    document.title = buildQuoteDocumentTitle();
    window.addEventListener("afterprint", restoreTitle);
    selectTab("orcamento");
    window.print();
    setTimeout(restoreTitle, 1000);
  });

  const quotePreviewElement = document.getElementById("quote-preview");
  if (quotePreviewElement) {
    quotePreviewElement.addEventListener("click", async (event) => {
      const button = event.target instanceof HTMLElement ? event.target.closest("[data-quote-delete]") : null;
      if (!button) {
        return;
      }
      const source = button.getAttribute("data-quote-source") || "";
      const index = Number(button.getAttribute("data-quote-index"));
      const confirmed = await confirmAppAction({
        kicker: "Excluir item",
        title: "Remover do orçamento",
        message: "Deseja excluir este item apenas do orçamento atual?",
        confirmLabel: "Excluir",
        danger: true,
      });
      if (!confirmed) {
        return;
      }
      deleteBudgetItemFromQuote(source, index);
    });
  }

  const clearQuoteButton = document.getElementById("clear-quote-button");
  if (clearQuoteButton) {
    clearQuoteButton.addEventListener("click", async () => {
      if (corelBook) {
        const start = await confirmAppAction({
          kicker: "Novo orçamento",
          title: "Começar outro orçamento",
          message: "O atual será preservado nos rascunhos e os envios já vinculados continuarão nele.",
          confirmLabel: "Abrir novo",
        });
        if (start) corelChooseDraft(null);
        return;
      }
      const confirmed = await confirmAppAction({
        kicker: "Limpar orçamento",
        title: "Limpar orçamento inteiro",
        message: "Deseja remover todos os itens do orçamento atual?",
        confirmLabel: "Limpar",
        danger: true,
      });
      if (!confirmed) {
        return;
      }
      resetAllBudgetItems();
    });
  }

  const addFreeQuoteRowButton = document.getElementById("add-free-quote-row-button");
  if (addFreeQuoteRowButton) {
    addFreeQuoteRowButton.addEventListener("click", () => {
      let nextIndex = state.freeQuoteItems.length;
      while (state.freeQuoteItems.some((row) => row.id === `free-quote-row-${nextIndex + 1}`)) nextIndex += 1;
      state.freeQuoteItems.push(createDefaultFreeQuoteRow(nextIndex));
      persistLocalOnly();
      renderRowsAndSummary();
    });
  }

  const clearFreeQuoteRowsButton = document.getElementById("clear-free-quote-rows-button");
  if (clearFreeQuoteRowsButton) {
    clearFreeQuoteRowsButton.addEventListener("click", async () => {
      const confirmed = await confirmAppAction({
        kicker: "Limpar linhas",
        title: "Limpar orçamento livre",
        message: "Deseja apagar todas as linhas da aba de orçamento livre?",
        confirmLabel: "Limpar",
        danger: true,
      });
      if (!confirmed) {
        return;
      }
      state.freeQuoteItems = Array.from({ length: INITIAL_BUDGET_ROWS }, (_, index) => createDefaultFreeQuoteRow(index));
      persistLocalOnly();
      renderRowsAndSummary();
    });
  }

  function saveClientRecord(formValues, source = "clients") {
    const clientName = formValues.name;
    if (!clientName) {
      const message = "Digite o nome do contato antes de salvar.";
      if (source === "quote") setStatusMessage(quoteSaveFeedback, message, "warning");
      else setClientsFeedback(message, "warning");
      return;
    }

    const existingId = source === "quote"
      ? state.client.id || findUniqueClientMatch(state.clients, formValues)?.id || ""
      : activeClientEditorId;
    const existingIndex = state.clients.findIndex((client) => existingId
      ? client.id === existingId
      : source === "clients" && client.name.trim().toLowerCase() === clientName.toLowerCase());
    const payload = {
      id: existingIndex >= 0 ? state.clients[existingIndex].id : `client-${Date.now()}`,
      ...formValues,
      notes: source === "quote" ? state.clients[existingIndex]?.notes || "" : formValues.notes,
      createdAt: existingIndex >= 0 ? state.clients[existingIndex].createdAt : new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      const previous = state.clients[existingIndex];
      state.quoteHistory.forEach((quote) => {
        if (!quote.clientId && getQuoteClient(quote, state.clients)?.id === previous.id) quote.clientId = previous.id;
      });
      if (source === "quote" || state.client.id === previous.id) {
        state.client = { id: payload.id, name: payload.name, contact: payload.contact, cnpj: payload.cnpj };
      }
    }

    if (existingIndex >= 0) {
      state.clients[existingIndex] = payload;
    } else {
      state.clients.unshift(payload);
    }

    if (source === "quote") {
      state.client = { id: payload.id, name: payload.name, contact: payload.contact, cnpj: payload.cnpj };
    } else {
      activeClientEditorId = payload.id;
      fillClientRecordForm(payload);
    }
    persist();
    renderClientFields();
    renderClientsTab();
    renderHistoryTab();
    renderQuoteClientHistory();
    const message = existingIndex >= 0 ? "Cliente atualizado com sucesso." : "Cliente salvo com sucesso.";
    if (source === "quote") setStatusMessage(quoteSaveFeedback, message, "success");
    else setClientsFeedback(message, "success");
  }

  document.getElementById("save-client-button").addEventListener("click", () => {
    saveClientRecord(readClientRecordForm());
  });

  document.getElementById("save-quote-client-button").addEventListener("click", () => {
    saveClientRecord({
      name: state.client.name.trim(),
      contact: formatClientContact(state.client.contact.trim()),
      cnpj: state.client.cnpj.trim(),
    }, "quote");
  });

  document.getElementById("new-client-button").addEventListener("click", () => {
    resetClientRecordForm();
    setClientsFeedback("Formulário limpo para cadastrar um novo contato.", "success");
  });

  document.getElementById("load-current-client-button").addEventListener("click", () => {
    activeClientEditorId = state.client.id || findUniqueClientMatch(state.clients, state.client)?.id || "";
    fillClientRecordForm({
      name: state.client.name,
      contact: state.client.contact,
      cnpj: state.client.cnpj,
      notes: state.clients.find((client) => client.id === activeClientEditorId)?.notes || "",
    });
    setClientsFeedback("Dados do orçamento atual carregados no formulário. Agora é só salvar o contato.", "success");
  });

  let quoteSavePromptOpen = false;
  async function saveCurrentQuote() {
    if (quoteSavePromptOpen) return;
    const workbook = calculateWorkbook(state, config);
    const colorWorkbook = calculateColorPrintWorkbook(state, config);
    const credentialWorkbook = calculateCredentialWorkbook(state, config);
    const readyWorkbook = calculateReadyProductWorkbook(state, config);
    const freeQuoteWorkbook = calculateFreeQuoteWorkbook(state);
    const businessCardWorkbook = calculateBusinessCardWorkbook(state, config);
    const flyerWorkbook = calculateFlyerWorkbook(state, config);
    const linearMeterWorkbook = calculateLinearMeterWorkbook(state, config);
    const m2Workbook = calculateM2WorkbookFromConfig(state, config);
    const resinWorkbook = calculateResinWorkbook(state, config);
    const title = state.client.name.trim() || `Orçamento ${new Date().toLocaleDateString("pt-BR")}`;
    const blockSulfiteWorkbook = calculateBlockWorkbook(state, "sulfite");
    const blockAutocopiativoWorkbook = calculateBlockWorkbook(state, "autocopiativo");
    const entries = collectQuoteEntries(workbook, colorWorkbook, credentialWorkbook, readyWorkbook, freeQuoteWorkbook, businessCardWorkbook, flyerWorkbook, blockSulfiteWorkbook, blockAutocopiativoWorkbook, linearMeterWorkbook, m2Workbook, resinWorkbook);
    if (!entries.length) {
      setMainFeedback("Adicione ao menos um item antes de salvar o orçamento.", "warning");
      setStatusMessage(quoteSaveFeedback, "Adicione ao menos um item antes de salvar o orçamento.", "warning");
      return;
    }
    const subtotal = workbook.totals.totalGeneral + colorWorkbook.totals.totalGeneral + credentialWorkbook.totals.totalGeneral + readyWorkbook.totals.totalGeneral + freeQuoteWorkbook.totals.totalGeneral + businessCardWorkbook.totals.totalGeneral + flyerWorkbook.totals.totalGeneral + blockSulfiteWorkbook.totals.totalGeneral + blockAutocopiativoWorkbook.totals.totalGeneral + linearMeterWorkbook.totals.totalGeneral + m2Workbook.totals.totalGeneral + resinWorkbook.totals.totalGeneral;
    const quoteDiscount = calculateDiscount(subtotal, state.quoteDiscountType, state.quoteDiscountValue);
    const original = state.quoteHistory.find((item) => item.id === state.editingQuoteId);
    let saveMode = "new";
    if (original) {
      const hasServiceOrder = state.serviceOrders.some((order) => order.quoteId === original.id);
      quoteSavePromptOpen = true;
      try {
        const choice = await confirmAppAction({
          kicker: "Salvar orçamento",
          title: hasServiceOrder ? "Como deseja salvar a O.S.?" : "Como deseja salvar?",
          message: hasServiceOrder
            ? "Substituir atualiza o orçamento e a O.S. vinculada, mantendo o número, responsável, etapa e valor já pago. Salvar novo mantém o orçamento e a O.S. atuais."
            : `Deseja substituir o orçamento salvo de "${original.title || original.clientName || "cliente não informado"}" ou criar um novo registro?`,
          confirmLabel: hasServiceOrder ? "Substituir orçamento e O.S." : "Substituir antigo",
          alternativeLabel: hasServiceOrder ? "Salvar novo e manter O.S." : "Salvar novo",
          danger: false,
        });
        if (!choice) return;
        saveMode = choice === true ? "replace" : "new";
      } finally {
        quoteSavePromptOpen = false;
      }
    }
    if (saveMode === "replace" && !state.quoteHistory.some((item) => item.id === original.id)) {
      setMainFeedback("Este orçamento não está mais no histórico. Abra-o novamente antes de salvar.", "warning");
      return;
    }
    const linkedOrder = saveMode === "replace" ? state.serviceOrders.find((order) => order.quoteId === original.id) : null;
    if (linkedOrder && !state.client.name.trim()) {
      setMainFeedback("Informe o cliente antes de atualizar a O.S. vinculada.", "warning");
      return;
    }
    if (linkedOrder && quoteDiscount.total < toMoneyNumber(linkedOrder.paidAmount)) {
      setMainFeedback("O novo total ficou abaixo do valor já pago na O.S. Ajuste o orçamento ou escolha Salvar novo.", "warning");
      return;
    }
    const clientName = state.client.name.trim();
    if (clientName) {
      let client = state.clients.find((item) => item.id === state.client.id) || findUniqueClientMatch(state.clients, state.client);
      if (!client) {
        client = { id: `client-${Date.now()}`, name: clientName, contact: state.client.contact.trim(), cnpj: state.client.cnpj.trim(), notes: "", createdAt: new Date().toISOString() };
        state.clients.unshift(client);
      }
      state.client.id = client.id;
    } else {
      state.client.id = "";
    }
    const summary = createQuoteText(state, workbook, colorWorkbook, credentialWorkbook, readyWorkbook, freeQuoteWorkbook, businessCardWorkbook, flyerWorkbook, blockSulfiteWorkbook, blockAutocopiativoWorkbook, linearMeterWorkbook, m2Workbook, resinWorkbook).split("\n").slice(0, 10).join(" • ");
    const savedQuote = saveQuoteHistoryRecord(state, {
      title,
      clientName,
      clientId: state.client.id,
      total: quoteDiscount.total,
      items: entries.map(({ description, detail, extraDetail, total }) => ({ description, detail, extraDetail: extraDetail || "", total })),
      summary,
      snapshot: createQuoteHistorySnapshot(state),
    }, { mode: saveMode, quoteId: original?.id || "" });
    if (!savedQuote) {
      setMainFeedback("Não foi possível substituir o orçamento. Abra-o novamente e tente outra vez.", "warning");
      return;
    }

    persist();
    renderClientFields();
    renderClientsTab();
    renderHistoryTab();
    if (linkedOrder) renderServiceOrdersTab();
    renderQuoteClientHistory();
    const saveMessage = linkedOrder
      ? `Orçamento e O.S. nº ${linkedOrder.number} atualizados no histórico compartilhado.`
      : saveMode === "replace" ? "Orçamento antigo atualizado no histórico compartilhado." : "Novo orçamento salvo no histórico compartilhado.";
    setMainFeedback(saveMessage, "success");
    setStatusMessage(quoteSaveFeedback, saveMessage, "success");
  }

  document.getElementById("save-history-button").addEventListener("click", saveCurrentQuote);
  document.getElementById("save-quote-button").addEventListener("click", saveCurrentQuote);

  clientsList.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-client-action]");
    if (!button) {
      return;
    }

    const client = state.clients.find((item) => item.id === button.dataset.clientId);
    if (!client) {
      return;
    }

    if (button.dataset.clientAction === "load") {
      state.client = { id: client.id, name: client.name, contact: client.contact, cnpj: client.cnpj };
      persistLocalOnly();
      renderAll();
      setMainFeedback("Cliente carregado no orçamento atual.", "success");
    } else if (button.dataset.clientAction === "edit") {
      activeClientEditorId = client.id;
      fillClientRecordForm(client);
      setClientsFeedback(`Contato "${client.name || "Sem nome"}" carregado para edição.`, "success");
    } else if (button.dataset.clientAction === "delete") {
      if (!(await confirmAppAction({
        kicker: "Exclusão",
        title: "Excluir cliente salvo",
        message: `Deseja realmente excluir o cliente "${client.name || "Sem nome"}" da base compartilhada?`,
        confirmLabel: "Excluir",
        danger: true,
      }))) {
        setMainFeedback("A exclusão do cliente foi cancelada.", "warning");
        return;
      }
      state.clients = state.clients.filter((item) => item.id !== client.id);
      state.quoteHistory.forEach((quote) => {
        if (quote.clientId === client.id) quote.clientId = "";
      });
      if (state.client.id === client.id) state.client.id = "";
      if (activeClientEditorId === client.id) {
        resetClientRecordForm();
      }
      persist();
      renderClientFields();
      renderClientsTab();
      renderHistoryTab();
      renderQuoteClientHistory();
      setClientsFeedback("Contato excluído da base compartilhada.", "warning");
    }
  });

  async function handleHistoryAction(event) {
    const button = event.target.closest("[data-history-action]");
    if (!button) {
      return;
    }

    const item = state.quoteHistory.find((entry) => entry.id === button.dataset.quoteId);
    if (!item) {
      return;
    }

    if (button.dataset.historyAction === "generate-os") {
      if (pendingServiceOrderQuoteIds.has(item.id)) return;
      const memberId = button.closest(".quote-record-card")?.querySelector("[data-os-employee-for]")?.value || "";
      const creator = teamMembers.find((member) => member.id === memberId && member.active !== false);
      if (!creator) {
        setMainFeedback("Selecione um colaborador cadastrado na equipe antes de gerar a O.S.", "warning");
        return;
      }
      const order = createServiceOrderFromQuote(item, state.clients, state.serviceOrders, creator.name);
      if (!order) {
        setMainFeedback("Não foi possível gerar a O.S. Verifique se o orçamento está aprovado, tem cliente identificado e ainda não possui O.S.", "warning");
        return;
      }
      order.createdByMemberId = creator.id;
      order.createdByName = creator.name;
      order.assignedMemberId = creator.id;
      pendingServiceOrderQuoteIds.add(item.id);
      try {
        const reservation = await requestSharedState("POST", { action: "reserve_service_order_number", quoteId: item.id });
        if (!/^\d{5,}-\d{4}$/.test(String(reservation?.number || ""))) throw new Error("invalid-service-order-number");
        order.number = reservation.number;
      } catch {
        setMainFeedback("Não foi possível reservar o número da O.S. na base compartilhada. Tente novamente em instantes.", "warning");
        return;
      } finally {
        pendingServiceOrderQuoteIds.delete(item.id);
      }
      if (state.serviceOrders.some((entry) => entry.quoteId === item.id)) return;
      state.serviceOrders.unshift(order);
      serviceOrderCreationDrafts.delete(item.id);
      clearServiceOrderFilters();
      persist();
      renderAll();
      selectTab("os");
      setStatusMessage(serviceOrdersFeedback, `O.S. nº ${order.number} gerada e enviada para produção.`, "success");
      setMainFeedback(`O.S. nº ${order.number} gerada.`, "success");
    } else if (button.dataset.historyAction === "open-os") {
      const order = state.serviceOrders.find((entry) => entry.quoteId === item.id);
      if (!order) return;
      clearServiceOrderFilters();
      serviceOrderSearchQuery = order.number;
      document.getElementById("os-search").value = order.number;
      renderServiceOrdersTab();
      selectTab("os");
    } else if (button.dataset.historyAction === "load-full") {
      const snapshot = getQuoteHistorySnapshot(item);
      if (!snapshot || (corelBook ? !corelChooseDraft(null, snapshot, item.id) : !applyQuoteHistorySnapshot(state, snapshot))) {
        setMainFeedback("Este item do histórico tem apenas o resumo salvo e não pode ser reaberto por completo.", "warning");
        return;
      }
      state.editingQuoteId = item.id;
      persistLocalOnly();
      renderAll();
      selectTab("orcamento");
      setMainFeedback("Orçamento salvo carregado. Ao salvar, escolha entre substituir o antigo ou criar um novo.", "success");
    } else if (button.dataset.historyAction === "load-client") {
      const client = getQuoteClient(item, state.clients);
      state.client = client
        ? { id: client.id, name: client.name, contact: client.contact, cnpj: client.cnpj }
        : { id: "", name: item.clientName || "", contact: "", cnpj: "" };
      state.editingQuoteId = "";
      persistLocalOnly();
      renderAll();
      setMainFeedback("Cliente do histórico carregado no orçamento atual.", "success");
    } else if (button.dataset.historyAction === "copy") {
      navigator.clipboard.writeText(item.summary || item.title || "").catch(() => {});
      setMainFeedback("Resumo do histórico copiado.", "success");
    } else if (button.dataset.historyAction === "delete") {
      if (state.serviceOrders.some((order) => order.quoteId === item.id)) {
        setMainFeedback("Este orçamento possui uma O.S. vinculada e não pode ser excluído.", "warning");
        return;
      }
      if (!(await confirmAppAction({
        kicker: "Exclusão",
        title: "Excluir item do histórico",
        message: `Deseja realmente excluir o histórico "${item.title || "Orçamento salvo"}"?`,
        confirmLabel: "Excluir",
        danger: true,
      }))) {
        setMainFeedback("A exclusão do histórico foi cancelada.", "warning");
        return;
      }
      state.quoteHistory = state.quoteHistory.filter((entry) => entry.id !== item.id);
      if (state.editingQuoteId === item.id) state.editingQuoteId = "";
      persist();
      renderClientsTab();
      renderHistoryTab();
      renderQuoteClientHistory();
      setMainFeedback("Item removido do histórico.", "warning");
    }
  }
  historyList.addEventListener("click", handleHistoryAction);
  quoteClientHistory.addEventListener("click", handleHistoryAction);
  const rememberServiceOrderCreationDraft = (event) => {
    const quoteId = event.target.dataset.osEmployeeFor;
    if (quoteId) serviceOrderCreationDrafts.set(quoteId, event.target.value);
  };
  historyList.addEventListener("input", rememberServiceOrderCreationDraft);
  historyList.addEventListener("change", rememberServiceOrderCreationDraft);
  quoteClientHistory.addEventListener("input", rememberServiceOrderCreationDraft);
  quoteClientHistory.addEventListener("change", rememberServiceOrderCreationDraft);

  function handleQuoteStatusChange(event) {
    const quoteId = event.target.dataset.quoteStatus;
    if (!quoteId) return;
    const quote = state.quoteHistory.find((item) => item.id === quoteId);
    if (!quote) return;
    if (state.serviceOrders.some((order) => order.quoteId === quote.id)) {
      renderHistoryTab();
      renderQuoteClientHistory();
      setMainFeedback("A situação deste orçamento está vinculada a uma O.S. gerada.", "warning");
      return;
    }
    const previousStatus = normalizeQuoteStatus(quote.status);
    quote.status = normalizeQuoteStatus(event.target.value);
    if (quote.status === "Aprovado" && previousStatus !== "Aprovado") quote.approvedAt = new Date().toISOString();
    if (quote.status !== "Aprovado") quote.approvedAt = "";
    persist();
    renderClientsTab();
    renderHistoryTab();
    renderQuoteClientHistory();
    setMainFeedback(`Orçamento marcado como ${quote.status.toLowerCase()}.`, "success");
  }
  historyList.addEventListener("change", handleQuoteStatusChange);
  quoteClientHistory.addEventListener("change", handleQuoteStatusChange);

  document.getElementById("os-select-visible").addEventListener("click", () => {
    serviceOrdersList.querySelectorAll("[data-os-select]").forEach((input) => selectedServiceOrderIds.add(input.dataset.osSelect));
    renderServiceOrdersTab();
  });
  document.getElementById("os-clear-selection").addEventListener("click", () => {
    selectedServiceOrderIds.clear();
    renderServiceOrdersTab();
  });
  printSelectedServiceOrdersButton.addEventListener("click", () => {
    printServiceOrders(state.serviceOrders.filter((order) => selectedServiceOrderIds.has(order.id)));
  });

  document.getElementById("team-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = {
      name: document.getElementById("team-name").value,
      password: document.getElementById("team-password").value,
      adminPassword: document.getElementById("team-admin-password").value,
    };
    try {
      const result = await requestTeamAction("save_team_member", fields);
      applyTeamMembers(result.members);
      form.reset();
      setStatusMessage(teamFeedback, "Colaborador cadastrado na equipe.", "success");
    } catch (error) {
      setStatusMessage(teamFeedback, error.message, "error");
    }
  });

  teamList.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-team-action]");
    if (!button) return;
    const card = button.closest("[data-team-id]");
    const member = teamMembers.find((entry) => entry.id === card?.dataset.teamId);
    const adminInput = document.getElementById("team-admin-password");
    if (!member || !adminInput.value) {
      setStatusMessage(teamFeedback, "Informe a senha das configurações para administrar a equipe.", "warning");
      return;
    }
    try {
      const result = button.dataset.teamAction === "toggle"
        ? await requestTeamAction("toggle_team_member", { memberId: member.id, active: member.active === false, adminPassword: adminInput.value })
        : await requestTeamAction("save_team_member", {
          memberId: member.id,
          name: card.querySelector("[data-team-name]").value,
          password: card.querySelector("[data-team-password]").value,
          adminPassword: adminInput.value,
        });
      adminInput.value = "";
      applyTeamMembers(result.members);
      setStatusMessage(teamFeedback, "Cadastro da equipe atualizado.", "success");
    } catch (error) {
      setStatusMessage(teamFeedback, error.message, "error");
    }
  });

  document.getElementById("team-sales-member-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const access = {
      mode: "member",
      memberId: document.getElementById("team-sales-member").value,
      password: document.getElementById("team-sales-member-password").value,
    };
    try {
      await loadSalesDashboard(access);
      document.getElementById("team-sales-member-password").value = "";
      setStatusMessage(teamSalesFeedback, "Métricas carregadas.", "success");
    } catch (error) {
      setStatusMessage(teamSalesFeedback, error.message, "error");
    }
  });

  document.getElementById("team-sales-admin-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const access = { mode: "admin", password: document.getElementById("team-sales-admin-password").value };
    try {
      await loadSalesDashboard(access);
      document.getElementById("team-sales-admin-password").value = "";
      setStatusMessage(teamSalesFeedback, "Acompanhamento geral carregado.", "success");
    } catch (error) {
      setStatusMessage(teamSalesFeedback, error.message, "error");
    }
  });

  document.getElementById("team-sales-logout").addEventListener("click", () => {
    clearSalesAccess();
    setStatusMessage(teamSalesFeedback, "Acesso encerrado.", "success");
  });

  document.getElementById("team-sales-refresh").addEventListener("click", () => {
    void refreshSalesDashboard();
  });

  document.getElementById("team-sales-month").addEventListener("change", async (event) => {
    if (!salesAccess) return;
    try {
      await loadSalesDashboard(salesAccess, event.target.value);
    } catch (error) {
      setStatusMessage(teamSalesFeedback, error.message, "error");
    }
  });

  teamSalesDashboard.addEventListener("click", async (event) => {
    const monthButton = event.target.closest("[data-sales-month]");
    if (monthButton && salesAccess) {
      try {
        await loadSalesDashboard(salesAccess, monthButton.dataset.salesMonth);
      } catch (error) {
        setStatusMessage(teamSalesFeedback, error.message, "error");
      }
      return;
    }
    const requestButton = event.target.closest("[data-counter-sale-request]");
    if (requestButton && salesAccess?.mode === "member") {
      const saleId = requestButton.dataset.counterSaleRequest;
      const reason = requestButton.closest(".team-sales-entry")?.querySelector("[data-counter-sale-reason]")?.value.trim() || "";
      if (reason.length < 3) {
        setStatusMessage(teamSalesFeedback, "Explique o motivo da solicitação em pelo menos 3 caracteres.", "warning");
        return;
      }
      requestButton.disabled = true;
      try {
        await requestTeamAction("request_counter_sale_deletion", { ...salesAccess, saleId, reason });
        await loadSalesDashboard(salesAccess, salesReport?.month);
        setStatusMessage(teamSalesFeedback, "Solicitação enviada ao ADM. A venda continua nos totais até a análise.", "success");
      } catch (error) {
        requestButton.disabled = false;
        if (error.status === 401) clearSalesAccess();
        setStatusMessage(teamSalesFeedback, error.message, "error");
      }
      return;
    }
    const reviewButton = event.target.closest("[data-counter-review]");
    if (!reviewButton || salesAccess?.mode !== "admin") return;
    const decision = reviewButton.dataset.counterReview;
    const confirmed = await confirmAppAction({
      kicker: "Solicitação de exclusão",
      title: decision === "delete" ? "Excluir venda de balcão" : "Manter venda de balcão",
      message: decision === "delete" ? "A venda será retirada dos totais mensais. Confirma a exclusão?" : "A solicitação será encerrada e a venda continuará nos totais. Confirma?",
      confirmLabel: decision === "delete" ? "Excluir venda" : "Manter venda",
      danger: decision === "delete",
    });
    if (!confirmed) return;
    reviewButton.disabled = true;
    try {
      await requestTeamAction("review_counter_sale_deletion", { ...salesAccess, saleId: reviewButton.dataset.saleId, decision });
      await loadSalesDashboard(salesAccess, salesReport?.month);
      setStatusMessage(teamSalesFeedback, decision === "delete" ? "Venda excluída dos totais." : "Venda mantida; solicitação encerrada.", "success");
    } catch (error) {
      reviewButton.disabled = false;
      if (error.status === 401) clearSalesAccess();
      setStatusMessage(teamSalesFeedback, error.message, "error");
    }
  });

  document.getElementById("team-counter-sale-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (salesAccess?.mode !== "member") return;
    const form = event.currentTarget;
    const date = document.getElementById("team-counter-sale-date").value;
    try {
      await requestTeamAction("add_counter_sale", {
        ...salesAccess,
        date,
        description: document.getElementById("team-counter-sale-description").value,
        customerName: document.getElementById("team-counter-sale-customer").value,
        amount: document.getElementById("team-counter-sale-amount").value,
      });
      await loadSalesDashboard(salesAccess, date.slice(0, 7));
      form.reset();
      document.getElementById("team-counter-sale-date").value = salesReport.today;
      setStatusMessage(teamSalesFeedback, "Venda de balcão registrada.", "success");
    } catch (error) {
      if (error.status === 401) clearSalesAccess();
      setStatusMessage(teamSalesFeedback, error.message, "error");
    }
  });

  serviceOrdersList.addEventListener("change", (event) => {
    const selectedEmployeeId = event.target.dataset.osEmployee;
    if (selectedEmployeeId) {
      serviceOrderEmployeeDrafts.set(selectedEmployeeId, event.target.value);
      return;
    }
    const selectedId = event.target.dataset.osSelect;
    if (selectedId) {
      if (event.target.checked) selectedServiceOrderIds.add(selectedId);
      else selectedServiceOrderIds.delete(selectedId);
      printSelectedServiceOrdersButton.disabled = selectedServiceOrderIds.size === 0;
      printSelectedServiceOrdersButton.textContent = `Imprimir selecionadas (${selectedServiceOrderIds.size})`;
      return;
    }
    const paymentOrderId = event.target.dataset.osPaid;
    if (paymentOrderId) {
      const order = state.serviceOrders.find((item) => item.id === paymentOrderId);
      if (!order) return;
      if (!updateServiceOrderPayment(order, parseCurrencyCentsInput(event.target.value))) {
        const payment = getServiceOrderPayment(order);
        event.target.value = formatCurrency(payment.paidAmount);
        const balanceOutput = event.target.closest(".service-order-card")?.querySelector("[data-os-balance]");
        if (balanceOutput) balanceOutput.textContent = formatCurrency(payment.balanceDue);
        setStatusMessage(serviceOrdersFeedback, "Informe um valor pago entre zero e o total da O.S.", "warning");
        return;
      }
      const payment = getServiceOrderPayment(order);
      const card = event.target.closest(".service-order-card");
      event.target.value = formatCurrency(payment.paidAmount);
      card.querySelector("[data-os-paid-display]").textContent = formatCurrency(payment.paidAmount);
      card.querySelector("[data-os-balance-display]").textContent = formatCurrency(payment.balanceDue);
      card.querySelector("[data-os-balance]").textContent = formatCurrency(payment.balanceDue);
      persist();
      setStatusMessage(serviceOrdersFeedback, `Pagamento da O.S. nº ${order.number} atualizado.`, "success");
      return;
    }
    const orderId = event.target.dataset.osStatus;
    if (!orderId) return;
    const order = state.serviceOrders.find((item) => item.id === orderId);
    if (!order || !updateServiceOrderStatus(order, event.target.value)) return;
    persist();
    renderServiceOrdersTab();
    setStatusMessage(serviceOrdersFeedback, `O.S. nº ${order.number}: ${order.status.toLowerCase()}.`, "success");
  });

  serviceOrdersList.addEventListener("input", (event) => {
    const orderId = event.target.dataset.osEmployee;
    if (orderId) serviceOrderEmployeeDrafts.set(orderId, event.target.value);
    const paymentOrderId = event.target.dataset.osPaid;
    if (paymentOrderId) {
      event.target.value = formatCurrencyCentsInput(event.target.value);
      event.target.setSelectionRange(event.target.value.length, event.target.value.length);
      const order = state.serviceOrders.find((item) => item.id === paymentOrderId);
      const output = event.target.closest(".service-order-card")?.querySelector("[data-os-balance]");
      if (order && output) output.textContent = formatCurrency(getServiceOrderPayment({ ...order, paidAmount: parseCurrencyCentsInput(event.target.value) }).balanceDue);
    }
  });

  serviceOrdersList.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-os-action]");
    if (!button) return;
    const order = state.serviceOrders.find((item) => item.id === button.dataset.orderId);
    if (!order) return;
    if (button.dataset.osAction === "save-employee") {
      if (pendingEmployeeChanges.has(order.id)) return;
      const card = button.closest(".service-order-card");
      const memberId = card?.querySelector("[data-os-employee]")?.value || "";
      const creatorPassword = card?.querySelector("[data-os-creator-password]")?.value || "";
      if (!memberId || !creatorPassword) {
        setStatusMessage(serviceOrdersFeedback, "Selecione o novo responsável e informe a senha de quem criou a O.S.", "warning");
        return;
      }
      pendingEmployeeChanges.add(order.id);
      button.disabled = true;
      try {
        const result = await requestTeamAction("change_os_employee", { orderId: order.id, memberId, creatorPassword });
        order.employeeName = result.order.employeeName;
        order.assignedMemberId = result.order.assignedMemberId;
        order.createdByMemberId = result.order.createdByMemberId;
        order.createdByName = result.order.createdByName;
        order.updatedAt = result.order.updatedAt;
        serviceOrderEmployeeDrafts.delete(order.id);
        persist();
        renderServiceOrdersTab();
        setStatusMessage(serviceOrdersFeedback, `Responsável da O.S. nº ${order.number} atualizado.`, "success");
      } catch (error) {
        setStatusMessage(serviceOrdersFeedback, error.message, "error");
      } finally {
        pendingEmployeeChanges.delete(order.id);
        button.disabled = false;
        if (card) card.querySelector("[data-os-creator-password]").value = "";
      }
    } else if (button.dataset.osAction === "open-quote") {
      const quote = state.quoteHistory.find((item) => item.id === order.quoteId);
      const snapshot = getQuoteHistorySnapshot(quote);
      if (!snapshot || (corelBook ? !corelChooseDraft(null, snapshot, quote.id) : !applyQuoteHistorySnapshot(state, snapshot))) {
        setStatusMessage(serviceOrdersFeedback, "Este orçamento antigo não possui dados completos para reabertura.", "warning");
        return;
      }
      state.editingQuoteId = quote.id;
      persistLocalOnly();
      renderAll();
      selectTab("orcamento");
      setMainFeedback(`Orçamento da O.S. nº ${order.number} carregado para consulta.`, "success");
    } else if (button.dataset.osAction === "print") {
      printServiceOrders([order]);
    }
  });

  const dropzone = document.getElementById("pdf-dropzone");
  ["dragenter", "dragover"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropzone.classList.add("is-dragging");
    });
  });

  ["dragleave", "drop"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropzone.classList.remove("is-dragging");
    });
  });

  dropzone.addEventListener("drop", async (event) => {
    const files = event.dataTransfer?.files;
    if (files?.length) {
      await importPdfFiles(files);
    }
  });

  function setupCorelDrawHandoff() {
    const originalHash = window.location.hash;
    let handoff;
    let error;
    try {
      handoff = parseCorelDrawHandoff(originalHash);
    } catch (err) {
      error = err.message;
    }
    if (!handoff && !error) return;
    if (corelBook) {
      corelSay("Este link é da macro antiga. Use a nova macro para enviar à fila de aprovação.");
      return;
    }
    document.querySelector(".corel-legacy-handoff")?.remove();

    const banner = document.createElement("section");
    banner.className = "corel-handoff corel-legacy-handoff";
    banner.setAttribute("aria-label", "Importação do CorelDRAW");
    const title = document.createElement("strong");
    const feedback = document.createElement("p");
    feedback.setAttribute("role", "status");
    const row = document.createElement("div");
    row.className = "corel-handoff-buttons";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "button";
    cancel.textContent = "Descartar";
    banner.append(title, feedback, row);
    row.append(cancel);
    const mount = document.querySelector(".tab-panel")?.parentElement;
    if (!mount) return;
    mount.before(banner);

    const clearFragment = () => {
      if (window.location.hash === originalHash) {
        window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      }
    };
    cancel.addEventListener("click", () => { clearFragment(); banner.remove(); });

    if (error) {
      title.textContent = "Não foi possível ler o envio do CorelDRAW";
      feedback.textContent = error;
      return;
    }

    selectTab(handoff.tab);
    const tabLabel = CORELDRAW_TABS[handoff.tab].label;
    const measure = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });
    const dimensions = `${measure.format(handoff.widthMm / 10)} × ${measure.format(handoff.heightMm / 10)} cm`;
    title.textContent = `CorelDRAW → ${tabLabel}`;
    feedback.textContent = `${dimensions} · ${measure.format(handoff.quantity)} un. Revise o produto e o acabamento na aba depois de adicionar.`;
    const add = document.createElement("button");
    add.type = "button";
    add.className = "button button-primary";
    add.textContent = "Adicionar ao rascunho";
    row.prepend(add);

    add.addEventListener("click", async () => {
      add.disabled = true;
      cancel.disabled = true;
      try {
        const commit = () => {
          // Another tab may have edited the draft after this tab opened.
          // Reload the latest draft immediately before appending.
          const raw = window.localStorage.getItem(STORAGE_KEYS.state);
          const latest = raw === null ? deepClone(state) : mergeState(JSON.parse(raw));
          const result = appendCorelDrawDraft(latest, handoff);
          if (result.added) {
            latest.corelDraftRevision = `${handoff.tab}:${handoff.id}`;
            saveToStorage(STORAGE_KEYS.state, latest);
          }
          corelRevisionSeen = latest.corelDraftRevision || "";
          Object.assign(state, latest);
          return result;
        };
        const result = window.navigator.locks
          ? await window.navigator.locks.request("graficalc-corel-draft", commit)
          : commit();
        clearFragment();
        renderAll();
        selectTab(handoff.tab);
        add.remove();
        cancel.textContent = "Fechar";
        feedback.textContent = result.added
          ? `Linha adicionada: ${dimensions} · ${measure.format(handoff.quantity)} un. Termine o orçamento em ${tabLabel}.`
          : "Este envio já está no rascunho. Nenhuma linha foi duplicada.";
        const importedRow = document.querySelector(`[data-${result.rowAttr}-row-index="${result.index}"]`);
        importedRow?.scrollIntoView({ block: "nearest" });
      } catch {
        feedback.textContent = "Não foi possível concluir a importação. Confira o rascunho antes de tentar novamente.";
        add.disabled = false;
      } finally {
        cancel.disabled = false;
      }
    });
  }

  let corelRail, corelSelector, corelNotice;

  function corelSay(text) {
    if (corelNotice) corelNotice.textContent = text;
  }

  function corelWriteBook(book) {
    // Single atomic storage write. A file in the inbox is never removed before this succeeds.
    localStorage.setItem(COREL_BOOK_KEY, JSON.stringify(book));
    corelBook = book;
  }

  function corelDraftLabel(draft) {
    return `${draft.snapshot.client?.name?.trim() || "Sem cliente"} · ${draft.id.slice(-6).toUpperCase()}`;
  }

  function corelRenderRail() {
    if (!corelSelector || !corelBook) return;
    corelSelector.replaceChildren(...[...corelBook.drafts]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map((draft) => new Option(corelDraftLabel(draft), draft.id)));
    corelSelector.value = corelBook.active;
  }

  function corelShowActive() {
    const record = corelBook.drafts.find((draft) => draft.id === corelBook.active);
    applyQuoteHistorySnapshot(state, record.snapshot);
    state.editingQuoteId = record.quoteId || "";
    selectedRowIds.clear();
    corelRenderRail();
  }

  function corelChooseDraft(id, source = null, historyId = "") {
    if (!corelBook) return false;
    try {
      const next = deepClone(corelBook);
      corelSaveDraftInBook(next, state);
      if (!id) {
        if (next.drafts.length >= COREL_BOOK_MAX) throw new Error("Limite local de rascunhos atingido.");
        const blank = createDefaultState();
        blank.company = deepClone(state.company);
        if (source && !applyQuoteHistorySnapshot(blank, source)) return false;
        blank.editingQuoteId = historyId;
        const newDraft = corelDraftRecord(blank);
        next.drafts.push(newDraft);
        id = newDraft.id;
      }
      if (!next.drafts.some((draft) => draft.id === id)) throw new Error("Rascunho não encontrado.");
      next.active = id;
      corelWriteBook(next);
      corelShowActive();
      renderAll();
      return true;
    } catch (error) {
      corelSay(error.message || "Não foi possível salvar antes de trocar de orçamento.");
      corelRenderRail();
      return false;
    }
  }

  async function corelInitBook() {
    if (corelBook) return true;
    if (!await corelAcquireEditor()) return false;
    const existing = corelReadBook(localStorage.getItem(COREL_BOOK_KEY));
    if (existing) {
      corelBook = existing;
      corelShowActive();
      renderAll();
      return true;
    }
    const draft = corelDraftRecord(state);
    corelWriteBook({ version: 2, workspace: corelNewId(), active: draft.id, drafts: [draft] });
    return true;
  }

  let corelReviewToken = localStorage.getItem(COREL_REVIEW_TOKEN) || "";
  let corelReviewItems = [], corelReviewBusy = false, corelReviewRender, corelLastCatalog = "";
  const corelReviewChosen = new Set();

  async function corelReviewRequest(action,data={},token=corelReviewToken) {
    const response=await fetch("/api/corel-inbox",{
      method:"POST",headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},
      body:JSON.stringify({action,...data}),cache:"no-store",signal:AbortSignal.timeout(12000),
    });
    const payload=await response.json().catch(()=>({}));
    if (!response.ok) throw Object.assign(new Error(payload.error || "A fila está indisponível."),{status:response.status});
    return payload;
  }

  async function corelFetchReviews() {
    if (!corelReviewToken || corelReviewBusy || document.hidden) return;
    corelReviewBusy=true;
    try {
      const catalog=corelReviewCatalog(config), wire=JSON.stringify(catalog);
      if(wire!==corelLastCatalog && sharedBootstrapComplete) {
        await corelReviewRequest("sync-catalog",{catalog});
        corelLastCatalog=wire;
      }
      const {items}=await corelReviewRequest("list");
      const local=new Set(corelBook?.reviewReceipts || []);
      const retry=items.filter(x=>local.has(x.id)).map(x=>x.id);
      corelReviewItems=items.filter(x=>!local.has(x.id));
      for (const id of corelReviewChosen) if (!corelReviewItems.some(x=>x.id===id)) corelReviewChosen.delete(id);
      corelReviewRender?.();
      if(retry.length) await corelReviewRequest("ack",{ids:retry});
    } catch(error) {
      corelSay(error.status===401?"Código do Corel revogado. Gere outro para esta estação.":"Não consegui atualizar a fila. O orçamento não foi alterado.");
    } finally {corelReviewBusy=false;}
  }

  async function corelAcceptReviews(mode) {
    if(corelReviewBusy) return;
    const items=corelReviewItems.filter(x=>corelReviewChosen.has(x.id));
    if(!items.length) {corelSay("Selecione as medidas que quer aplicar."); return;}
    corelReviewBusy=true;
    try {
      if(!await corelInitBook()) return;
      if(mode==="new" && corelReviewHasDraft(state)) {
        const accepted=await confirmAppAction({
          kicker:"Novo orçamento",
          title:"Excluir o rascunho atual?",
          message:`O rascunho de ${state.client.name || "cliente sem nome"} e seus itens serão descartados. As ${items.length} medida(s) selecionada(s) entrarão no novo orçamento. Nada já salvo no histórico será excluído.`,
          confirmLabel:"Descartar rascunho e abrir novo",danger:true,
        });
        if(!accepted)return;
      }
      const result=corelApplyReviewBatch(corelBook,state,items,mode,config,mode==="new"?corelNewId():"");
      corelWriteBook(result.next);
      // Durable local commit first. A network timeout cannot cause a second import on retry.
      const handled=new Set(result.ids);
      corelReviewItems=corelReviewItems.filter(x=>!handled.has(x.id));
      for(const id of handled) corelReviewChosen.delete(id);
      corelShowActive();
      renderAll();
      if(items.every(x=>x.tab===items[0].tab)) selectTab(items[0].tab);
      corelReviewRender?.();
      corelSay(`${result.added} peça(s) aplicada(s) ao ${mode==="new"?"novo orçamento":"orçamento atual"}.`);
      try {await corelReviewRequest("ack",{ids:result.ids});} catch { /* Retry on the next refresh. */ }
    } catch(error) {
      corelSay(error.message || "Não foi possível aplicar. As medidas continuam pendentes.");
    } finally { corelReviewBusy=false; }
  }

  function setupCorelReview() {
    if (!navigator.locks) return;
    const mount = document.querySelector(".tab-panel")?.parentElement;
    if (!mount) return;
    corelRail=document.createElement("section");
    corelRail.className="corel-handoff corel-review";
    corelRail.setAttribute("aria-label","Medidas do Corel pendentes");
    corelNotice=document.createElement("p");
    corelNotice.setAttribute("role","status");
    const title=document.createElement("strong"), list=document.createElement("div"), actions=document.createElement("div");
    list.className="corel-review-list";
    actions.className="corel-handoff-buttons";
    const btn=(name,run,primary=false)=>{
      const b=document.createElement("button");
      b.type="button";b.className=primary?"button button-primary":"button";b.textContent=name;
      b.addEventListener("click",run);return b;
    };
    const current=btn("Aplicar ao orçamento atual",()=>void corelAcceptReviews("current"),true);
    const start=btn("Descartar rascunho e abrir novo",()=>void corelAcceptReviews("new"));
    const all=btn("Selecionar todas",()=>{
      const cat=corelReviewCatalog(config);
      for(const item of corelReviewItems) {try {corelReviewJob(item,cat);corelReviewChosen.add(item.id);}catch{}}
      corelReviewRender(true);
    });
    const renew=btn("Configurar Corel (uma vez)", ()=>{
      const form=document.createElement("dialog");
      form.setAttribute("aria-label","Configurar Corel");
      const note=document.createElement("p");
      note.textContent="Use a senha das configurações para gerar um código desta estação. Cole o código no Corel apenas no primeiro envio. Nenhuma pasta é necessária.";
      const pw=document.createElement("input");
      pw.type="password";pw.autocomplete="current-password";pw.setAttribute("aria-label","Senha das configurações");
      const create=btn("Gerar código",async()=>{
        if(corelReviewToken && !window.confirm("Substituir a configuração deste navegador? As pendências da caixa anterior não serão transferidas."))return;
        if(!pw.value)return;
        create.disabled=true;
        try {
          const {readToken,sendToken}=await corelReviewRequest("register",{password:pw.value,catalog:corelReviewCatalog(config)},"");
          pw.value="";
          localStorage.setItem(COREL_REVIEW_TOKEN,readToken);
          corelReviewToken=readToken;
          corelLastCatalog="";
          corelReviewItems=[];
          corelReviewChosen.clear();
          const out=document.createElement("input");
          out.readOnly=true;out.value=sendToken;out.setAttribute("aria-label","Código para colar no Corel");
          note.textContent="Copie o código abaixo e cole no Corel. Ele só permite enviar medidas, não ver seus orçamentos.";
          form.replaceChildren(note,out,btn("Copiar código",async()=>{try{await navigator.clipboard.writeText(sendToken);note.textContent="Copiado. Cole no Corel no primeiro envio.";}catch{out.select();}}),btn("Fechar",()=>form.close()));
          out.select();
          void corelFetchReviews();
        } catch(error) {note.textContent=error.message;} finally {create.disabled=false;}
      },true);
      form.addEventListener("close",()=>{pw.value="";form.remove();});
      form.append(note,pw,create,btn("Cancelar",()=>form.close()));
      document.body.append(form);form.showModal();pw.focus();
    });
    corelSelector=document.createElement("select");
    corelSelector.setAttribute("aria-label","Rascunho ativo");
    corelSelector.addEventListener("change",()=>corelChooseDraft(corelSelector.value));
    const count=()=>{
      current.disabled=start.disabled=!corelReviewChosen.size;
      current.textContent=`Aplicar ao atual (${corelReviewChosen.size})`;
    };
    corelReviewRender=(force=false)=>{
      const catalog=corelReviewCatalog(config);
      const key=JSON.stringify(corelReviewItems.map(x=>[x.id,x.product,x.media]));
      title.textContent=`Medidas do Corel · ${corelReviewItems.length} pendente(s)`;
      renew.textContent=corelReviewToken?"Configuração do Corel":"Configurar Corel (uma vez)";
      corelSelector.hidden=!corelBook || corelBook.drafts.length<2;
      if(!force&&list.dataset.rendered===key) {count();return;}
      list.dataset.rendered=key;
      list.replaceChildren();
      for(const item of corelReviewItems) {
        const line=document.createElement("label"), mark=document.createElement("input"), detail=document.createElement("span");
        mark.type="checkbox";mark.checked=corelReviewChosen.has(item.id);
        const label=CORELDRAW_TABS[item.tab]?.label||"Item do Corel";
        try {
          const row=corelReviewJob(item,catalog);
          const pt=new Intl.NumberFormat("pt-BR",{maximumFractionDigits:3});
          detail.textContent=[label,`${pt.format(row.widthMm/10)} × ${pt.format(row.heightMm/10)} cm · ${pt.format(row.quantity)} un.`,row.product?.label,row.media?.label].filter(Boolean).join(" · ");
        } catch(error) {detail.textContent=`${label} · ${error.message}`;mark.disabled=true;}
        mark.addEventListener("change",()=>{if(mark.checked)corelReviewChosen.add(item.id);else corelReviewChosen.delete(item.id);count();});
        line.append(mark,detail);list.append(line);
      }
      count();
    };
    actions.append(all,current,start,corelSelector,renew);
    corelRail.append(title,list,actions,corelNotice);
    mount.before(corelRail);corelRenderRail();corelReviewRender(true);
    if(!corelReviewToken)corelSay("Configure na primeira vez. Depois, o Corel envia direto, sem abrir abas e sem alterar o rascunho.");
    window.setInterval(()=>void corelFetchReviews(),8000);
    window.addEventListener("focus",()=>void corelFetchReviews());
    void corelFetchReviews();
  }

  const refreshCredentialRowsFromBrowserRestore = () => {
    if (isUserEditing()) sharedRenderPending = true;
    else renderRowsAndSummary();
  };

  renderAll();
  setupCorelReview();
  setupCorelDrawHandoff();
  window.addEventListener("hashchange", setupCorelDrawHandoff);
  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEYS.state) return;
    const revision = corelDraftRevision(event.newValue);
    if (revision && revision !== corelRevisionSeen) showNewDraftInAnotherTab();
  });
  window.setTimeout(refreshCredentialRowsFromBrowserRestore, 250);
  void refreshTeamMembers().catch(() => setStatusMessage(teamFeedback, "Não foi possível carregar a equipe agora.", "warning"));
  bootstrapSharedState()
    .catch(() => {
      sharedBootstrapComplete = true;
      setSyncStatus("Não foi possível conectar a base compartilhada agora. O app segue disponível nesta máquina.", "error");
    })
    .finally(() => {
      if (isUserEditing()) sharedRenderPending = true;
      else renderAll();
      window.setTimeout(refreshCredentialRowsFromBrowserRestore, 100);
    });
  startSharedRefresh();
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  initApp().catch(() => {});
}


















































