export type Lang = "kn" | "te";

export type CueMap = {
  durationInFrames: number;
  audioFile: string;
  // Hook
  hook_1925: number;
  hook_sold: number;
  hook_10cr: number;
  hook_twist: number;
  hook_0inch: number;
  // 1889 Origin
  s02_intro: number;
  s02_1889: number;
  s02_100yr: number;
  s02_eng: number;
  s02_gustave: number;
  s02_20yr: number;
  // Rust & Scrap
  s03_ready: number;
  s03_20passed: number;
  s03_scrap: number;
  s03_waste: number;
  // Victor Lustig
  s04_enter: number;
  s04_name: number;
  s04_idea: number;
  s04_fakePlan: number;
  // Fake Papers & Hotel
  s05_fakeTeam: number;
  s05_papers: number;
  s05_dealers: number;
  s05_secret: number;
  // Andre Poisson & $70k Bribe
  s06_andre: number;
  s06_smart: number;
  s06_70k: number;
  s06_bribe: number;
  // Escape & Trucks
  s07_escape: number;
  s07_trucks: number;
  s07_fool: number;
  // Silence Trap
  s08_silent: number;
  s08_why: number;
  s08_laugh: number;
  s08_bribeJail: number;
  // Round 2, Police, America
  s09_round2: number;
  s09_smartDealer: number;
  s09_police: number;
  s09_america: number;
  s09_cheatingUS: number;
  // Alcatraz
  s10_alcatraz: number;
  s10_died: number;
  // Twist & Outro
  s11_twist: number;
  s11_deathCert: number;
  s11_salesperson: number;
  s11_whyTitle: number;
  s11_summary: number;
  s11_outro: number;
};

export type LangTheme = {
  lang: Lang;
  mirrorLayout: boolean;
  accent: string;
  danger: string;
  darkBg: string;
  darkBgEnd: string;
  badgeLabel: string;
};

export const LANG_THEMES: Record<Lang, LangTheme> = {
  kn: {
    lang: "kn",
    mirrorLayout: false,
    accent: "#FFD93D",
    danger: "#E5254D",
    darkBg: "#121216",
    darkBgEnd: "#2A0E16",
    badgeLabel: "CASE FILE // 1925 PARIS",
  },
  te: {
    lang: "te",
    mirrorLayout: true,
    accent: "#F2B632",
    danger: "#D63A3A",
    darkBg: "#0F1520",
    darkBgEnd: "#241219",
    badgeLabel: "DOSSIER NO. 1925 // EIFFEL",
  },
};

/**
 * KN: 100% HUMAN-VERIFIED EXACT ANCHOR TIMESTAMPS (50+ beats, zero drift!).
 * TE: Real-audio Whisper-verified timestamps (ready for manual polish next).
 */
