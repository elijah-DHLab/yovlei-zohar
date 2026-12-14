import { buildReadings, readingCount, diffRows, buildApparatus } from "./readings.js";
import { initExtra, renderExtra, afterRender, EXTRA_TABS, extraNeedsUnitLoaded, adjustFont, toggleDark, hashParams, applyHash } from "./extra.js";

const I18N = {
  he: {
    subtitle: "מהדורה סינופטית דיגיטלית - שמות",
    viewMode: "מצב תצוגה",
    viewSynoptic: "סינופסיס",
    viewContinuous: "רציף",
    viewReadings: "קריאות",
    prevUnit: "יחידה קודמת",
    nextUnit: "יחידה הבאה",
    loadingUnit: "טוען את היחידה...",
    exportLoading: "טוען את כל היחידות לייצוא...",
    modeReadings: "קריאות (לפי פסקה)",
    readingsLevel: "זהות קריאות",
    levelExact: "מדויקת",
    levelGraphic: "בלי ניקוד וסימני פיסוק",
    levelOrthographic: "בלי הבדלי כתיב (מלא/חסר)",
    readingsCount: "קריאות שונות",
    readingsOmitted: "ללא טקסט / חסר",
    readingsBaseChosen: "בסיס",
    readingsBaseMajority: "קריאת הרוב (כתב יד הבסיס חסר בבלוק)",
    kindBase: "בסיס",
    kindGraphic: "הבדל גרפי",
    kindOrthographic: "הבדל כתיב",
    kindSubstantive: "שוני מהותי",
    spellingTip: "כתיב שונה מהמוצג",
    witnessesWord: "עדים",
    subviewCards: "קריאות לפי גרסה",
    subviewApparatus: "אפרטוס ביקורתי",
    showDiff: "הדגש מילים שונות מהבסיס",
    apparatusBaseText: "נוסח הבסיס",
    apparatusOmit: "חסר",
    apparatusAdd: "הוסיף",
    apparatusEmpty: "אין שוני מהבסיס בבלוק זה.",
    diffOmitTip: "חסר בקריאה זו",
    diffBaseTip: "בבסיס",
    units: "יחידות",
    unitWitnesses: "עדי נוסח ביחידה",
    all: "הכל",
    none: "נקה",
    witnessSearch: "חפש כתב יד...",
    baseWitness: "כתב יד בסיס להשוואה",
    display: "תצוגה",
    cleanContinuous: "קריאה רציפה נקייה (ללא סימנים)",
    showIntro: "הקדמה",
    showLine: "סופי שורה",
    showPage: "מעברי דף",
    showEditorial: "סימני מהדיר",
    showColors: "צבעי מקור",
    tools: "כלים",
    search: "חיפוש ביחידה",
    loadLocalData: "טעינת JSON מקומי",
    localDataHint: "אם הקובץ נפתח ישירות מהמחשב, בחרו קובץ JSON ידנית.",
    localDataLoaded: "נטען קובץ נתונים מקומי.",
    localDataLoadError: "טעינת קובץ הנתונים נכשלה.",
    exportXml: "הורדת XML (TEI)",
    legendAramaic: "ארמית (שחור)",
    legendHebrew: "עברית (כחול)",
    legendNote: "סימני עריכה",
    tabText: "טקסט",
    tabMap: "מפת מהדורה",
    jump: "קפיצה לבלוק",
    block: "בלוק",
    sourceRange: "טווח מקור",
    intro: "הקדמת יחידה",
    introMissing: "לא נמצאה הקדמה ליחידה זו.",
    versions: "גרסאות והערות מבניות",
    versionsMissing: "לא נמצאו הערות גרסה.",
    witnesses: "עדי נוסח",
    noUnit: "אין יחידה להצגה.",
    noBlocks: "אין בלוקים להצגה.",
    noWitnesses: "לא נבחרו כתבי יד.",
    noContinuous: "בחר לפחות כתב יד אחד לקריאה רציפה.",
    noTextWitness: "אין טקסט מקביל לעד זה.",
    footnotes: "הערות שוליים",
    lineMark: "שורה",
    pageMark: "דף",
    modeSynoptic: "סינופסיס",
    modeContinuous: "רציף",
    range: "טווח סעיפים",
    mapTitle: "מפת כלל המהדורה",
    mapHelp: "ניתן לעבור לפי יחידות או לפי כתבי יד, ולקפוץ ישירות לטקסט.",
    mapByUnits: "לפי יחידות",
    mapByWitnesses: "לפי כתבי יד",
    mapScopeAll: "כל היחידות",
    mapScopeMidrash: "מדרש הנעלם",
    mapScopeCore: "ללא מדרש הנעלם",
    mapSelectAll: "בחר הכל",
    mapSelectNone: "אל תבחר",
    mapCoverage: "כיסוי",
    mapBlocks: "בלוקים",
    mapWitnesses: "עדים",
    mapOpen: "פתח",
    gapBadge: "אין מקבילה",
    langButton: "EN",
    legendTitle: "מקרא סימונים",
    legendHelp: "פירוט הסימנים, הצבעים והמצבים בתצוגה",
    legendAramaicText: "טקסט ארמי",
    legendHebrewText: "טקסט עברי",
    legendPageText: "מעבר עמוד / מקור בדפוס",
    legendBiblicalText: "ציון פסוק מקראי",
    legendEditorText: "סימן מהדיר / תוספת / ספק",
    legendGapText: "אין טקסט מקביל בכתב היד",
    legendVariantText: "שונה מכתב היד הבסיסי",
    legendUnknownBracketText: "הפניה בסוגריים שלא זוהתה (לרוב הפנית פסוק)",
    bracketRefUnknown: "הפניה בסוגריים שלא זוהתה (לרוב הפנית פסוק)"
  },
  en: {
    subtitle: "Digital Synoptic Edition - Shemot",
    viewMode: "View mode",
    viewSynoptic: "Synoptic",
    viewContinuous: "Continuous",
    viewReadings: "Readings",
    loadingUnit: "Loading unit...",
    exportLoading: "Loading all units for export...",
    modeReadings: "Readings (by paragraph)",
    readingsLevel: "Reading identity",
    levelExact: "Exact",
    levelGraphic: "Ignore vocalization and punctuation",
    levelOrthographic: "Ignore spelling (plene/defective)",
    readingsCount: "distinct readings",
    readingsOmitted: "No text / omitted",
    readingsBaseChosen: "Base",
    readingsBaseMajority: "Majority reading (base witness absent in this block)",
    kindBase: "Base",
    kindGraphic: "Graphic variant",
    kindOrthographic: "Spelling variant",
    kindSubstantive: "Substantive variant",
    spellingTip: "Spelling differs from the one shown",
    witnessesWord: "witnesses",
    subviewCards: "Readings by version",
    subviewApparatus: "Critical apparatus",
    showDiff: "Highlight words that differ from the base",
    apparatusBaseText: "Base text",
    apparatusOmit: "om.",
    apparatusAdd: "add.",
    apparatusEmpty: "No differences from the base in this block.",
    diffOmitTip: "Missing in this reading",
    diffBaseTip: "Base",
    units: "Units",
    unitWitnesses: "Witnesses In Unit",
    all: "All",
    none: "Clear",
    witnessSearch: "Search witness...",
    baseWitness: "Base witness",
    display: "Display",
    cleanContinuous: "Clean continuous reading (no markers)",
    showIntro: "Introduction",
    showLine: "Line breaks",
    showPage: "Page breaks",
    showEditorial: "Editorial marks",
    showColors: "Source colors",
    tools: "Tools",
    search: "Search in unit",
    loadLocalData: "Load local JSON",
    localDataHint: "If the file is opened directly from your computer, choose a JSON file manually.",
    localDataLoaded: "Local dataset loaded.",
    localDataLoadError: "Failed to load dataset file.",
    exportXml: "Download XML (TEI)",
    legendAramaic: "Aramaic (black)",
    legendHebrew: "Hebrew (blue)",
    legendNote: "Editorial marks",
    tabText: "Text",
    tabMap: "Edition Map",
    jump: "Jump to block",
    block: "Block",
    sourceRange: "Source range",
    intro: "Unit introduction",
    introMissing: "No introduction was found for this unit.",
    versions: "Versions And Structural Notes",
    versionsMissing: "No version notes were found.",
    witnesses: "Witnesses",
    noUnit: "No unit available.",
    noBlocks: "No blocks available.",
    noWitnesses: "No witnesses selected.",
    noContinuous: "Select at least one witness for continuous reading.",
    noTextWitness: "No parallel text is available for this witness.",
    footnotes: "Footnotes",
    lineMark: "line",
    pageMark: "page",
    modeSynoptic: "Synoptic",
    modeContinuous: "Continuous",
    range: "Section range",
    mapTitle: "Whole Edition Map",
    mapHelp: "Switch between unit-based and witness-based mapping and jump into text.",
    mapByUnits: "By Units",
    mapByWitnesses: "By Witnesses",
    mapScopeAll: "All units",
    mapScopeMidrash: "Midrash HaNeelam",
    mapScopeCore: "Without Midrash HaNeelam",
    mapSelectAll: "Select all",
    mapSelectNone: "Select none",
    mapCoverage: "Coverage",
    mapBlocks: "Blocks",
    mapWitnesses: "Witnesses",
    mapOpen: "Open",
    gapBadge: "No parallel",
    langButton: "עב",
    legendTitle: "Marker Legend",
    legendHelp: "Reference for symbols, colors and textual states",
    legendAramaicText: "Aramaic text (black — the dominant language of the Zohar)",
    legendHebrewText: "Hebrew text (blue)",
    legendPageText: "Page / column break (print edition or manuscript)",
    legendBiblicalText: "Biblical verse citation",
    legendEditorText: "Editorial note / supplied reading / uncertain passage",
    legendGapText: "No parallel text in this manuscript",
    legendVariantText: "Differs from the selected base witness",
    legendUnknownBracketText: "Unresolved bracketed reference (often a biblical citation)",
    legendLineText: "Original manuscript line break",
    legendDeletionText: "Deletion (erasure or strikethrough in ms.)",
    legendUnclearText: "Uncertain reading (dotted underline)",
    legendSuppliedText: "Supplied / reconstructed text",
    legendFootnoteText: "Footnote reference",
    legendDashText: "Omission / gap between versions",
    legendSectionText: "* = unit head (Midrash HaNeelam), # = fleuron",
    prevUnit: "Previous unit",
    nextUnit: "Next unit",
    missingWitness: "This witness is not present in this unit",
    allVersions: "All versions",
    filterByVersion: "Filter by version",
    bracketRefUnknown: "Unresolved bracketed reference (often a biblical citation)"
  }
};

const state = {
  data: null,
  dataBase: "../data/",
  lang: "he",
  mainTab: "unit",
  mapMode: "units",
  mapUnitScope: "all",
  viewMode: "synoptic",
  readingLevel: "orthographic",
  readingSubview: "cards",
  readingShowDiff: false,
  selectedUnitIndex: 0,
  selectedBlockIndex: 0,
  witnessFilter: new Set(),
  baseWitness: "",
  witnessSearch: "",
  searchQuery: "",
  cleanContinuous: false,
  showIntro: true,
  showLineBreaks: true,
  showPageBreaks: true,
  showEditorial: true,
  showSourceColors: true,
  activeVersion: null
};

const el = {
  subtitle: document.getElementById("subtitle"),
  labelViewMode: document.getElementById("label-view-mode"),
  viewSynoptic: document.getElementById("opt-view-synoptic"),
  viewContinuous: document.getElementById("opt-view-continuous"),
  viewReadings: document.getElementById("opt-view-readings"),
  titleUnits: document.getElementById("title-units"),
  titleWitnesses: null, // removed from sidebar
  witnessAll: null,   // removed from sidebar (now in unit hero)
  witnessNone: null,  // removed from sidebar (now in unit hero)
  witnessSearch: null, // removed from sidebar
  witnessFilter: null, // removed from sidebar
  panelBaseWitness: document.getElementById("panel-base-witness"),
  labelBaseWitness: document.getElementById("label-base-witness"),
  baseWitness: document.getElementById("base-witness"),
  panelDisplay: null, // Display panel removed – clean reading is inline
  rowToggleClean: null,
  labelToggleClean: null,
  toggleCleanContinuous: null,
  titleDisplay: null,
  labelToggleIntro: null,
  labelToggleLine: null,
  labelTogglePage: null,
  labelToggleEditorial: null,
  labelToggleColors: null,
  toggleIntro: null,
  toggleLineBreaks: null,
  togglePageBreaks: null,
  toggleEditorial: null,
  toggleSourceColors: null,
  titleTools: document.getElementById("title-tools"),
  searchBox: document.getElementById("search-box"),
  loadLocalData: document.getElementById("load-local-data"),
  localDataFile: document.getElementById("local-data-file"),
  localDataStatus: document.getElementById("local-data-status"),
  exportXml: document.getElementById("export-xml"),
  title: document.getElementById("edition-title"),
  meta: document.getElementById("edition-meta"),
  langToggle: document.getElementById("lang-toggle"),
  unitList: document.getElementById("unit-list"),
  unitHero: document.getElementById("unit-hero"),
  tabText: document.getElementById("tab-text"),
  tabMap: document.getElementById("tab-map"),
  extraTabs: Object.fromEntries(EXTRA_TABS.map((tab) => [tab, document.getElementById("tab-" + tab)])),
  fontMinus: document.getElementById("font-minus"),
  fontPlus: document.getElementById("font-plus"),
  darkToggle: document.getElementById("dark-toggle"),
  blockNav: document.getElementById("block-nav"),
  navFirst: document.getElementById("nav-first"),
  navPrev: document.getElementById("nav-prev"),
  blockCounter: document.getElementById("block-counter"),
  navNext: document.getElementById("nav-next"),
  navLast: document.getElementById("nav-last"),
  blockJumpLabel: document.querySelector('label[for="block-jump"]'),
  blockJump: document.getElementById("block-jump"),
  unitView: document.getElementById("unit-view"),
  blockTimeline: document.getElementById("block-timeline"),
  markerLegend: document.getElementById("marker-legend")
};

