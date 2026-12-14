import { EducationStage, UserProgress } from '../types/game';
import { CP_ATP_ITEMS } from './curriculumCpAtp';

export type BadgeColorTheme =
  | 'cyan'
  | 'purple'
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'gold'
  | 'indigo';

export type BadgeIconName =
  | 'Rocket'
  | 'Cpu'
  | 'Repeat'
  | 'ListOrdered'
  | 'Boxes'
  | 'GitBranch'
  | 'Zap'
  | 'Bug'
  | 'Globe'
  | 'Star'
  | 'Crown'
  | 'Flame'
  | 'Target'
  | 'Shield'
  | 'GraduationCap';

export interface AchievementBadgeDefinition {
  id: string;
  title: string;
  description: string;
  category: 'MISI' | 'KONSEP' | 'DEBUG' | 'BINTANG';
  icon: BadgeIconName;
  theme: BadgeColorTheme;
  target: number;
  evaluateProgress: (progress: UserProgress) => number;
}

export interface AchievementBadgeStatus extends AchievementBadgeDefinition {
  unlocked: boolean;
  unlockedAt?: string;
  current: number;
  percent: number;
}

const getStageIds = (stage: EducationStage): string[] => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of CP_ATP_ITEMS) {
    if (item.stage !== stage) continue;
    for (const id of item.mappedLevelIds) {
      if (!seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
  }
  return out;
};

const ALGORITMA_FLOWCHART_IDS = [
  'lvl-1-1', 'lvl-1-2', 'lvl-1-3', 'lvl-1-4', 'lvl-1-5',
  'lvl-1-6', 'lvl-1-7', 'lvl-1-8', 'lvl-1-9', 'lvl-1-10',
  'lvl-1-11', 'lvl-1-12', 'lvl-1-13', 'lvl-1-14', 'lvl-1-17',
];
const POLA_IDS = [
  'lvl-2-1', 'lvl-2-2', 'lvl-2-3', 'lvl-2-4', 'lvl-2-5', 'lvl-2-11', 'lvl-2-12',
];
const ABSTRAKSI_IDS = ['lvl-3-1', 'lvl-3-2', 'lvl-3-3'];
const DEKOMPOSISI_IDS = ['lvl-4-1', 'lvl-4-2', 'lvl-4-3', 'lvl-4-11', 'lvl-4-12'];

const SD_STAGE_IDS = getStageIds('SD');

const countCompletedIn = (progress: UserProgress, ids: string[]): number =>
  ids.reduce((acc, id) => acc + (progress.completedLevels[id] ? 1 : 0), 0);

const getTp1TotalStars = (progress: UserProgress): number =>
  SD_STAGE_IDS.reduce((acc, id) => acc + (progress.completedLevels[id]?.stars || 0), 0);

const getTp1ThreeStarCount = (progress: UserProgress): number =>
  SD_STAGE_IDS.filter((id) => (progress.completedLevels[id]?.stars || 0) >= 3).length;

const getBonusClearedCount = (progress: UserProgress): number => {
  const mapCount = Object.values(progress.completedBonusLevels || {}).filter(Boolean).length;
  return Math.max(mapCount, progress.stats?.bonusObjectivesCleared || 0);
};

const getPassedTp1QuizzesCount = (progress: UserProgress): number =>
  ['quiz-zone-2', 'quiz-zone-1'].filter(
    (id) => (progress.quizScores?.[id]?.bestPercent || 0) >= 80
  ).length;

export const ACHIEVEMENT_BADGES: AchievementBadgeDefinition[] = [
  {
    id: 'first-mission',
    title: 'Langkah Pertama',
    description: 'Selesaikan misi TP 1 Odibot pertama kamu.',
    category: 'MISI',
    icon: 'Rocket',
    theme: 'cyan',
    target: 1,
    evaluateProgress: (p) => Math.min(1, countCompletedIn(p, SD_STAGE_IDS)),
  },
  {
    id: 'streak-3',
    title: 'Kombo Beruntun 3×',
    description: 'Raih kemenangan 3 misi berturut-turut tanpa gagal.',
    category: 'MISI',
    icon: 'Flame',
    theme: 'amber',
    target: 3,
    evaluateProgress: (p) => Math.max(p.stats?.bestWinStreak || 0, p.stats?.winStreak || 0),
  },
  {
    id: 'memory-architect',
    title: 'Master Algoritma & Flowchart',
    description: `Tuntaskan seluruh ${ALGORITMA_FLOWCHART_IDS.length} misi Algoritma & Diagram Alir (Flowchart).`,
    category: 'KONSEP',
    icon: 'Cpu',
    theme: 'cyan',
    target: ALGORITMA_FLOWCHART_IDS.length,
    evaluateProgress: (p) => countCompletedIn(p, ALGORITMA_FLOWCHART_IDS),
  },
  {
    id: 'loop-master',
    title: 'Ahli Pengenalan Pola',
    description: `Tuntaskan seluruh ${POLA_IDS.length} misi Konsep Dasar: Pengenalan Pola.`,
    category: 'KONSEP',
    icon: 'Repeat',
    theme: 'purple',
    target: POLA_IDS.length,
    evaluateProgress: (p) => countCompletedIn(p, POLA_IDS),
  },
  {
    id: 'list-navigator',
    title: 'Arsitek Abstraksi',
    description: `Tuntaskan seluruh ${ABSTRAKSI_IDS.length} misi Konsep Dasar: Abstraksi Daftar Langkah.`,
    category: 'KONSEP',
    icon: 'ListOrdered',
    theme: 'blue',
    target: ABSTRAKSI_IDS.length,
    evaluateProgress: (p) => countCompletedIn(p, ABSTRAKSI_IDS),
  },
  {
    id: 'function-engineer',
    title: 'Master Dekomposisi',
    description: `Tuntaskan seluruh ${DEKOMPOSISI_IDS.length} misi Konsep Dasar: Dekomposisi Sub-Tugas F1/F2.`,
    category: 'KONSEP',
    icon: 'Boxes',
    theme: 'emerald',
    target: DEKOMPOSISI_IDS.length,
    evaluateProgress: (p) => countCompletedIn(p, DEKOMPOSISI_IDS),
  },
  {
    id: 'quiz-scholar',
    title: 'Cendekia TP 1',
    description: 'Lulus kedua Kuis TP 1 (Konsep Dasar & Algoritma/Flowchart) dengan skor ≥ 80%.',
    category: 'KONSEP',
    icon: 'GraduationCap',
    theme: 'blue',
    target: 2,
    evaluateProgress: (p) => getPassedTp1QuizzesCount(p),
  },
  {
    id: 'bonus-hunter',
    title: 'Pemburu Target Bonus',
    description: 'Penuhi 5 Target Bonus efisiensi energi atau langkah pada misi.',
    category: 'MISI',
    icon: 'Target',
    theme: 'emerald',
    target: 5,
    evaluateProgress: (p) => getBonusClearedCount(p),
  },
  {
    id: 'perfectionist-15',
    title: 'Perfeksionis 3 Bintang',
    description: 'Selesaikan 15 misi TP 1 dengan efisiensi maksimal 3★.',
    category: 'BINTANG',
    icon: 'Star',
    theme: 'amber',
    target: 15,
    evaluateProgress: (p) => getTp1ThreeStarCount(p),
  },
  {
    id: 'star-collector-30',
    title: 'Kolektor Bintang I',
    description: 'Kumpulkan minimal 30 bintang efisiensi pada misi TP 1.',
    category: 'BINTANG',
    icon: 'Star',
    theme: 'gold',
    target: 30,
    evaluateProgress: (p) => Math.min(30, getTp1TotalStars(p)),
  },
  {
    id: 'star-collector-60',
    title: 'Kolektor Bintang II',
    description: 'Kumpulkan minimal 60 bintang efisiensi pada misi TP 1.',
    category: 'BINTANG',
    icon: 'Crown',
    theme: 'gold',
    target: 60,
    evaluateProgress: (p) => Math.min(60, getTp1TotalStars(p)),
  },
  {
    id: 'sd-fase-c-graduate',
    title: `Lulusan TP 1 (${SD_STAGE_IDS.length} Misi)`,
    description: `Tuntaskan seluruh ${SD_STAGE_IDS.length} misi Berpikir Komputasional & Algoritma.`,
    category: 'MISI',
    icon: 'Crown',
    theme: 'emerald',
    target: SD_STAGE_IDS.length,
    evaluateProgress: (p) => countCompletedIn(p, SD_STAGE_IDS),
  },
];

/**
 * Evaluates full badge list with unlock status & numeric progress.
 */
export function getBadgeStatuses(progress: UserProgress): AchievementBadgeStatus[] {
  const savedMap = progress.unlockedBadges || {};
  return ACHIEVEMENT_BADGES.map((badge) => {
    const rawCurrent = badge.evaluateProgress(progress);
    const current = Math.min(badge.target, Math.max(0, rawCurrent));
    const unlockedByProgress = current >= badge.target;
    const unlockedAt = savedMap[badge.id];
    const unlocked = unlockedByProgress || Boolean(unlockedAt);
    const percent = Math.round(((unlocked ? badge.target : current) / badge.target) * 100);

    return {
      ...badge,
      unlocked,
      unlockedAt,
      current: unlocked ? badge.target : current,
      percent,
    };
  });
}

/**
 * Computes updated `unlockedBadges` map and returns any newly unlocked badges in this update.
 */
export function syncUnlockedBadges(progress: UserProgress): {
  unlockedBadges: Record<string, string>;
  newlyUnlocked: AchievementBadgeStatus[];
} {
  const prevSaved = progress.unlockedBadges || {};
  const nextSaved: Record<string, string> = { ...prevSaved };
  const nowIso = new Date().toISOString();
  const newlyUnlocked: AchievementBadgeStatus[] = [];

  const statuses = getBadgeStatuses(progress);
  for (const status of statuses) {
    if (status.unlocked && !prevSaved[status.id]) {
      nextSaved[status.id] = nowIso;
      newlyUnlocked.push({ ...status, unlockedAt: nowIso });
    }
  }

  return { unlockedBadges: nextSaved, newlyUnlocked };
}