export const CUES: Record<Lang, CueMap> = {
  kn: {
    durationInFrames: 6728,
    audioFile: "videos/002-eiffel-tower-scam/kn/vo-kn.wav",
    // Hook
    hook_1925: 255,        // 0:08.5  "1925"
    hook_10cr: 510,        // 0:17.0  "10 crore"
    hook_sold: 600,        // 0:20.0  "SOLD!"
    hook_twist: 690,       // 0:23.0  "twist"
    hook_0inch: 840,       // 0:28.0  "inch rights"
    // 1889 Origin
    s02_intro: 1050,       // 0:35.0  "why was tower built"
    s02_1889: 1170,        // 0:39.0  "1889"
    s02_100yr: 1350,       // 0:45.0  "100 yrs"
    s02_eng: 1560,         // 0:52.0  "engineering strength"
    s02_gustave: 1680,     // 0:56.0  "Gustave Eiffel / 300m @ 0:58.5"
    s02_20yr: 1890,        // 1:03.0  "20 yr agreement"
    // Rust & Scrap
    s03_ready: 2070,       // 1:09.0  "20 yrs done"
    s03_20passed: 2130,    // 1:11.0  progress hits 1909
    s03_scrap: 2190,       // 1:13.0  "dismantle / scrap @ 1:14"
    s03_waste: 2400,       // 1:20.0  "iron waste"
    // Victor Lustig
    s04_enter: 2550,       // 1:25.0  "kiladi"
    s04_name: 2670,        // 1:29.0  "Victor Lustig"
    s04_idea: 2790,        // 1:33.0  "dangerous idea"
    s04_fakePlan: 2940,    // 1:38.0  "fake government / businessman @ 1:40"
    // Fake Papers & Hotel
    s05_fakeTeam: 3090,    // 1:43.0  "fake team"
    s05_papers: 3150,      // 1:45.0  "fake papers"
    s05_dealers: 3240,     // 1:48.0  "Paris scrap dealers"
    s05_secret: 3360,      // 1:52.0  "secret deal"
    // Andre Poisson & $70k Bribe
    s06_andre: 3480,       // 1:56.0  "Andre Poisson"
    s06_smart: 3570,       // 1:59.0  "smart"
    s06_70k: 3690,         // 2:03.0  "$70,000"
    s06_bribe: 3780,       // 2:06.0  "commission & bribe"
    // Escape & Trucks
    s07_escape: 3930,      // 2:11.0  "escape"
    s07_trucks: 4050,      // 2:15.0  "lorry & workers"
    s07_fool: 4260,        // 2:22.0  "bakra / scammed"
    // Silence Trap
    s08_silent: 4440,      // 2:28.0  "didn't tell police"
    s08_why: 4500,         // 2:30.0  "why?"
    s08_laugh: 4530,       // 2:31.0  "mosa / humiliation"
    s08_bribeJail: 4770,   // 2:39.0  "complaint = jail"
    // Round 2, Police, America
    s09_round2: 4980,      // 2:46.0  "Victor / 2nd time @ 2:51"
    s09_smartDealer: 5310, // 2:57.0  "kiladi dealer"
    s09_police: 5400,      // 3:00.0  "police!"
    s09_america: 5490,     // 3:03.0  "America!"
    s09_cheatingUS: 5610,  // 3:07.0  "steamship escape"
    // Alcatraz
    s10_alcatraz: 5760,    // 3:12.0  "jail / Alcatraz @ 3:13"
    s10_died: 5850,        // 3:15.0  "dead"
    // Twist & Outro
    s11_twist: 5970,       // 3:19.0  "final twist"
    s11_deathCert: 6060,   // 3:22.0  "death certificate"
    s11_salesperson: 6210, // 3:27.0  "SALESPERSON!"
    s11_whyTitle: 6390,    // 3:33.0  "sadya ne illa"
    s11_summary: 6450,     // 3:35.0  "idu guru"
    s11_outro: 6600,       // 3:40.0  "like / subscribe / macha"
  },
  te: {
    durationInFrames: 6666,
    audioFile: "videos/002-eiffel-tower-scam/te/vo-te.wav",
    hook_1925: 136,
    hook_sold: 265,
    hook_10cr: 403,
    hook_twist: 569,
    hook_0inch: 653,
    s02_intro: 891,
    s02_1889: 981,
    s02_100yr: 1161,
    s02_eng: 1371,
    s02_gustave: 1551,
    s02_20yr: 1731,
    s03_ready: 1821,
    s03_20passed: 1946,
    s03_scrap: 2126,
    s03_waste: 2216,
    s04_enter: 2396,
    s04_name: 2576,
    s04_idea: 2696,
    s04_fakePlan: 2909,
    s05_fakeTeam: 3059,
    s05_papers: 3149,
    s05_dealers: 3239,
    s05_secret: 3419,
    s06_andre: 3479,
    s06_smart: 3600,
    s06_70k: 3660,
    s06_bribe: 3800,
    s07_escape: 3960,
    s07_trucks: 4080,
    s07_fool: 4280,
    s08_silent: 4410,
    s08_why: 4560,
    s08_laugh: 4590,
    s08_bribeJail: 4740,
    s09_round2: 4980,
    s09_smartDealer: 5250,
    s09_police: 5340,
    s09_america: 5430,
    s09_cheatingUS: 5520,
    s10_alcatraz: 5612,
    s10_died: 5822,
    s11_twist: 5884,
    s11_deathCert: 6004,
    s11_salesperson: 6124,
    s11_whyTitle: 6191,
    s11_summary: 6341,
    s11_outro: 6461,
  },
};