let appEventsBound = false;

init().catch((error) => {
  console.error(error);
  el.unitView.innerHTML = `<p>${escapeHtml(error.message)}</p>`;
});

function initBrand() {
  const img = document.getElementById("lab-logo");
  const mark = document.getElementById("lab-wordmark");
  if (!img || typeof Image === "undefined") {
    return;
  }
  const names = ["lab-logo.svg", "lab-logo.png"];
  const tryNext = (i) => {
    if (i >= names.length) {
      return;
    }
    const probe = new Image();
    probe.onload = () => {
      img.src = probe.src;
      img.hidden = false;
      if (mark) {
        mark.hidden = true;
      }
    };
    probe.onerror = () => tryNext(i + 1);
    probe.src = "./assets/" + names[i];
  };
  tryNext(0);
}

async function init() {
  initBrand();
  initExtra({
    state: () => state,
    data: () => state.data,
    currentUnit: getCurrentUnit,
    findWitness,
    unitBadge: formatUnitLabelBadge,
    container: () => el.unitView,
    isMarker: isReadingMarker,
    loadUnit,
    escapeHtml,
    escapeAttr,
    selectUnit(index) {
      state.selectedUnitIndex = clamp(index, 0, (state.data.units || []).length - 1);
      state.selectedBlockIndex = 0;
      alignWitnessSelectionToCurrentUnit(true);
      ensureValidBaseWitness();
    },
    setTab(tab) {
      state.mainTab = tab;
      renderAll();
      updateHashState();
    }
  });
  bindBootstrapEvents();
  applyI18n();
  setLocalDataStatus("localDataHint");

  const dataset = await loadInitialDataset();
  if (!dataset) {
    renderDataLoadMessage();
    return;
  }

  setDataset(dataset);
}

async function loadInitialDataset() {
  const candidates = ["../data/index.json", "../data/shemot.synoptic.json", "../data/sample.synoptic.json"];
  for (const url of candidates) {
    const data = await tryFetchJson(url);
    if (data) {
      return data;
    }
  }
  return null;
}

async function tryFetchJson(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      return null;
    }
    return await response.json();
  } catch {
    return null;
  }
}

function setDataset(rawData, options = {}) {
  const { fromLocalFile = false } = options;
  state.dataBase = "../data/";
  state.data = normalizeDataset(rawData);

  applyHashState();
  ensureUnitSelection();
  alignWitnessSelectionToCurrentUnit(true);
  ensureValidBaseWitness();

  bindAppEvents();
  applyI18n();
  renderAll();
  if (window.parent !== window) updateHashState();

  if (fromLocalFile) {
    setLocalDataStatus("localDataLoaded");
  }
}

function renderDataLoadMessage() {
  const dict = I18N[state.lang] || I18N.he;
  el.unitView.innerHTML = `<p>${escapeHtml(dict.localDataHint)}</p>`;
  el.blockTimeline.innerHTML = "";
  el.markerLegend.innerHTML = "";
  el.blockNav.style.display = "none";
}

function setLocalDataStatus(key, isError = false) {
  const dict = I18N[state.lang] || I18N.he;
  if (!el.localDataStatus) {
    return;
  }
  el.localDataStatus.textContent = dict[key] || "";
  el.localDataStatus.classList.toggle("error", !!isError);
}

function normalizeBlocks(rawBlocks) {
  return (rawBlocks || []).map((block, bIndex) => ({
    ...block,
    alignmentIndex: Number(block.alignmentIndex || block.globalNumber || bIndex + 1),
    rows: (block.rows || []).map((row) => ({
      ...row,
      tokens: row.tokens || [],
      isPlaceholder: !!row.isPlaceholder,
      gapReason: row.gapReason || ""
    }))
  }));
}

function normalizeDataset(data) {
  const normalized = { ...data };
  const sourceUnits = data.units || [];

  normalized.units = sourceUnits.map((unit, index) => {
    // split format (data/index.json): blocks live in a separate file, loaded on demand
    const isSplit = !!unit.file && !(unit.alignmentBlocks || unit.paragraphs);
    const blocks = isSplit ? [] : normalizeBlocks(unit.alignmentBlocks || unit.paragraphs);

    const normalizedLabel = normalizeUnitLabel(unit.unitLabel, index, sourceUnits.length);

    return {
      id: unit.id || index + 1,
      unitLabel: normalizedLabel,
      segmentLabel: unit.segmentLabel || "",
      title: unit.title || "",
      titleRange: unit.titleRange || "",
      titleMarkers: unit.titleMarkers || { asterisks: 0, flowers: 0 },
      introduction: unit.introduction || [],
      versionNotes: unit.versionNotes || [],
      versionEntries: unit.versionEntries || [],
      witnessLegend: unit.witnessLegend || [],
      witnessesUsed: unit.witnessesUsed || collectWitnessesFromBlocks(blocks),
      alignmentBlocks: blocks,
      file: isSplit ? unit.file : "",
      blockCount: isSplit ? Number(unit.blockCount || 0) : blocks.length,
      loaded: !isSplit
    };
  });

  return normalized;
}

// ── Lazy loading of units (split data format) ────────────────────────────────

const unitLoads = new Map();

function unitBlockCount(unit) {
  return unit && unit.loaded === false ? unit.blockCount || 0 : (unit?.alignmentBlocks || []).length;
}

function currentUnitReady() {
  const unit = getCurrentUnit();
  return !unit || unit.loaded !== false;
}

function loadUnit(unit) {
  if (!unit || unit.loaded !== false) {
    return Promise.resolve(unit);
  }
  if (!unitLoads.has(unit)) {
    const promise = fetch(state.dataBase + unit.file)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`${unit.file}: HTTP ${response.status}`);
        }
        return response.json();
      })
      .then((json) => {
        unit.alignmentBlocks = normalizeBlocks(json.alignmentBlocks);
        unit.loaded = true;
        return unit;
      })
      .catch((error) => {
        unitLoads.delete(unit);
        throw error;
      });
    unitLoads.set(unit, promise);
  }
  return unitLoads.get(unit);
}

function ensureCurrentUnitLoading() {
  const unit = getCurrentUnit();
  if (!unit || unit.loaded !== false) {
    return;
  }
  const dict = I18N[state.lang] || I18N.he;
  el.unitView.innerHTML = `<p class="unit-loading">${escapeHtml(dict.loadingUnit)}</p>`;
  loadUnit(unit)
    .then(() => {
      if (getCurrentUnit() === unit) {
        renderBlockNavigation();
        renderUnitBody();
      }
    })
    .catch((error) => {
      console.error(error);
      if (getCurrentUnit() === unit) {
        el.unitView.innerHTML = `<p>${escapeHtml(error.message)}</p>`;
      }
    });
}

async function loadAllUnits() {
  for (const unit of state.data.units || []) {
    await loadUnit(unit);
  }
}

function collectWitnessesFromBlocks(blocks) {
  const set = new Set();
  for (const block of blocks || []) {
    for (const row of block.rows || []) {
      if (row.witness) {
        set.add(row.witness);
      }
    }
  }
  return Array.from(set);
}

function normalizeUnitLabel(rawLabel, index, totalUnits) {
  const text = String(rawLabel || "").trim().replace(/[\[\]]/g, "");
  const condensed = text.replace(/\s+/g, "");

  if (/[א-ת]/.test(condensed) && !/\d/.test(condensed)) {
    const numeric = parseHebrewLabelValue(condensed);
    if (numeric >= 1 && numeric <= totalUnits + 5) {
      return condensed;
    }
    return toHebrewNumeral(index + 1);
  }

  if (/^\d+$/.test(condensed)) {
    const n = Number(condensed);
    if (n >= 1 && n <= totalUnits + 5) {
      return toHebrewNumeral(n);
    }
  }

  return toHebrewNumeral(index + 1);
}

function parseHebrewLabelValue(label) {
  const values = {
    א: 1,
    ב: 2,
    ג: 3,
    ד: 4,
    ה: 5,
    ו: 6,
    ז: 7,
    ח: 8,
    ט: 9,
    י: 10,
    כ: 20,
    ך: 20,
    ל: 30,
    מ: 40,
    ם: 40,
    נ: 50,
    ן: 50,
    ס: 60,
    ע: 70,
    פ: 80,
    ף: 80,
    צ: 90,
    ץ: 90,
    ק: 100,
    ר: 200,
    ש: 300,
    ת: 400
  };

  let sum = 0;
  for (const ch of String(label || "").replace(/["'׳״]/g, "")) {
    sum += values[ch] || 0;
  }
  return sum;
}

function toHebrewNumeral(value) {
  let n = Number(value);
  if (!Number.isFinite(n) || n <= 0) {
    return String(value || "");
  }

  n = Math.floor(n);
  let out = "";

  const hundreds = [
    [400, "ת"],
    [300, "ש"],
    [200, "ר"],
    [100, "ק"]
  ];

  while (n >= 400) {
    out += "ת";
    n -= 400;
  }

  for (const [amount, letter] of hundreds) {
    while (n >= amount) {
      out += letter;
      n -= amount;
    }
  }

  if (n === 15) {
    return `${out}טו`;
  }
  if (n === 16) {
    return `${out}טז`;
  }

  const tens = [
    [90, "צ"],
    [80, "פ"],
    [70, "ע"],
    [60, "ס"],
    [50, "נ"],
    [40, "מ"],
    [30, "ל"],
    [20, "כ"],
    [10, "י"]
  ];

  for (const [amount, letter] of tens) {
    while (n >= amount) {
      out += letter;
      n -= amount;
    }
  }

  const ones = {
    1: "א",
    2: "ב",
    3: "ג",
    4: "ד",
    5: "ה",
    6: "ו",
    7: "ז",
    8: "ח",
    9: "ט"
  };

  if (n > 0) {
    out += ones[n] || "";
  }

  return out || String(value);
}

function bindBootstrapEvents() {
  el.fontMinus?.addEventListener("click", () => adjustFont(-10));
  el.fontPlus?.addEventListener("click", () => adjustFont(10));
  el.darkToggle?.addEventListener("click", () => toggleDark());
  el.langToggle.addEventListener("click", () => {
    state.lang = state.lang === "he" ? "en" : "he";
    applyI18n();
    if (state.data) {
      renderAll();
      updateHashState();
    } else {
      renderDataLoadMessage();
    }
  });

  el.loadLocalData.addEventListener("click", () => {
    el.localDataFile.click();
  });

  el.localDataFile.addEventListener("change", async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) {
      setLocalDataStatus("localDataHint", false);
      return;
    }

    try {
      const text = await file.text();
      const json = JSON.parse(text);
      setDataset(json, { fromLocalFile: true });
    } catch {
      setLocalDataStatus("localDataLoadError", true);
    } finally {
      el.localDataFile.value = "";
    }
  });
}

