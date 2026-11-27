export interface WarkopRank {
  id: string;
  title: string;
  subtitle: string;
  minScore: number;
  badgeColor: string;
  icon: string;
}

export const WARKOP_RANKS: WarkopRank[] = [
  {
    id: 'jongkok_pemula',
    title: 'Jongkok Pemula',
    subtitle: 'Baru duduk 5 menit, kaki udah mulai kesemutan',
    minScore: -Infinity,
    badgeColor: 'bg-stone-700 text-amber-200',
    icon: '🩴',
  },
  {
    id: 'penunggu_dingklik',
    title: 'Penunggu Dingklik',
    subtitle: 'Hafal jadwal gorengan hangat & kopi tubruk pas',
    minScore: 1000,
    badgeColor: 'bg-cafe-cobalt text-cafe-ivory',
    icon: '☕',
  },
  {
    id: 'suhu_angkringan',
    title: 'Suhu Angkringan',
    subtitle: 'Dengkul baja — kuat jongkok 3 jam sambil nge-Pung!',
    minScore: 1300,
    badgeColor: 'bg-cafe-emerald text-cafe-ivory',
    icon: '🥟',
  },
  {
    id: 'juragan_warkop',
    title: 'Juragan Warkop',
    subtitle: 'Ditakuti satu RT, bot aja sampai keringat dingin',
    minScore: 1700,
    badgeColor: 'bg-cafe-crimson text-cafe-gold',
    icon: '🔥',
  },
  {
    id: 'dewa_mahjongkok',
    title: 'Dewa Mahjongkok',
    subtitle: 'Legenda abadi kursi plastik — Faan tumpah ruah!',
    minScore: 2200,
    badgeColor: 'bg-cafe-gold text-cafe-ink',
    icon: '👑',
  },
];

export function getWarkopRank(score: number): WarkopRank {
  let current = WARKOP_RANKS[0];
  for (const rank of WARKOP_RANKS) {
    if (score >= rank.minScore) {
      current = rank;
    }
  }
  return current;
}

const BEST_SCORE_STORAGE_KEY = 'mahjongkok_best_score_v1';

export function loadBestScore(): number {
  if (typeof window === 'undefined') return 1000;
  try {
    const raw = window.localStorage.getItem(BEST_SCORE_STORAGE_KEY);
    const parsed = raw ? Number(raw) : 1000;
    return Number.isFinite(parsed) ? Math.max(parsed, 1000) : 1000;
  } catch {
    return 1000;
  }
}

export function saveBestScoreIfHigher(score: number): number {
  const best = Math.max(loadBestScore(), score);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(best));
    } catch {
      // ignore storage errors
    }
  }
  return best;
}
