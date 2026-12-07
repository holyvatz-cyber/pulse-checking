/* Konfigurace aplikace – upravte zde, ne v kódu. */
window.CI_CONFIG = {
  plant: 'Krupka',
  plantFrom: 'z Krupky',   /* pro české věty („245 Pulse Checků z Krupky“) */
  company: 'Knauf Insulation',

  /* Volitelné logo do PPTX (PNG/SVG v repozitáři, např. 'assets/logo.png').
     Funguje jen při spuštění z webového serveru (GitHub Pages), ne z file://. */
  logo: null,

  /* 25 konceptů CI Assessment Frameworku 2024 (R2.7). Pořadí = pořadí v grafech. */
  concepts: {
    '1a': ['Vize a mise', 'Vision & Mission'],
    '1b': ['Strategie a plánování', 'Strategy & Planning'],
    '1c': ['Hlas zákazníka', 'Voice of the Customer'],
    '1d': ['Přezkoumání výkonnosti podniku', 'Business Performance Reviewing'],
    '1e': ['Denní řízení procesů', 'Daily Management Process'],
    '1f': ['Interní komunikace', 'Internal Communication'],
    '2a': ['Identifikace a eliminace NVA', 'Identify & Eliminate NVA'],
    '2b': ['Organizace pracoviště (5S)', 'Workplace Organisation (5S)'],
    '2c': ['Řízení procesů', 'Process Control'],
    '2d': ['Údržba zařízení', 'Equipment Care'],
    '2e': ['Řízení skladů', 'Warehouse Management'],
    '3a': ['Nábor a zácvik', 'Recruitment & Onboarding'],
    '3b': ['Osobní rozvoj', 'Personal Development'],
    '3c': ['Zmocnění týmů', 'Empowered Teams'],
    '3d': ['Odměny a uznání', 'Reward & Recognition'],
    '3e': ['Zaměstnanecká pohoda', 'Employee Wellbeing'],
    '4a': ['Principy vedení', 'Leadership Principles'],
    '4b': ['Chování dle hodnot Knauf', 'Behaviours Driven by Knauf Values'],
    '4c': ['Leader Standard Work', 'Leader Standard Work'],
    '4d': ['Vedení koučováním', 'Leading by Coaching'],
    '5a': ['Řešení problémů', 'Problem Solving'],
    '5b': ['Proces zlepšovacích nápadů (IIP)', 'Improvement Ideas Process (IIP)'],
    '5c': ['Zlepšovací iniciativy', 'Improvement Initiatives'],
    '5d': ['Optimalizace podnikových procesů', 'Business Process Optimisation'],
    '5e': ['Benchmarking a sdílení praxe', 'Benchmarking & Sharing Good Practices']
  },

  /* Oblasti závodu. Pracoviště z POKA (sloupec Location Name) se přiřadí k první
     oblasti, jejíž klíč se v názvu vyskytuje. Co nesedí nikam, jde do „Ostatní“. */
  areas: [
    { cs: 'Horký konec', en: 'Hot End', keys: ['100HE', '110_', '120_', '130_', '140_', '150_'] },
    { cs: 'Studený konec', en: 'Cold End', keys: ['200CE', '210_', '220_', '250', '260_'] },
    { cs: 'Foukačka / BW', en: 'Blowing Wool', keys: ['300CE', '310'] },
    { cs: 'Recyklace', en: 'Recycling', keys: ['400CE'] },
    { cs: 'Sklady, expedice', en: 'Warehouse & dispatch', keys: ['700SC'] },
    { cs: 'Laboratoř', en: 'Laboratory', keys: ['Laborat'] },
    { cs: 'Vedení / podpora', en: 'Management / support', keys: ['KK_Krupka', 'Plant Management', 'Nevýrobní'], management: true }
  ],

  /* Popisky „Úroveň zralosti“ z Pulse Checku → škála 0–5 Frameworku.
     Pozor: popisky nemají ekvivalent úrovně 2. */
  maturity: {
    'Nezačato': 0,
    'Fáze učení': 1,
    'Děláme to dobře': 3,
    'Jsme pokročilí': 4,
    'Jsme v tom nejlepší v Knauf': 5
  },
  maturityEn: {
    'Nezačato': 'Not started',
    'Fáze učení': 'Learning phase',
    'Děláme to dobře': 'We do it well',
    'Jsme pokročilí': 'We are advanced',
    'Jsme v tom nejlepší v Knauf': 'Best in Knauf'
  },

  /* Sebehodnocení = průměr číselných odpovědí na kontrolní otázky (0–5).
     Obrácené otázky (vysoká hodnota = špatně) se pro skóre převrací (5 − x).
     Index otázky je od 0 v pořadí šablony. */
  reversed: { '5a': [3] },

  /* Převod starších odpovědí Ano/Ne na škálu 0–5, aby skóre pokrylo celou historii.
     Kalibrace (12/2026): podíl „Ne“ u Ano/Ne záznamů je 9 %; nejnižších 9 % číselných
     odpovědí má průměr 2,5, zbytek 4,0. Vypnout lze přepínačem v aplikaci. */
  binaryMap: { 'Ano': 4.0, 'Ne': 2.5 },
  includeBinary: true,

  /* Cíle sebehodnocení v % (průměr kontrolních otázek 0–5 → %). Poslední rok = hlavní cíl.
     Cíle pro jednotlivé koncepty lze přepsat v conceptTargets, např. { '3e': { '2027': 70 } }. */
  targets: {},   /* rok → cíl v %, např. { '2027': 80 }; interní hodnoty raději v soukromé analytické vrstvě (JSON, pole targets) */
  conceptTargets: {},

  /* Prahy pro upozornění */
  minRecords: 8
};