function bindAppEvents() {
  if (appEventsBound) {
    return;
  }
  appEventsBound = true;

  el.langToggle.addEventListener("click", () => {
    state.lang = state.lang === "he" ? "en" : "he";
    applyI18n();
    renderAll();
    updateHashState();
  });

  el.viewSynoptic.addEventListener("click", () => {
    state.viewMode = "synoptic";
    state.selectedBlockIndex = 0;
    renderAll();
    updateHashState();
  });

  el.viewContinuous.addEventListener("click", () => {
    state.viewMode = "continuous";
    state.selectedBlockIndex = 0;
    renderAll();
    updateHashState();
  });

  el.viewReadings.addEventListener("click", () => {
    state.viewMode = "readings";
    renderAll();
    updateHashState();
  });

  el.tabText.addEventListener("click", () => {
    state.mainTab = "text";
    renderAll();
    updateHashState();
  });

  el.tabMap.addEventListener("click", () => {
    state.mainTab = "map";
    renderAll();
    updateHashState();
  });

  for (const tab of EXTRA_TABS) {
    el.extraTabs[tab]?.addEventListener("click", () => {
      state.mainTab = tab;
      renderAll();
      updateHashState();
    });
  }

  el.baseWitness.addEventListener("change", (event) => {
    state.baseWitness = event.target.value;
    renderUnitBody();
    updateHashState();
  });

  el.searchBox.addEventListener("input", (event) => {
    state.searchQuery = event.target.value.trim();
    renderUnitBody();
  });

  el.exportXml.addEventListener("click", async () => {
    const dict = I18N[state.lang] || I18N.he;
    try {
      setLocalDataStatus("exportLoading");
      await loadAllUnits();
      downloadText("yovlei-zohar-shemot.xml", buildTeiXml(state.data), "application/xml");
      setLocalDataStatus("localDataHint");
    } catch (error) {
      console.error(error);
      el.localDataStatus.textContent = error.message || dict.exportLoading;
    }
  });

  // Display panel removed; cleanContinuous is bound inline inside renderContinuous

  el.navFirst.addEventListener("click", () => jumpToBlock(0));
  el.navPrev.addEventListener("click", () => jumpToBlock(state.selectedBlockIndex - 1));
  el.navNext.addEventListener("click", () => jumpToBlock(state.selectedBlockIndex + 1));
  el.navLast.addEventListener("click", () => jumpToBlock(getCurrentBlocks().length - 1));

  el.blockJump.addEventListener("change", (event) => {
    jumpToBlock(Number(event.target.value || 0));
  });

  document.addEventListener("keydown", (event) => {
    if (event.target && ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(event.target.tagName)) {
      return;
    }

    if (state.mainTab !== "text" || state.viewMode === "continuous") {
      return;
    }

    if (event.key === "ArrowLeft") {
      jumpToBlock(state.selectedBlockIndex - 1);
    } else if (event.key === "ArrowRight") {
      jumpToBlock(state.selectedBlockIndex + 1);
    }
  });
}

function applyI18n() {
  const dict = I18N[state.lang] || I18N.he;
  const set = (node, key) => {
    if (node) {
      node.textContent = dict[key];
    }
  };

  set(el.subtitle, "subtitle");
  set(el.labelViewMode, "viewMode");
  set(el.viewSynoptic, "viewSynoptic");
  set(el.viewContinuous, "viewContinuous");
  set(el.viewReadings, "viewReadings");
  set(el.titleUnits, "units");
  set(el.labelBaseWitness, "baseWitness");
  set(el.titleTools, "tools");
  set(el.loadLocalData, "loadLocalData");
  el.searchBox.placeholder = dict.search;
  set(el.exportXml, "exportXml");
  set(el.tabText, "tabText");
  set(el.tabMap, "tabMap");
  set(el.blockJumpLabel, "jump");
  set(el.langToggle, "langButton");
}

function renderAll() {
  renderEditionHeader();
  renderUnitList();
  alignWitnessSelectionToCurrentUnit();
  renderBaseWitnessControl();
  renderTabs();
  renderControlVisibility();
  renderUnitHero();
  renderBlockNavigation();
  renderUnitBody();
  renderMarkerLegend();
  const inExtra = EXTRA_TABS.includes(state.mainTab);
  el.unitHero.style.display = inExtra ? "none" : "";
  el.markerLegend.style.display = inExtra ? "none" : "";
}

function renderControlVisibility() {
  const inContinuous = state.viewMode === "continuous";
  // the view-mode and base-witness panels belong to the previous views only
  const inText = state.mainTab === "text";
  const modePanel = el.viewSynoptic?.parentElement?.parentElement;
  if (modePanel) {
    modePanel.style.display = inText ? "" : "none";
  }
  if (el.panelBaseWitness && !inText) {
    el.panelBaseWitness.style.display = "none";
    return;
  }

  if (el.panelBaseWitness) {
    el.panelBaseWitness.style.display = inContinuous ? "none" : "grid";
  }

  if (el.baseWitness) {
    el.baseWitness.disabled = inContinuous;
  }
}

function renderEditionHeader() {
  const edition = state.data.edition || {};
  const dict = I18N[state.lang] || I18N.he;
  const mode = state.viewMode === "synoptic" ? dict.modeSynoptic : state.viewMode === "readings" ? dict.modeReadings : dict.modeContinuous;
  el.title.textContent = edition.title || "Yovlei Zohar";
  el.meta.textContent = [edition.parasha, edition.baseOrder, mode].filter(Boolean).join(" | ");
}

function renderUnitList() {
  el.unitList.innerHTML = "";

  for (const [index, unit] of (state.data.units || []).entries()) {
    const button = document.createElement("button");
    const marker = buildTitleMarkers(unit.titleMarkers);
    button.textContent = `${formatUnitLabelBadge(unit.unitLabel)} ${unit.title}${marker}`.trim();
    button.className = index === state.selectedUnitIndex ? "active" : "";
    const badge = document.createElement("span");
    badge.className = "u-badge";
    badge.textContent = String((unit.witnessesUsed || []).length);
    badge.title = "מספר כתבי היד ביחידה";
    button.appendChild(badge);
    button.addEventListener("click", () => {
      state.selectedUnitIndex = index;
      state.selectedBlockIndex = 0;
      alignWitnessSelectionToCurrentUnit(true);
      ensureValidBaseWitness();
      renderAll();
      updateHashState();
    });

    const li = document.createElement("li");
    li.appendChild(button);
    el.unitList.appendChild(li);
  }
}

// Sidebar witness filter removed – witness selection is handled in the unit hero.
// This function is a no-op kept for compatibility with any remaining call sites.
function renderWitnessFilter() {
  // no-op: witnesses are managed through the unit hero chip panel
}

function renderBaseWitnessControl() {
  const selected = getSelectedWitnesses();

  el.baseWitness.innerHTML = "";

  const noneOption = document.createElement("option");
  noneOption.value = "";
  noneOption.textContent = state.lang === "he" ? "ללא בסיס" : "No base";
  el.baseWitness.appendChild(noneOption);

  for (const witness of selected) {
    const option = document.createElement("option");
    option.value = witness.siglum;
    option.textContent = witness.siglum;
    option.title = witnessTooltip(witness);
    el.baseWitness.appendChild(option);
  }

  ensureValidBaseWitness();
  el.baseWitness.value = state.baseWitness || "";
}

function renderTabs() {
  el.tabText.classList.toggle("active", state.mainTab === "text");
  el.tabMap.classList.toggle("active", state.mainTab === "map");
  for (const tab of EXTRA_TABS) {
    el.extraTabs[tab]?.classList.toggle("active", state.mainTab === tab);
  }
  el.viewSynoptic.classList.toggle("active", state.viewMode === "synoptic");
  el.viewContinuous.classList.toggle("active", state.viewMode === "continuous");
  el.viewReadings.classList.toggle("active", state.viewMode === "readings");
}

function renderUnitHero() {
  const unit = getCurrentUnit();
  const dict = I18N[state.lang] || I18N.he;

  if (!unit) {
    el.unitHero.innerHTML = `<p>${dict.noUnit}</p>`;
    return;
  }

  const unitWitnesses = getCurrentUnitWitnesses();
  const verGroups = getWitnessVersionGroups(unit, unitWitnesses);
  const witnessButtons = verGroups.map(({ version, witnesses: grpWits }) => {
    const chips = grpWits.map((witness) => {
      const active = state.witnessFilter.has(witness.siglum) ? "active" : "";
      const pageNote = getWitnessPageForUnit(unit, witness.siglum);
      const tipText = pageNote ? `${witnessTooltip(witness)} | ${pageNote}` : witnessTooltip(witness);
      return `<button class="witness-chip ${active}" type="button" data-siglum="${escapeAttr(witness.siglum)}" title="${escapeAttr(tipText)}">${escapeHtml(witness.siglum)}</button>`;
    }).join("\n");
    if (!version) return chips;
    return `<span class="witness-ver-label">${escapeHtml(version)}</span>\n${chips}`;
  }).join("\n");

  // Introduction section (first)
  const introHtml = unit.introduction.length
    ? unit.introduction.map((line) => `<p>${renderInlineTokens(line.tokens || [])}</p>`).join("\n")
    : `<p class="empty-note">${dict.introMissing}</p>`;

  // Grouped version notes
  const versionHtml = renderVersionGroups(unit, dict);

  // Version filter buttons (if multiple versions exist)
  const versions = getVersionsForUnit(unit);
  const versionFilterHtml = versions.length > 1 ? `
    <div class="ver-filter-row">
      <span class="ver-filter-label">${dict.filterByVersion}:</span>
      <button class="ver-filter-btn ${state.activeVersion === null ? "active" : ""}" type="button" data-ver="">${dict.allVersions}</button>
      ${versions.map(v => `<button class="ver-filter-btn ${state.activeVersion === v ? "active" : ""}" type="button" data-ver="${escapeAttr(v)}">${escapeHtml(v)}</button>`).join("")}
    </div>` : "";

  el.unitHero.innerHTML = `
    <article class="hero-card">
      <div class="hero-top">
        <h3>${escapeHtml(`${formatUnitLabelBadge(unit.unitLabel)} - ${unit.title}`)}</h3>
        ${unit.titleRange ? `<span class="hero-range">${dict.range}: ${escapeHtml(unit.titleRange)}</span>` : ""}
      </div>
      ${unit.segmentLabel ? `<p class="hero-sub">${escapeHtml(unit.segmentLabel)}</p>` : ""}
      <div class="hero-grid">
        ${unit.introduction.length ? `
        <details class="hero-details">
          <summary>${dict.intro}</summary>
          <div class="hero-details-body">${introHtml}</div>
        </details>` : ""}
        <details class="hero-details" open>
          <summary>${dict.witnesses} (${unitWitnesses.length})</summary>
          <div class="hero-details-body">
            <div class="witness-select-actions">
              <button class="sel-btn" type="button" id="hero-witness-all">${dict.all}</button>
              <button class="sel-btn" type="button" id="hero-witness-none">${dict.none}</button>
            </div>
            ${versionFilterHtml}
            <div class="witness-chip-wrap">${witnessButtons || dict.noWitnesses}</div>
          </div>
        </details>
        ${versionHtml ? `
        <details class="hero-details">
          <summary>${dict.versions}</summary>
          <div class="hero-details-body">${versionHtml}</div>
        </details>` : ""}
      </div>
    </article>
  `;

  for (const btn of el.unitHero.querySelectorAll("button.witness-chip")) {
    btn.addEventListener("click", () => {
      const siglum = btn.dataset.siglum || "";
      if (!siglum) return;
      if (state.witnessFilter.has(siglum)) {
        state.witnessFilter.delete(siglum);
      } else {
        state.witnessFilter.add(siglum);
      }
      ensureValidBaseWitness();
      renderWitnessFilter();
      renderBaseWitnessControl();
      renderUnitHero();
      renderUnitBody();
      updateHashState();
    });
  }

  const heroAll = el.unitHero.querySelector("#hero-witness-all");
  const heroNone = el.unitHero.querySelector("#hero-witness-none");
  if (heroAll) {
    heroAll.addEventListener("click", () => {
      state.witnessFilter = new Set(getCurrentUnitWitnesses().map((w) => w.siglum));
      ensureValidBaseWitness();
      renderWitnessFilter();
      renderBaseWitnessControl();
      renderUnitHero();
      renderUnitBody();
    });
  }
  if (heroNone) {
    heroNone.addEventListener("click", () => {
      state.witnessFilter = new Set();
      state.baseWitness = "";
      renderWitnessFilter();
      renderBaseWitnessControl();
      renderUnitHero();
      renderUnitBody();
    });
  }

  // Wire version note siglum chips
  for (const btn of el.unitHero.querySelectorAll("button.ver-wit-chip")) {
    btn.addEventListener("click", () => {
      const siglum = btn.dataset.siglum || "";
      if (!siglum) return;
      if (state.witnessFilter.has(siglum)) {
        state.witnessFilter.delete(siglum);
      } else {
        state.witnessFilter.add(siglum);
      }
      ensureValidBaseWitness();
      renderWitnessFilter();
      renderBaseWitnessControl();
      renderUnitHero();
      renderUnitBody();
      updateHashState();
    });
  }

  // Wire version filter buttons
  for (const btn of el.unitHero.querySelectorAll("button.ver-filter-btn")) {
    btn.addEventListener("click", () => {
      const ver = btn.dataset.ver || null;
      state.activeVersion = ver || null;
      if (ver) {
        // Select only witnesses belonging to this version
        const unitEntry = unit.versionEntries || [];
        const vSigla = new Set(unitEntry.filter(e => e.version === ver && e.siglum).map(e => e.siglum.toUpperCase()));
        const allowed = new Set(getCurrentUnitWitnesses().map(w => w.siglum.toUpperCase()));
        state.witnessFilter = new Set([...vSigla].filter(s => allowed.has(s)).map(s => {
          // restore original casing from unit witnesses
          return getCurrentUnitWitnesses().find(w => w.siglum.toUpperCase() === s)?.siglum || s;
        }));
      } else {
        state.witnessFilter = new Set(getCurrentUnitWitnesses().map(w => w.siglum));
      }
      ensureValidBaseWitness();
      renderWitnessFilter();
      renderBaseWitnessControl();
      renderUnitHero();
      renderUnitBody();
      updateHashState();
    });
  }
}

/** Get page reference for a specific siglum in a specific unit (from versionEntries) */
function getWitnessPageForUnit(unit, siglum) {
  for (const entry of unit.versionEntries || []) {
    if (entry.isStructured && entry.siglum && entry.siglum.toUpperCase() === siglum.toUpperCase()) {
      return entry.pages || "";
    }
  }
  return "";
}

/** Return distinct ordered version names for a unit */
function getVersionsForUnit(unit) {
  const seen = new Set();
  const result = [];
  for (const entry of unit.versionEntries || []) {
    if (entry.version && !seen.has(entry.version)) {
      seen.add(entry.version);
      result.push(entry.version);
    }
  }
  return result;
}

/** Render version notes grouped by version name, with linked siglum chips */
function renderVersionGroups(unit, dict) {
  const entries = unit.versionEntries || [];
  if (!entries.length) {
    const raw = dedupeStrings(unit.versionNotes || []);
    if (!raw.length) return "";
    return raw.map((note) => `<p class="ver-note-raw">${escapeHtml(note)}</p>`).join("\n");
  }

  // Group by version name
  const groups = new Map();
  for (const entry of entries) {
    const key = entry.version || "";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }

  const parts = [];
  for (const [version, items] of groups) {
    const chips = items.map((item) => {
      if (!item.isStructured) {
        return `<span class="ver-note-raw">${escapeHtml(item.text || "")}</span>`;
      }
      const witness = findWitness(item.siglum);
      const pageInfo = item.pages ? ` <span class="ver-pages">${escapeHtml(item.pages)}</span>` : "";
      const msInfo = item.manuscript ? `<span class="ver-ms">${escapeHtml(item.manuscript)}</span> ` : "";
      const active = state.witnessFilter.has(item.siglum) ? "active" : "";
      const tip = [witnessTooltip(witness), item.pages].filter(Boolean).join(" | ");
      return `<span class="ver-entry">${msInfo}<button class="ver-wit-chip witness-chip ${active}" type="button" data-siglum="${escapeAttr(item.siglum)}" title="${escapeAttr(tip)}">${escapeHtml(item.siglum)}</button>${pageInfo}</span>`;
    }).join("\n");

    parts.push(`
      <div class="ver-group">
        ${version ? `<h5 class="ver-group-title">${escapeHtml(version)}</h5>` : ""}
        <div class="ver-entries">${chips}</div>
      </div>`);
  }

  return parts.join("\n");
}

function renderBlockNavigation() {
  const dict = I18N[state.lang] || I18N.he;
  const visible = state.mainTab === "text" && state.viewMode !== "continuous" && currentUnitReady();
  el.blockNav.style.display = visible ? "flex" : "none";
  el.blockTimeline.style.display = visible ? "block" : "none";

  if (!visible) {
    return;
  }

  const blocks = getCurrentBlocks();
  if (!blocks.length) {
    el.blockCounter.textContent = "0 / 0";
    el.blockJump.innerHTML = "";
    el.blockTimeline.innerHTML = "";
    return;
  }

  state.selectedBlockIndex = clamp(state.selectedBlockIndex, 0, blocks.length - 1);
  el.blockCounter.textContent = `${state.selectedBlockIndex + 1} / ${blocks.length}`;

  el.blockJump.innerHTML = "";
  for (const [index, block] of blocks.entries()) {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${dict.block} ${index + 1} (${dict.sourceRange}: ${block.alignmentIndex})`;
    el.blockJump.appendChild(option);
  }
  el.blockJump.value = String(state.selectedBlockIndex);

  const chips = [];
  const from = Math.max(0, state.selectedBlockIndex - 12);
  const to = Math.min(blocks.length, state.selectedBlockIndex + 13);
  for (let i = from; i < to; i++) {
    const active = i === state.selectedBlockIndex ? "active" : "";
    const count = readingCount(blocks[i], readingOptions());
    const density = count <= 1 ? 0 : count <= 3 ? 1 : count <= 6 ? 2 : count <= 9 ? 3 : 4;
    chips.push(`<button class="timeline-chip density-${density} ${active}" type="button" data-index="${i}" title="${count} ${escapeAttr(dict.readingsCount)}">${i + 1}</button>`);
  }

  el.blockTimeline.innerHTML = `<div class="timeline-scroll">${chips.join("")}</div>`;
  for (const button of el.blockTimeline.querySelectorAll("button.timeline-chip")) {
    button.addEventListener("click", () => {
      jumpToBlock(Number(button.dataset.index || "0"));
    });
  }
}

function renderUnitBody() {
  if (EXTRA_TABS.includes(state.mainTab)) {
    if (extraNeedsUnitLoaded(state.mainTab) && !currentUnitReady()) {
      ensureCurrentUnitLoading();
      return;
    }
    renderExtra(state.mainTab).then(afterRender);
    return;
  }

  if (state.mainTab === "map") {
    el.unitView.innerHTML = renderEditionMap();
    return;
  }

  if (!currentUnitReady()) {
    ensureCurrentUnitLoading();
    return;
  }

  if (state.viewMode === "continuous") {
    el.unitView.innerHTML = renderContinuous();
    attachContinuousSyncScroll();
  } else if (state.viewMode === "readings") {
    el.unitView.innerHTML = renderReadings();
    bindReadingsControls();
  } else {
    el.unitView.innerHTML = renderSynoptic();
  }
}

// ── Readings view (paragraph-level comparison) ────────────────────────────────

function isReadingMarker(text) {
  return isPageLikeMarker(text) || isBiblicalMarker(text) || /^\[(!|שם)\]$/.test(text);
}

function readingOptions(extra = {}) {
  return {
    isMarker: isReadingMarker,
    witnesses: state.witnessFilter,
    preferredBase: state.baseWitness,
    order: (state.data.witnesses || []).map((w) => w.siglum),
    ...extra
  };
}

function renderReadings() {
  const dict = I18N[state.lang] || I18N.he;
  const blocks = getCurrentBlocks();
  if (!blocks.length) {
    return `<p>${dict.noBlocks}</p>`;
  }

  const block = blocks[state.selectedBlockIndex];
  const options = readingOptions({ level: state.readingLevel });
  const result = buildReadings(block, options);
  const levels = [
    ["exact", dict.levelExact],
    ["graphic", dict.levelGraphic],
    ["orthographic", dict.levelOrthographic]
  ];
  const levelSelect = levels
    .map(([value, label]) => `<option value="${value}"${value === state.readingLevel ? " selected" : ""}>${escapeHtml(label)}</option>`)
    .join("");
  const subviews = [
    ["cards", dict.subviewCards],
    ["apparatus", dict.subviewApparatus]
  ];
  const subviewSelect = subviews
    .map(([value, label]) => `<option value="${value}"${value === state.readingSubview ? " selected" : ""}>${escapeHtml(label)}</option>`)
    .join("");

  const baseNote = result.baseSource === "preferred"
    ? `${dict.readingsBaseChosen}: ${escapeHtml(state.baseWitness)}`
    : result.baseSource === "majority"
      ? escapeHtml(dict.readingsBaseMajority)
      : "";

  const omitted = result.omitted.length
    ? `<p class="reading-omitted"><strong>${escapeHtml(dict.readingsOmitted)}:</strong> ${result.omitted.map(escapeHtml).join(", ")}</p>`
    : "";

  const rows = (block.rows || []).filter((row) => state.witnessFilter.has(row.witness));
  const inApparatus = state.readingSubview === "apparatus";
  const content = inApparatus ? renderApparatus(result, options, dict) : renderReadingCards(result, dict);
  const diffToggle = inApparatus
    ? ""
    : `<label class="readings-check"><input type="checkbox" id="reading-show-diff"${state.readingShowDiff ? " checked" : ""}> ${escapeHtml(dict.showDiff)}</label>`;

  return `
    <section class="block-card readings-view">
      <header class="block-head">
        <h4>${dict.block} ${state.selectedBlockIndex + 1}</h4>
        <p>${dict.sourceRange}: ${escapeHtml(String(block.alignmentIndex || ""))}</p>
      </header>
      <div class="readings-toolbar">
        <select id="reading-subview">${subviewSelect}</select>
        <label for="reading-level">${escapeHtml(dict.readingsLevel)}</label>
        <select id="reading-level">${levelSelect}</select>
        ${diffToggle}
        <span class="readings-summary">${result.groups.length} ${escapeHtml(dict.readingsCount)}${baseNote ? " · " + baseNote : ""}</span>
      </div>
      ${content}
      ${omitted}
      ${renderFootnoteSection(collectBlockNotes(rows))}
    </section>`;
}

function renderReadingCards(result, dict) {
  const kindLabel = {
    base: dict.kindBase,
    graphic: dict.kindGraphic,
    orthographic: dict.kindOrthographic,
    substantive: dict.kindSubstantive
  };

  const ordered = [...result.groups].sort((a, b) => Number(b.isBase) - Number(a.isBase));
  const cards = ordered
    .map((group) => {
      const chips = group.members
        .map((member) => {
          const witness = findWitness(member.witness);
          const differs = group.hasSpellingVariants && member.row !== group.rep && normalizeRowText(member.row) !== normalizeRowText(group.rep);
          const tip = [witnessTooltip(witness), differs ? dict.spellingTip : ""].filter(Boolean).join(" | ");
          return `<span class="reading-siglum${differs ? " spelling" : ""}" title="${escapeAttr(tip)}">${escapeHtml(member.witness)}</span>`;
        })
        .join("");
      const body = state.readingShowDiff && !group.isBase && result.base
        ? renderDiffWords(group, result, dict)
        : (group.rep.tokens || []).map((token) => renderToken(token)).join("");
      return `
        <article class="reading-card kind-${group.kind}">
          <header>
            <span class="reading-kind">${escapeHtml(kindLabel[group.kind] || "")}</span>
            <span class="reading-count">${group.members.length} ${escapeHtml(dict.witnessesWord)}</span>
          </header>
          <div class="reading-text">${body}</div>
          <footer class="reading-sigla">${chips}</footer>
        </article>`;
    })
    .join("");

  return `<div class="readings-list">${cards || `<p>${dict.noWitnesses}</p>`}</div>`;
}

// Words of a reading, with the differences from the base marked
function renderDiffWords(group, result, dict) {
  const { words, hunks } = diffRows(result.base.rep, group.rep, state.readingLevel, isReadingMarker);
  const baseWords = diffRows(result.base.rep, result.base.rep, state.readingLevel, isReadingMarker).words;
  const flagged = new Map();
  const omitAt = new Map();

  for (const hunk of hunks) {
    const baseText = baseWords.slice(hunk.baseFrom, hunk.baseTo).join(" ");
    if (hunk.type === "omit") {
      omitAt.set(hunk.from, baseText);
      continue;
    }
    for (let k = hunk.from; k < hunk.to; k++) {
      flagged.set(k, { type: hunk.type, baseText });
    }
  }

  const out = [];
  for (let k = 0; k <= words.length; k++) {
    if (omitAt.has(k)) {
      out.push(`<span class="diff-omit" title="${escapeAttr(dict.diffOmitTip)}">${escapeHtml(omitAt.get(k))}</span>`);
    }
    if (k === words.length) {
      break;
    }
    const flag = flagged.get(k);
    if (flag) {
      const tip = flag.baseText ? `${dict.diffBaseTip}: ${flag.baseText}` : "";
      out.push(`<mark class="diff-${flag.type}" title="${escapeAttr(tip)}">${escapeHtml(words[k])}</mark>`);
    } else {
      out.push(escapeHtml(words[k]));
    }
  }
  return out.join(" ");
}

function renderApparatus(result, options, dict) {
  if (!result.base) {
    return `<p>${dict.noWitnesses}</p>`;
  }
  const app = buildApparatus(result, options);

  const refsAt = new Map();
  for (const entry of app.entries) {
    const position = entry.to > entry.from ? entry.to - 1 : entry.from - 1;
    if (!refsAt.has(position)) refsAt.set(position, []);
    refsAt.get(position).push(entry.id);
  }
  const refHtml = (position) =>
    (refsAt.get(position) || []).map((id) => `<sup class="app-ref">${id}</sup>`).join("");

  let running = refHtml(-1);
  app.baseWords.forEach((word, index) => {
    running += `${escapeHtml(word)}${refHtml(index)} `;
  });

  const notes = app.entries
    .map((entry) => {
      const readings = entry.readings
        .map((reading) => {
          const text = reading.type === "omit"
            ? `<em>${escapeHtml(dict.apparatusOmit)}</em>`
            : reading.type === "add"
              ? `<em>${escapeHtml(dict.apparatusAdd)}</em> ${escapeHtml(reading.text)}`
              : escapeHtml(reading.text);
          return `${text} <span class="app-sigla">${reading.sigla.map(escapeHtml).join(" ")}</span>`;
        })
        .join(" <span class=\"app-sep\">|</span> ");
      const lemma = entry.lemma ? `<span class="app-lemma">${escapeHtml(entry.lemma)}</span>] ` : "";
      return `<li><span class="app-n">${entry.id}</span> ${lemma}${readings}</li>`;
    })
    .join("");

  return `
    <div class="apparatus">
      <p class="apparatus-base-line"><strong>${escapeHtml(dict.apparatusBaseText)}</strong> <span class="app-sigla">${app.baseSigla.map(escapeHtml).join(" ")}</span></p>
      <div class="apparatus-text">${running}</div>
      ${notes ? `<ol class="apparatus-notes">${notes}</ol>` : `<p>${escapeHtml(dict.apparatusEmpty)}</p>`}
    </div>`;
}

function bindReadingsControls() {
  const level = el.unitView.querySelector("#reading-level");
  if (level) {
    level.addEventListener("change", (event) => {
      state.readingLevel = event.target.value;
      renderUnitBody();
    });
  }
  const subview = el.unitView.querySelector("#reading-subview");
  if (subview) {
    subview.addEventListener("change", (event) => {
      state.readingSubview = event.target.value;
      renderUnitBody();
    });
  }
  const diff = el.unitView.querySelector("#reading-show-diff");
  if (diff) {
    diff.addEventListener("change", (event) => {
      state.readingShowDiff = !!event.target.checked;
      renderUnitBody();
    });
  }
}

function renderSynoptic() {
  const dict = I18N[state.lang] || I18N.he;
  const blocks = getCurrentBlocks();
  if (!blocks.length) {
    return `<p>${dict.noBlocks}</p>`;
  }

  const block = blocks[state.selectedBlockIndex];
  const rows = (block.rows || []).filter((row) => state.witnessFilter.has(row.witness));
  const baseRow = state.baseWitness ? rows.find((row) => row.witness === state.baseWitness) : null;

  const body = rows
    .map((row) => {
      const witness = findWitness(row.witness);
      const rowStyle = state.showSourceColors && row.rowStyle?.backgroundColor
        ? ` style="background-color:#${escapeAttr(row.rowStyle.backgroundColor)};"`
        : "";
      const isVariant = baseRow && row.witness !== baseRow.witness && normalizeRowText(row) !== normalizeRowText(baseRow);
      const badge = isVariant ? '<span class="variant-badge" title="Variant">Δ</span>' : "";

      const gapContent = row.isPlaceholder
        ? `<span class="placeholder-pill">${dict.gapBadge}</span>${renderGapMarkers(row.tokens || [])}`
        : (row.tokens || []).map((token) => renderToken(token)).join("");

      return `
        <tr class="${isVariant ? "variant-row" : ""} ${row.isPlaceholder ? "gap-row" : ""}"${rowStyle}>
          <th title="${escapeAttr(witnessTooltip(witness))}"><span class="siglum">${escapeHtml(row.witness)}</span>${badge}</th>
          <td>${gapContent}</td>
        </tr>
      `;
    })
    .join("\n");

  return `
    <section class="block-card">
      <header class="block-head">
        <h4>${dict.block} ${state.selectedBlockIndex + 1}</h4>
        <p>${dict.sourceRange}: ${escapeHtml(String(block.alignmentIndex || ""))}</p>
      </header>
      <div class="table-wrap">
        <table class="synoptic-grid"><tbody>${body || `<tr><td colspan="2">${dict.noWitnesses}</td></tr>`}</tbody></table>
      </div>
      ${renderFootnoteSection(collectBlockNotes(rows))}
    </section>
  `;
}

function renderContinuous() {
  const dict = I18N[state.lang] || I18N.he;
  const units = state.data.units || [];
  const unit = getCurrentUnit();
  const selected = getSelectedWitnesses();

  if (!selected.length) {
    return `<p>${dict.noContinuous}</p>`;
  }

  const canPrev = state.selectedUnitIndex > 0;
  const canNext = state.selectedUnitIndex < units.length - 1;

  const cleanLabel = state.lang === "he" ? "קריאה נקייה (ללא סימנים)" : "Clean reading (no markers)";
  const checkedAttr = state.cleanContinuous ? " checked" : "";

  const unitLabel = `${formatUnitLabelBadge(unit.unitLabel)} ${escapeHtml(unit.title)}`;
  const toolbarHtml = `<div class="continuous-toolbar">
    <label class="clean-toggle-inline"><input type="checkbox" id="inline-clean-continuous"${checkedAttr}> ${escapeHtml(cleanLabel)}</label>
    <div class="cont-unit-nav">
      <button class="cont-nav-btn" type="button" id="cont-unit-prev"${canPrev ? "" : " disabled"}>&#8594; ${state.lang === "he" ? dict.prevUnit : "← " + dict.prevUnit}</button>
      <span class="cont-unit-label">${unitLabel}</span>
      <button class="cont-nav-btn" type="button" id="cont-unit-next"${canNext ? "" : " disabled"}>${state.lang === "he" ? dict.nextUnit : dict.nextUnit + " →"} &#8592;</button>
    </div>
  </div>`;

  // Track which witnesses are actually present in this unit
  const presentSigla = new Set((unit.witnessesUsed || []).map(s => s.toUpperCase()));

  const cards = selected.map((witness) => {
    const present = presentSigla.has(witness.siglum.toUpperCase());
    const fullTip = [witness.fullName || witness.siglum, getWitnessPageForUnit(unit, witness.siglum)].filter(Boolean).join(" | ");
    const headerHtml = `${escapeHtml(witness.siglum)}${witness.fullName && witness.fullName !== witness.siglum ? `<span class="cont-full-name"> – ${escapeHtml(witness.fullName)}</span>` : ""}`;

    if (!present) {
      return `
        <article class="continuous-card missing-card">
          <header title="${escapeAttr(fullTip)}">${headerHtml}</header>
          <div class="continuous-text missing-note">${dict.missingWitness}</div>
        </article>`;
    }

    const pieces = [];
    const markerState = { lastShown: new Map() };
    for (const block of unit.alignmentBlocks || []) {
      const row = (block.rows || []).find((r) => r.witness === witness.siglum);
      if (!row) continue;
      if (row.isPlaceholder) {
        if (!state.cleanContinuous) {
          pieces.push(`<span class="placeholder-pill inline">${dict.gapBadge}</span>`);
        }
      } else {
        const rendered = renderContinuousRowTokens(row.tokens || [], markerState, dict).trim();
        if (rendered) pieces.push(rendered);
      }
    }

    const nonEmptyPieces = pieces.filter((p) => String(p || "").trim().length > 0);

    return `
      <article class="continuous-card">
        <header title="${escapeAttr(fullTip)}">${headerHtml}</header>
        <div class="continuous-text">${nonEmptyPieces.length ? nonEmptyPieces.join(" ") : dict.noTextWitness}</div>
      </article>`;
  }).join("\n");

  const html = `${toolbarHtml}<section class="continuous-grid">${cards}</section>`;

  queueMicrotask(() => {
    const chk = el.unitView.querySelector("#inline-clean-continuous");
    if (chk) {
      chk.addEventListener("change", (e) => {
        state.cleanContinuous = e.target.checked;
        renderUnitBody();
        updateHashState();
      });
    }

    el.unitView.querySelector("#cont-unit-prev")?.addEventListener("click", () => navigateContinuousUnit(-1));
    el.unitView.querySelector("#cont-unit-next")?.addEventListener("click", () => navigateContinuousUnit(1));
  });

  return html;
}

function renderContinuousRowTokens(tokens, markerState, dict) {
  const out = [];
  for (const token of tokens || []) {
    const rendered = renderContinuousToken(token, markerState, dict);
    if (rendered) {
      out.push(rendered);
    }
  }
  return out.join("");
}

function renderContinuousToken(token, markerState, dict) {
  const markerText = String(token?.text || "").trim();

  // Repeated hyphen/dash sequences are structural separators — suppress entirely.
  if (/^[-–—_|]{2,}$/.test(markerText)) {
    return "";
  }

  // Page-break tokens: deduplicate by folio value; show only when page changes.
  if (token?.pageBreak) {
    if (suppressRepeatedContinuousMarker(markerState, "page", token.pageBreak)) {
      return "";
    }
    return renderToken(token);
  }

  // Bracket-enclosed markers (verse refs, page refs, editorial) ──────────────
  if (isBracketTokenText(markerText)) {
    // In clean mode suppress all bracket markers.
    if (state.cleanContinuous) return "";
    const markerType = classifyBracketMarkerForContinuous(markerText);
    // Suppress if same type+value was already shown (only show on change).
    if (suppressRepeatedContinuousMarker(markerState, markerType, markerText)) {
      return "";
    }
    return renderContinuousBracketBadge(markerText, markerType, dict);
  }

  return renderToken(token);
}

/**
 * Render a bracket marker as a non-intrusive labelled badge in continuous-reading mode.
 * Called only after the dedup check — each marker shown at most once until its value changes.
 */
function renderContinuousBracketBadge(text, markerType, dict) {
  const inner = text.replace(/^\[/, "").replace(/\]$/, "").trim();

  // Page-like bracket text (e.g. [עמ' ב] / [דף נה ע"ב])
  if (markerType === "page") {
    return `<span class="inline-mark page-marker cont-ref-badge" title="${escapeAttr(dict.pageMark || "מיקום")}">${escapeHtml(text)}</span>`;
  }

  // Resolved biblical reference — Sefaria tooltip fires via .biblical-marker delegate
  if (markerType === "biblical") {
    const tip = dict.legendBiblicalText || "ציון פסוק מקראי";
    return `<span class="inline-mark biblical-marker cont-ref-badge" title="${escapeAttr(tip)}">${escapeHtml(text)}</span>`;
  }

  // Unresolved biblical reference (abbreviation not yet in lookup table)
  if (markerType === "unresolvedBiblical") {
    const tip = dict.bracketRefUnknown || "הפניה לפסוק";
    return `<span class="inline-mark biblical-marker biblical-unresolved-marker cont-ref-badge" title="${escapeAttr(tip)}">${escapeHtml(text)}</span>`;
  }

  // Ibid — same verse as preceding citation
  if (inner === "שם") {
    const tip = "הפניה לפסוק הקודם (שם)";
    return `<span class="inline-mark unknown-ref-marker cont-ref-badge" title="${escapeAttr(tip)}">↩</span>`;
  }

  // Editor / proofreading marks, e.g. [!]
  if (markerType === "editor") {
    const tip = dict.legendEditorText || "סימן עריכה";
    return `<span class="inline-mark editor-marker cont-ref-badge" title="${escapeAttr(tip)}">${escapeHtml(text)}</span>`;
  }

  // Generic unidentified bracket content
  const tip = dict.bracketRefUnknown || "סימן בסוגריים מרובעים";
  return `<span class="inline-mark unknown-ref-marker cont-ref-badge" title="${escapeAttr(tip)}">${escapeHtml(text)}</span>`;
}

function suppressRepeatedContinuousMarker(markerState, markerType, markerValue) {
  if (!markerType) {
    return false;
  }

  const key = normalizeContinuousMarkerValue(markerValue);
  if (!key) {
    return false;
  }

  const prev = markerState.lastShown.get(markerType);
  if (prev === key) {
    return true;
  }

  markerState.lastShown.set(markerType, key);
  return false;
}

function normalizeContinuousMarkerValue(value) {
  return String(value || "")
    .replace(/^[\[]|[\]]$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function classifyBracketMarkerForContinuous(text) {
  if (!isBracketTokenText(text)) {
    return null;
  }
  if (isPageLikeMarker(text)) {
    return "page";
  }
  if (isBiblicalMarker(text)) {
    return hasResolvableBiblicalRef(text) ? "biblical" : "unresolvedBiblical";
  }
  if (isEditorMarker(text)) {
    return "editor";
  }
  return "unknownBracketRef";
}

/** Navigate to prev/next unit in continuous mode, preserving current witness selection */
function navigateContinuousUnit(direction) {
  const units = state.data.units || [];
  const newIndex = clamp(state.selectedUnitIndex + direction, 0, units.length - 1);
  if (newIndex === state.selectedUnitIndex) return;

  // Capture all currently selected sigla – including witnesses absent in the next unit
  // (they will appear as "missing" cards in renderContinuous)
  const preservedSigla = new Set(state.witnessFilter);

  state.selectedUnitIndex = newIndex;
  state.selectedBlockIndex = 0;
  state.activeVersion = null;

  // Restore the exact selections WITHOUT running alignWitnessSelectionToCurrentUnit
  state.witnessFilter = preservedSigla;
  ensureValidBaseWitness();

  // Render everything manually, bypassing witness realignment
  renderEditionHeader();
  renderUnitList();
  renderBaseWitnessControl();
  renderTabs();
  renderControlVisibility();
  renderUnitHero();
  renderBlockNavigation();
  renderUnitBody();
  renderMarkerLegend();
  updateHashState();
}

function attachContinuousSyncScroll() {
  const panes = Array.from(el.unitView.querySelectorAll(".continuous-text"));
  if (panes.length < 2) {
    return;
  }

  let syncing = false;

  for (const pane of panes) {
    pane.addEventListener("scroll", () => {
      if (syncing) {
        return;
      }

      const maxSourceScroll = Math.max(1, pane.scrollHeight - pane.clientHeight);
      const ratio = pane.scrollTop / maxSourceScroll;

      syncing = true;
      for (const target of panes) {
        if (target === pane) {
          continue;
        }
        const maxTargetScroll = Math.max(0, target.scrollHeight - target.clientHeight);
        target.scrollTop = ratio * maxTargetScroll;
      }

      requestAnimationFrame(() => {
        syncing = false;
      });
    });
  }
}

function renderGapMarkers(tokens) {
  return (tokens || [])
    .map((token) => {
      if (token.pageBreak) {
        return `<span class="inline-mark page-marker">[${escapeHtml(token.pageBreak)}]</span>`;
      }
      const text = String(token.text || "").trim();
      if (/^\[[^\]]+\]$/.test(text)) {
        return `<span class="inline-mark page-marker">${escapeHtml(text)}</span>`;
      }
      return "";
    })
    .join("");
}

function renderEditionMap() {
  const dict = I18N[state.lang] || I18N.he;
  const scopedUnitRefs = getScopedUnitRefs();

  const switcher = `
    <div class="map-mode-switch">
      <button class="seg-btn ${state.mapMode === "units" ? "active" : ""}" type="button" data-map-mode="units">${dict.mapByUnits}</button>
      <button class="seg-btn ${state.mapMode === "witnesses" ? "active" : ""}" type="button" data-map-mode="witnesses">${dict.mapByWitnesses}</button>
    </div>
  `;

  const scopeSwitcher = `
    <div class="map-scope-switch">
      <button class="seg-btn ${state.mapUnitScope === "all" ? "active" : ""}" type="button" data-map-scope="all">${dict.mapScopeAll}</button>
      <button class="seg-btn ${state.mapUnitScope === "midrash" ? "active" : ""}" type="button" data-map-scope="midrash">${dict.mapScopeMidrash}</button>
      <button class="seg-btn ${state.mapUnitScope === "core" ? "active" : ""}" type="button" data-map-scope="core">${dict.mapScopeCore}</button>
    </div>
  `;

  const content = state.mapMode === "units"
    ? renderMapByUnits(scopedUnitRefs)
    : renderMapByWitnesses(scopedUnitRefs);

  queueMicrotask(() => {
    for (const btn of el.unitView.querySelectorAll("button[data-map-mode]")) {
      btn.addEventListener("click", () => {
        state.mapMode = btn.dataset.mapMode || "units";
        renderUnitBody();
        updateHashState();
      });
    }

    for (const btn of el.unitView.querySelectorAll("button[data-map-scope]")) {
      btn.addEventListener("click", () => {
        state.mapUnitScope = btn.dataset.mapScope || "all";
        renderUnitBody();
        updateHashState();
      });
    }

    for (const btn of el.unitView.querySelectorAll("button[data-open-unit]")) {
      btn.addEventListener("click", () => {
        openUnitFromMap(Number(btn.dataset.openUnit || "0"), btn.dataset.openWitness || "");
      });
    }
  });

  return `
    <section class="block-card">
      <header class="block-head">
        <h4>${dict.mapTitle}</h4>
        <p>${dict.mapHelp}</p>
      </header>
      <div class="map-body">
        ${switcher}
        ${scopeSwitcher}
        ${content}
      </div>
    </section>
  `;
}

function renderMapByUnits(unitRefs) {
  const dict = I18N[state.lang] || I18N.he;
  const rows = (unitRefs || []).map(({ unit, index: unitIndex }) => {
    const witnesses = getWitnessesForUnit(unit);
    const coverage = Math.min(100, Math.round((witnesses.length / Math.max(1, state.data.witnesses.length)) * 100));

    const chips = witnesses
      .map((witness) => `<button class="witness-chip mini" type="button" data-open-unit="${unitIndex}" data-open-witness="${escapeAttr(witness.siglum)}" title="${escapeAttr(witnessTooltip(witness))}"><span class="chip-siglum">${escapeHtml(witness.siglum)}</span><span class="chip-full">${escapeHtml(witness.fullName || witness.siglum)}</span></button>`)
      .join("");

    return `
      <tr>
        <td><span class="unit-label-value">${escapeHtml(formatUnitLabelBadge(unit.unitLabel))}</span></td>
        <td><span class="unit-title-value">${escapeHtml(unit.title)}</span></td>
        <td>${unitBlockCount(unit)}</td>
        <td>${witnesses.length}</td>
        <td><div class="coverage-bar"><span style="width:${coverage}%"></span></div></td>
        <td><button class="map-open" type="button" data-open-unit="${unitIndex}">${dict.mapOpen}</button></td>
        <td><div class="map-witness-wrap">${chips}</div></td>
      </tr>
    `;
  }).join("\n");

  return `
    <div class="table-wrap">
      <table class="map-grid">
        <thead>
          <tr>
            <th>${state.lang === "he" ? "יחידה" : "Unit"}</th>
            <th>${state.lang === "he" ? "כותרת" : "Title"}</th>
            <th>${dict.mapBlocks}</th>
            <th>${dict.mapWitnesses}</th>
            <th>${dict.mapCoverage}</th>
            <th>${dict.mapOpen}</th>
            <th>${dict.witnesses}</th>
          </tr>
        </thead>
        <tbody>${rows || `<tr><td colspan="7">${dict.noUnit}</td></tr>`}</tbody>
      </table>
    </div>
  `;
}

function renderMapByWitnesses(unitRefs) {
  const dict = I18N[state.lang] || I18N.he;

  const rows = (state.data.witnesses || []).map((witness) => {
    const unitMatches = [];

    for (const { unit, index: idx } of unitRefs || []) {
      if ((unit.witnessesUsed || []).includes(witness.siglum)) {
        const pages = getWitnessPageForUnit(unit, witness.siglum);
        unitMatches.push({ idx, unit, pages });
      }
    }

    if (!unitMatches.length) {
      return "";
    }

    const unitButtons = unitMatches
      .map(({ idx, unit, pages }) => {
        const label = formatUnitLabelBadge(unit.unitLabel);
        const tip = pages ? `${label} – ${pages}` : label;
        return `<button class="map-open unit-pill" type="button" data-open-unit="${idx}" data-open-witness="${escapeAttr(witness.siglum)}" title="${escapeAttr(tip)}">${escapeHtml(label)}${pages ? `<span class="unit-pill-pages">${escapeHtml(pages)}</span>` : ""}</button>`;
      })
      .join(" ");

    const coverage = Math.min(100, Math.round((unitMatches.length / Math.max(1, state.data.units.length)) * 100));
    const wDesc = [witness.fullName && witness.fullName !== witness.siglum ? witness.fullName : "", witness.city].filter(Boolean).join(" | ");

    return `
      <tr>
        <td title="${escapeAttr(witnessTooltip(witness))}">
          <div class="map-witness-name">
            <span class="siglum">${escapeHtml(witness.siglum)}</span>
            ${wDesc ? `<span class="full">${escapeHtml(wDesc)}</span>` : ""}
          </div>
        </td>
        <td>${unitMatches.length}</td>
        <td><div class="coverage-bar"><span style="width:${coverage}%"></span></div></td>
        <td><div class="unit-pill-wrap">${unitButtons}</div></td>
      </tr>
    `;
  }).filter(Boolean).join("\n");

  return `
    <div class="table-wrap">
      <table class="map-grid">
        <thead>
          <tr>
            <th>${dict.witnesses}</th>
            <th>${state.lang === "he" ? "מספר יחידות" : "Unit count"}</th>
            <th>${dict.mapCoverage}</th>
            <th>${state.lang === "he" ? "יחידות" : "Units"}</th>
          </tr>
        </thead>
        <tbody>${rows || `<tr><td colspan="4">${dict.noWitnesses}</td></tr>`}</tbody>
      </table>
    </div>
  `;
}

function renderMarkerLegend() {
  const dict = I18N[state.lang] || I18N.he;
  el.markerLegend.innerHTML = `
    <details class="legend-drawer">
      <summary>${dict.legendTitle}</summary>
      <p class="legend-help">${dict.legendHelp}</p>
      <div class="legend-grid">
        <span class="legend-section-head">${state.lang === "he" ? "שפות וצבעים" : "Languages & Colours"}</span>
        <span></span>
        <span><i class="swatch aramaic"></i> ${dict.legendAramaicText}</span>
        <span><i class="swatch hebrew"></i> ${dict.legendHebrewText}</span>

        <span class="legend-section-head">${state.lang === "he" ? "סימני מיקום" : "Location Markers"}</span>
        <span></span>
        <span><i class="inline-mark page-marker">[מ כ ע"א]</i> ${dict.legendPageText}</span>
        <span><i class="biblical-marker">[שמות א', ב]</i> ${dict.legendBiblicalText}</span>
        <span><i class="unknown-ref-marker">[שמ' ?]</i> ${dict.legendUnknownBracketText}</span>
        <span><i class="inline-mark line-marker">↵ שורה</i> ${dict.legendLineText}</span>

        <span class="legend-section-head">${state.lang === "he" ? "עריכה ועמימות" : "Editing & Uncertainty"}</span>
        <span></span>
        <span><i class="editor-marker editor-marker-sample">{הערת מהדיר}</i> ${dict.legendEditorText}</span>
        <span><i class="token deletion">מילה</i> ${dict.legendDeletionText}</span>
        <span><i class="token unclear">מילה</i> ${dict.legendUnclearText}</span>
        <span><i class="token supplied">מילה</i> ${dict.legendSuppliedText}</span>
        <span><sup class="footnote-ref">א</sup> ${dict.legendFootnoteText}</span>

        <span class="legend-section-head">${state.lang === "he" ? "השוואה בין נוסחאות" : "Textual Comparison"}</span>
        <span></span>
        <span><i class="placeholder-pill">${dict.gapBadge}</i> ${dict.legendGapText}</span>
        <span><i class="variant-badge">Δ</i> ${dict.legendVariantText}</span>
        <span><i class="legend-dash">—</i> ${dict.legendDashText}</span>
      </div>
    </details>
  `;
}

function getScopedUnitRefs() {
  return (state.data.units || [])
    .map((unit, index) => ({ unit, index }))
    .filter(({ unit }) => {
      const midrash = isMidrashUnit(unit);
      if (state.mapUnitScope === "midrash") {
        return midrash;
      }
      if (state.mapUnitScope === "core") {
        return !midrash;
      }
      return true;
    });
}

function isMidrashUnit(unit) {
  const bag = [
    unit?.title || "",
    unit?.segmentLabel || "",
    ...(unit?.versionNotes || [])
  ].join(" ").toLowerCase();

  return bag.includes("מדרש הנעלם") || bag.includes("midrash ha neelam") || bag.includes("midrash haneelam");
}

function formatUnitLabelBadge(label) {
  const clean = String(label || "").trim().replace(/[\[\]]/g, "");
  return `[${clean}]`;
}

function openUnitFromMap(unitIndex, preferredWitness = "") {
  state.selectedUnitIndex = clamp(unitIndex, 0, (state.data.units || []).length - 1);
  state.mainTab = "text";
  state.selectedBlockIndex = 0;
  alignWitnessSelectionToCurrentUnit(true);

  if (preferredWitness) {
    state.witnessFilter.add(preferredWitness);
    state.baseWitness = preferredWitness;
  }

  ensureValidBaseWitness();
  renderAll();
  updateHashState();
}

function alignWitnessSelectionToCurrentUnit(forceReset = false) {
  const allowed = new Set(getCurrentUnitWitnesses().map((w) => w.siglum));
  if (!allowed.size) {
    state.witnessFilter = new Set();
    state.baseWitness = "";
    return;
  }

  const next = new Set();
  if (!forceReset) {
    for (const siglum of state.witnessFilter) {
      if (allowed.has(siglum)) {
        next.add(siglum);
      }
    }
  }

  if (!next.size) {
    for (const siglum of allowed) {
      next.add(siglum);
    }
  }

  state.witnessFilter = next;
}

function getCurrentUnit() {
  return (state.data.units || [])[state.selectedUnitIndex] || null;
}

function getCurrentBlocks() {
  return getCurrentUnit()?.alignmentBlocks || [];
}

/** Normalize a raw version label to its canonical form, e.g.
 * "גרסהא" → "גרסה א",  "גרסה א2כבר החלה..." → "גרסה א2" */
function normalizeVersionName(raw) {
  const m = String(raw || "").trim().match(/^(גרסה)\s*([א-ת])(\d*)/u);
  if (!m) return "";
  return `${m[1]} ${m[2]}${m[3]}`; // always: "גרסה" + space + letter + optional digit
}

function getWitnessesForUnit(unit) {
  const sigla = new Set(unit.witnessesUsed || []);
  for (const witness of unit.witnessLegend || []) {
    if (witness.siglum) {
      sigla.add(witness.siglum);
    }
  }

  // Build siglum → normalized version map from structured versionEntries
  const versionBySiglum = new Map();
  for (const entry of unit.versionEntries || []) {
    if (entry.isStructured && entry.siglum && entry.version) {
      const vNorm = normalizeVersionName(entry.version);
      if (vNorm) versionBySiglum.set(entry.siglum, vNorm);
    }
  }

  const hebrewRank = { א:1, ב:2, ג:3, ד:4, ה:5, ו:6, ז:7, ח:8, ט:9 };
  const verSortKey = (siglum) => {
    const v = versionBySiglum.get(siglum);
    if (!v) return [999, 0]; // unversioned witnesses: after all versioned
    const m = v.match(/^גרסה\s*([א-ת])(\d*)$/u);
    if (!m) return [998, 0]; // shouldn't happen after normalizeVersionName
    return [hebrewRank[m[1]] ?? 50, m[2] ? Number(m[2]) : 0];
  };

  return Array.from(sigla)
    .map((siglum) => findWitness(siglum))
    .sort((a, b) => {
      const [aLet, aNum] = verSortKey(a.siglum);
      const [bLet, bNum] = verSortKey(b.siglum);
      if (aLet !== bLet) return aLet - bLet;
      if (aNum !== bNum) return aNum - bNum;
      // Within same version group: letter-prefix first, digit-prefix last, then alphabetical
      const aDigit = /^\d/.test(a.siglum);
      const bDigit = /^\d/.test(b.siglum);
      if (aDigit !== bDigit) return aDigit ? 1 : -1;
      return a.siglum.localeCompare(b.siglum, undefined, { numeric: true, sensitivity: "base" });
    });
}

/** Group witnesses by version label for display in the chip panel.
 * Witnesses must already be sorted by version (from getWitnessesForUnit). */
function getWitnessVersionGroups(unit, witnesses) {
  const versionBySiglum = new Map();
  for (const entry of unit.versionEntries || []) {
    if (entry.isStructured && entry.siglum && entry.version) {
      const vNorm = normalizeVersionName(entry.version);
      if (vNorm) versionBySiglum.set(entry.siglum, vNorm);
    }
  }
  const groups = [];
  let lastVer = null;
  for (const w of witnesses) {
    const v = versionBySiglum.get(w.siglum) || "";
    if (v !== lastVer) {
      groups.push({ version: v, witnesses: [] });
      lastVer = v;
    }
    groups[groups.length - 1].witnesses.push(w);
  }
  return groups;
}

function getCurrentUnitWitnesses() {
  const unit = getCurrentUnit();
  return unit ? getWitnessesForUnit(unit) : [];
}

function getSelectedWitnesses() {
  return getCurrentUnitWitnesses().filter((witness) => state.witnessFilter.has(witness.siglum));
}

function ensureValidBaseWitness() {
  if (!state.baseWitness || !state.witnessFilter.has(state.baseWitness)) {
    const selected = getSelectedWitnesses();
    // the edition's declared base text (Mantua print, siglum MN) when present, otherwise the first witness
    const preferred = selected.find((witness) => witness.siglum === "MN") || selected[0];
    state.baseWitness = preferred ? preferred.siglum : "";
  }
}

function ensureUnitSelection() {
  const units = state.data.units || [];
  if (!units.length) {
    state.selectedUnitIndex = 0;
    return;
  }

  state.selectedUnitIndex = clamp(state.selectedUnitIndex, 0, units.length - 1);
  if (!unitBlockCount(units[state.selectedUnitIndex])) {
    const withText = units.findIndex((unit) => unitBlockCount(unit) > 0);
    if (withText >= 0) {
      state.selectedUnitIndex = withText;
    }
  }
}

function jumpToBlock(index) {
  const blocks = getCurrentBlocks();
  if (!blocks.length) {
    state.selectedBlockIndex = 0;
    renderBlockNavigation();
    renderUnitBody();
    return;
  }

  state.selectedBlockIndex = clamp(index, 0, blocks.length - 1);
  renderBlockNavigation();
  renderUnitBody();
  updateHashState();
}

function collectBlockNotes(rows) {
  const seen = new Set();
  const notes = [];

  for (const row of rows || []) {
    for (const token of row.tokens || []) {
      if (!token.footnoteRef || !token.footnoteText || seen.has(token.footnoteRef)) {
        continue;
      }
      seen.add(token.footnoteRef);
      notes.push({ id: token.footnoteRef, text: token.footnoteText });
    }
  }

  return notes;
}

function renderFootnoteSection(notes) {
  const dict = I18N[state.lang] || I18N.he;
  if (!notes.length) {
    return "";
  }

  const items = notes
    .map((note) => `<li><span class="note-id">${escapeHtml(note.id)}</span> ${escapeHtml(note.text)}</li>`)
    .join("\n");

  return `<section class="footnote-box"><h5>${dict.footnotes}</h5><ol>${items}</ol></section>`;
}

function renderToken(token) {
  const dict = I18N[state.lang] || I18N.he;
  const cleanContinuous = state.viewMode === "continuous" && state.cleanContinuous;

  if (cleanContinuous) {
    if (token.editorialNote || token.lineBreak || token.pageBreak || token.footnoteRef) {
      return "";
    }

    const markerText = String(token.text || "").trim();
    if (isStandaloneMarker(markerText)) {
      return "";
    }
  }

  if (token.editorialNote && !state.showEditorial) {
    return "";
  }
  if (token.lineBreak && !state.showLineBreaks) {
    return "";
  }
  if (token.pageBreak && !state.showPageBreaks) {
    return "";
  }

  if (token.lineBreak) {
    return `<span class="inline-mark line-marker">↵ ${dict.lineMark}</span>`;
  }
  if (token.pageBreak) {
    return `<span class="inline-mark page-marker">[${dict.pageMark}:${escapeHtml(token.pageBreak)}]</span>`;
  }
  if (token.footnoteRef) {
    const tip = token.footnoteText ? ` title="${escapeAttr(token.footnoteText)}"` : "";
    return `<sup class="footnote-ref"${tip}>${escapeHtml(token.footnoteRef)}</sup>`;
  }

  const text = token.text || "";
  const classes = ["token"];
  const bracketToken = isBracketTokenText(text);
  const pageLikeToken = isPageLikeMarker(text);
  const biblicalToken = isBiblicalMarker(text);
  const editorToken = isEditorMarker(text);

  if (!state.showSourceColors && token.lang) {
    classes.push(`lang-${token.lang}`);
  }
  if (token.editorialNote) {
    classes.push("editorial-marker");
  }
  if (token.deletion) {
    classes.push("deletion");
  }
  if (token.unclear) {
    classes.push("unclear");
  }
  if (token.supplied) {
    classes.push("supplied");
  }
  if (biblicalToken) {
    classes.push("biblical-marker");
    if (!hasResolvableBiblicalRef(text)) {
      classes.push("biblical-unresolved-marker");
    }
  }
  if (pageLikeToken) {
    classes.push("page-marker");
  }
  if (editorToken) {
    classes.push("editor-marker");
  }
  if (bracketToken && !pageLikeToken && !biblicalToken && !editorToken) {
    classes.push("unknown-ref-marker");
  }

  const styleParts = [];
  if (state.showSourceColors && token.textColor) {
    styleParts.push(`color:#${token.textColor}`);
  }
  if (state.showSourceColors && token.backgroundColor) {
    styleParts.push(`background-color:#${token.backgroundColor}`);
  }

  const style = styleParts.length ? ` style="${styleParts.join(";")}"` : "";
  return `<span class="${classes.join(" ")}"${style}>${highlightText(text, state.searchQuery)}</span>`;
}

function renderInlineTokens(tokens) {
  return (tokens || []).map((token) => renderToken(token)).join("");
}

function normalizeRowText(row) {
  if (row.isPlaceholder) {
    return "__GAP__";
  }
  return (row.tokens || []).map((token) => token.text || "").join("").replace(/\s+/g, " ").trim();
}

function findWitness(siglum) {
  return (state.data.witnesses || []).find((w) => w.siglum === siglum) || {
    siglum,
    fullName: siglum,
    city: "",
    shelfmark: "",
    kind: "manuscript"
  };
}

function witnessTooltip(witness) {
  return [witness.fullName, witness.city, witness.shelfmark].filter(Boolean).join(" | ");
}

function buildTitleMarkers(markers = {}) {
  const stars = "*".repeat(Math.max(0, markers.asterisks || 0));
  const flowers = "#".repeat(Math.max(0, markers.flowers || 0));
  return stars || flowers ? ` (${stars}${flowers})` : "";
}

function dedupeStrings(values) {
  const set = new Set();
  const output = [];
  for (const value of values || []) {
    const key = String(value || "").trim();
    if (!key || set.has(key)) {
      continue;
    }
    set.add(key);
    output.push(key);
  }
  return output;
}

function highlightText(text, query) {
  const value = String(text || "");
  if (!query) {
    return escapeHtml(value);
  }

  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(escaped, "gi");
  let cursor = 0;
  let out = "";
  let match;

  while ((match = regex.exec(value)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    out += escapeHtml(value.slice(cursor, start));
    out += `<mark>${escapeHtml(value.slice(start, end))}</mark>`;
    cursor = end;
  }

  out += escapeHtml(value.slice(cursor));
  return out;
}

function isPageLikeMarker(text) {
  return /^\[[^\]]*(ע"[אב]|דף|עמ'|ט"[אב]|[א-ת]{1,3}\s*ע"[אב])[^\]]*\]$/.test(String(text || "").trim());
}

function isBracketTokenText(text) {
  return /^\[[^\]]+\]$/.test(String(text || "").trim());
}

function isBiblicalMarker(text) {
  const s = String(text || "").trim();
  if (!s.startsWith("[") || !s.endsWith("]")) return false;
  if (isPageLikeMarker(s)) return false;
  const inner = s.slice(1, -1).trim();
  // Must contain at least one Hebrew letter
  if (!/[א-ת]/.test(inner)) return false;
  // Must NOT look like a page/folio marker
  if (/ע"[אב]/.test(inner) || /דף/.test(inner) || /עמ'/.test(inner)) return false;
  // Geresh / gershayim pattern: שמות א' ב or שי"ש ב or שמ"א א
  if (/[א-ת][\u05F3\u05F4'"]\s*[א-ת0-9]/.test(inner)) return true;
  // Colon chapter:verse: ישעיה מ:ג
  if (/[א-ת]{2,}\s+[א-ת0-9]+\s*:\s*[0-9א-ת]/.test(inner)) return true;
  // Hebrew numerals after book (with possible comma/space): [בראשית א ב] [שמות ב, ג]
  if (/^[א-ת]{2,}[\s,]+[א-ת]{1,3}(\s|,|$)/.test(inner)) return true;
  // Abbreviated book-name + numbers: [שי"ש ב טז] – gershayim in book abbrev covered above
  // Full numeric chapter/verse: e.g. [בראשית 1:1]
  if (/[א-ת]{2,}\s+\d+[:\s,]\d*/.test(inner)) return true;
  return false;
}

function isEditorMarker(text) {
  return /[{}<>^]|\[!\]/.test(String(text || ""));
}

// ── Sefaria verse tooltip ─────────────────────────────────────────────────────

const SEFARIA_BOOK_MAP = {
  // Torah
  בראשית: "Genesis", שמות: "Exodus", ויקרא: "Leviticus", במדבר: "Numbers", דברים: "Deuteronomy",
  // Torah abbreviations (geresh notation used in Zohar MSS)
  "בר'": "Genesis", "שמ'": "Exodus", "ויק'": "Leviticus", "במ'": "Numbers", "דב'": "Deuteronomy",
  // Prophets
  יהושע: "Joshua", שופטים: "Judges",
  "שמואל": "Samuel", "שמ\"א": "I Samuel", "שמ\"ב": "II Samuel",
  "מלכים": "Kings", "מל\"א": "I Kings", "מל\"ב": "II Kings",
  "ישעיה": "Isaiah", "ישע'": "Isaiah", "ישע\"י": "Isaiah", "יש'": "Isaiah",
  ירמיה: "Jeremiah", "יר'": "Jeremiah",
  יחזקאל: "Ezekiel", "יח'": "Ezekiel",
  הושע: "Hosea", "הו'": "Hosea",
  יואל: "Joel", עמוס: "Amos", עובדיה: "Obadiah",
  יונה: "Jonah", מיכה: "Micah", "מיכ'": "Micah",
  נחום: "Nahum", חבקוק: "Habakkuk",
  צפניה: "Zephaniah", חגי: "Haggai", זכריה: "Zechariah", "זכ'": "Zechariah", מלאכי: "Malachi",
  // Writings
  תהלים: "Psalms", "תה\"ל": "Psalms", "תה'": "Psalms",
  משלי: "Proverbs", "מש\"ל": "Proverbs", "מש'": "Proverbs",
  איוב: "Job",
  שיר: "Song of Songs", "שיר השירים": "Song of Songs", "שה\"ש": "Song of Songs", "שי\"ש": "Song of Songs", "שיר'": "Song of Songs",
  רות: "Ruth", איכה: "Lamentations", "איכ'": "Lamentations",
  קהלת: "Ecclesiastes", "קה'": "Ecclesiastes",
  אסתר: "Esther", דניאל: "Daniel", עזרא: "Ezra", נחמיה: "Nehemiah",
  "דברי הימים": "Chronicles", "דה\"י": "Chronicles", "ד\"ה": "Chronicles",
  "דה\"א": "I Chronicles", "דה\"ב": "II Chronicles",
};

const sefariaCache = new Map();
const biblicalRefParseCache = new Map();

function hasResolvableBiblicalRef(text) {
  const key = String(text || "").trim();
  if (!key) {
    return false;
  }
  if (biblicalRefParseCache.has(key)) {
    return biblicalRefParseCache.get(key);
  }
  const resolvable = Boolean(parseBiblicalRef(key));
  biblicalRefParseCache.set(key, resolvable);
  return resolvable;
}

function parseBiblicalRef(text) {
  // Strip brackets; normalize Hebrew gershayim/geresh to ASCII for SEFARIA_BOOK_MAP key lookup
  const inner = String(text || "")
    .replace(/^\[/, "").replace(/\]$/, "").trim()
    .replace(/\u05F4/g, '"')   // HEBREW PUNCTUATION GERSHAYIM ״ → ASCII "
    .replace(/\u05F3/g, "'");  // HEBREW PUNCTUATION GERESH ׳ → ASCII '
  // Try longest matching book name first (including abbreviations with gershayim)
  for (const heBook of Object.keys(SEFARIA_BOOK_MAP).sort((a, b) => b.length - a.length)) {
    // Build a regex that matches the book key literally (escape for regex)
    const escapedKey = heBook.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp("^" + escapedKey + "\\s*");
    if (!re.test(inner)) continue;
    const rest = inner.slice(heBook.length).trim();
    // Parse chapter and verse from remainder (Hebrew or Arabic numerals)
    const numStr = rest
      .replace(/[\u05F3\u05F4'"׳״]/g, ".") // geresh/gershayim → dot separator
      .replace(/[,\s:·]+/g, ".")
      .replace(/\.{2,}/g, ".");
    const numParts = numStr.split(".").filter(Boolean);
    if (numParts.length >= 1) {
      const enBook = SEFARIA_BOOK_MAP[heBook];
      const chapter = toArabicNumeral(numParts[0]);
      const verse = numParts[1] ? toArabicNumeral(numParts[1]) : null;
      if (chapter > 0) return { book: enBook, chapter, verse };
    }
  }
  return null;
}

function toArabicNumeral(s) {
  if (!s) return 0;
  if (/^\d+$/.test(s)) return Number(s);
  const hebrewValues = { א:1,ב:2,ג:3,ד:4,ה:5,ו:6,ז:7,ח:8,ט:9,י:10,כ:20,ך:20,ל:30,מ:40,ם:40,נ:50,ן:50,ס:60,ע:70,פ:80,ף:80,צ:90,ץ:90,ק:100,ר:200,ש:300,ת:400 };
  let sum = 0;
  for (const ch of s.replace(/["'׳״]/g, "")) sum += hebrewValues[ch] || 0;
  return sum;
}

async function fetchSefariaVerse(ref) {
  const key = `${ref.book}.${ref.chapter}.${ref.verse || ""}`;
  if (sefariaCache.has(key)) return sefariaCache.get(key);
  const url = ref.verse
    ? `https://www.sefaria.org/api/texts/${encodeURIComponent(ref.book)}.${ref.chapter}.${ref.verse}?lang=he&context=0`
    : `https://www.sefaria.org/api/texts/${encodeURIComponent(ref.book)}.${ref.chapter}?lang=he&context=0`;
  try {
    const resp = await fetch(url);
    if (!resp.ok) { sefariaCache.set(key, null); return null; }
    const data = await resp.json();
    const heText = Array.isArray(data.he) ? data.he.join(" ") : (data.he || "");
    const cleaned = heText.replace(/<[^>]+>/g, "").trim().slice(0, 300);
    sefariaCache.set(key, cleaned || null);
    return sefariaCache.get(key);
  } catch {
    sefariaCache.set(key, null);
    return null;
  }
}

let sefariaTooltipEl = null;
function getSefariaTooltip() {
  if (!sefariaTooltipEl) {
    sefariaTooltipEl = document.createElement("div");
    sefariaTooltipEl.className = "sefaria-tooltip";
    sefariaTooltipEl.style.display = "none";
    document.body.appendChild(sefariaTooltipEl);
  }
  return sefariaTooltipEl;
}

document.addEventListener("mouseover", async (e) => {
  const target = e.target.closest(".biblical-marker");
  if (!target) return;
  const text = target.textContent;
  const ref = parseBiblicalRef(text);
  if (!ref) return;

  const tooltip = getSefariaTooltip();
  tooltip.textContent = "...";
  tooltip.style.display = "block";
  positionTooltip(tooltip, target);

  const verse = await fetchSefariaVerse(ref);
  if (verse) {
    tooltip.textContent = verse;
    positionTooltip(tooltip, target);
  } else {
    tooltip.style.display = "none";
  }
});

document.addEventListener("mouseout", (e) => {
  const target = e.target.closest(".biblical-marker");
  if (!target) return;
  const tooltip = getSefariaTooltip();
  if (!e.relatedTarget || !tooltip.contains(e.relatedTarget)) {
    tooltip.style.display = "none";
  }
});

tooltip_el_hide: {
  document.addEventListener("mouseover", (e) => {
    if (!e.target.closest(".sefaria-tooltip") && !e.target.closest(".biblical-marker")) {
      if (sefariaTooltipEl) sefariaTooltipEl.style.display = "none";
    }
  });
}

function positionTooltip(tooltip, anchor) {
  const rect = anchor.getBoundingClientRect();
  const scrollY = window.scrollY || document.documentElement.scrollTop;
  tooltip.style.top = `${rect.bottom + scrollY + 4}px`;
  tooltip.style.left = `${Math.max(4, rect.left)}px`;
}

function isStandaloneMarker(text) {
  const value = String(text || "").trim();
  if (!value) {
    return false;
  }

  if (/^[-–—_|]{3,}$/.test(value)) {
    return true;
  }
  if (isPageLikeMarker(value) || isBiblicalMarker(value) || isEditorMarker(value)) {
    return true;
  }
  if (isBracketTokenText(value)) {
    return true;
  }
  if (/^\[[0-9]+[אב]?\]$/.test(value)) {
    return true;
  }
  if (/^\[[א-ת]{1,3}\s*[אב]?\]$/.test(value)) {
    return true;
  }

  return false;
}

function applyHashState() {
  const hash = location.hash.replace(/^#/, "");
  if (!hash) {
    return;
  }

  const params = new URLSearchParams(hash);
  const unit = Number(params.get("u"));
  const block = Number(params.get("b"));
  const view = params.get("v");
  const tab = params.get("t");
  const lang = params.get("l");
  const mapScope = params.get("ms");
  const cleanContinuous = params.get("cm");

  if (Number.isFinite(unit) && unit > 0) {
    state.selectedUnitIndex = unit - 1;
  }
  if (Number.isFinite(block) && block > 0) {
    state.selectedBlockIndex = block - 1;
  }
  if (view === "synoptic" || view === "continuous" || view === "readings") {
    state.viewMode = view;
  }
  if (tab === "text" || tab === "map" || EXTRA_TABS.includes(tab)) {
    state.mainTab = tab;
  } else if (tab === "edition" || tab === "compare") {
    state.mainTab = "unit";
  }
  if (lang === "he" || lang === "en") {
    state.lang = lang;
  }
  if (mapScope === "all" || mapScope === "midrash" || mapScope === "core") {
    state.mapUnitScope = mapScope;
  }
  if (cleanContinuous === "1") {
    state.cleanContinuous = true;
  }
  applyHash(params);
}

function updateHashState() {
  const params = new URLSearchParams();
  params.set("u", String(state.selectedUnitIndex + 1));
  params.set("b", String(state.selectedBlockIndex + 1));
  params.set("v", state.viewMode);
  params.set("t", state.mainTab);
  params.set("l", state.lang);
  params.set("ms", state.mapUnitScope);
  params.set("cm", state.cleanContinuous ? "1" : "0");
  for (const [key, value] of hashParams()) {
    params.set(key, value);
  }
  location.hash = params.toString();
  document.documentElement.dataset.workspace=state.mainTab;
  if (window.parent !== window) window.parent.postMessage({type:"yovlei-state", unit:state.selectedUnitIndex,block:state.selectedBlockIndex,tab:state.mainTab}, location.origin);
}

function buildTeiXml(data) {
  const lines = [];
  lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  lines.push('<TEI xmlns="http://www.tei-c.org/ns/1.0">');
  lines.push("  <teiHeader>");
  lines.push("    <fileDesc>");
  lines.push(`      <titleStmt><title>${escapeXml(data.edition?.title || "Yovlei Zohar")}</title></titleStmt>`);
  lines.push("      <publicationStmt><p>Generated by Yovlei Zohar platform.</p></publicationStmt>");
  lines.push("      <sourceDesc><listWit>");

  for (const witness of data.witnesses || []) {
    const description = [witness.fullName, witness.city, witness.shelfmark].filter(Boolean).join(" | ");
    lines.push(`        <witness xml:id="${escapeXmlAttr(witness.siglum)}">${escapeXml(description || witness.siglum)}</witness>`);
  }

  lines.push("      </listWit></sourceDesc>");
  lines.push("    </fileDesc>");
  lines.push('    <encodingDesc><variantEncoding method="parallel-segmentation" location="internal"/></encodingDesc>');
  lines.push("  </teiHeader>");
  lines.push("  <text><body>");

  for (const unit of data.units || []) {
    lines.push(`    <div type="unit" n="${escapeXmlAttr(String(unit.id))}" xml:id="unit-${escapeXmlAttr(String(unit.id))}">`);
    lines.push(`      <head>${escapeXml(unit.title || "")}</head>`);

    for (const intro of unit.introduction || []) {
      lines.push(`      <note type="introduction">${tokensToTei(intro.tokens || [])}</note>`);
    }

    for (const block of unit.alignmentBlocks || []) {
      lines.push(`      <app n="${escapeXmlAttr(String(block.alignmentIndex || ""))}">`);
      for (const row of block.rows || []) {
        lines.push(`        <rdg wit="#${escapeXmlAttr(row.witness || "")}">${tokensToTei(row.tokens || [])}</rdg>`);
      }
      lines.push("      </app>");
    }

    lines.push("    </div>");
  }

  lines.push("  </body></text>");
  lines.push("</TEI>");
  return lines.join("\n");
}

function tokensToTei(tokens) {
  return (tokens || []).map((token) => {
    if (token.lineBreak) {
      return "<lb/>";
    }
    if (token.pageBreak) {
      return `<pb n="${escapeXmlAttr(token.pageBreak)}"/>`;
    }
    if (token.footnoteRef) {
      return `<note place="foot" n="${escapeXmlAttr(token.footnoteRef)}">${escapeXml(token.footnoteText || "")}</note>`;
    }

    const raw = escapeXml(token.text || "");
    if (!raw) {
      return "";
    }

    let value = raw;
    if (token.supplied) {
      value = `<supplied>${value}</supplied>`;
    }
    if (token.unclear) {
      value = `<unclear>${value}</unclear>`;
    }
    if (token.deletion) {
      value = `<del>${value}</del>`;
    }

    const rend = buildRend(token);
    return rend ? `<seg rend="${escapeXmlAttr(rend)}">${value}</seg>` : value;
  }).join("");
}

function buildRend(token) {
  const parts = [];
  if (token.textColor) {
    parts.push(`color:#${token.textColor}`);
  }
  if (token.backgroundColor) {
    parts.push(`background:#${token.backgroundColor}`);
  }
  if (token.editorialNote) {
    parts.push("editorial-note");
  }
  return parts.join(";");
}

function downloadText(fileName, text, mimeType) {
  const blob = new Blob([text], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function clamp(value, min, max) {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.max(min, Math.min(max, value));
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function escapeXmlAttr(value) {
  return escapeXml(value).replaceAll("\n", " ");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("\n", " ");
}

if(new URLSearchParams(location.search).get("embedded")==="1")document.documentElement.classList.add("embedded4");

// The outer edition owns unit/workspace navigation in embedded mode.
window.addEventListener("message", e => {
  if (e.origin !== location.origin || e.source !== window.parent || e.data?.type !== "yovlei-command" || !state.data) return;
  const d=e.data;
  if (!Number.isInteger(d.unit) || d.unit<0 || d.unit>=state.data.units.length || !["unit","families","search","witness","notes","map","text"].includes(d.tab)) return;
  state.selectedUnitIndex=d.unit; state.selectedBlockIndex=Math.max(0,Number.isInteger(d.block)?d.block:0); state.mainTab=d.tab;
  ensureUnitSelection(); alignWitnessSelectionToCurrentUnit(true); ensureValidBaseWitness(); renderAll(); updateHashState();
});
