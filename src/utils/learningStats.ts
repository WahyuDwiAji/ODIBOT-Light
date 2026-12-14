import { getLevelsForStage } from '../data/curriculumCpAtp';
import { CommandType, LevelDefinition, UserProgress } from '../types/game';

export type ConceptCategoryId =
  | 'variables'
  | 'loop'
  | 'list'
  | 'functions';

export type ConceptIconName =
  | 'Cpu'
  | 'Repeat'
  | 'ListOrdered'
  | 'Boxes'
  | 'GitBranch'
  | 'Bug'
  | 'Sparkles'
  | 'Globe';

export interface ConceptMasteryStat {
  id: ConceptCategoryId;
  zoneId: string;
  label: string;
  shortLabel: string;
  sectorLabel: string;
  description: string;
  icon: ConceptIconName;
  colorHex: string;
  barClass: string;
  textClass: string;
  badgeClass: string;
  completedCount: number;
  totalCount: number;
  masteryPercent: number;
  shareOfCompletedPercent: number;
  starsEarned: number;
  maxStars: number;
  starPercent: number;
  perfectCount: number;
  exposureCompletedCount: number;
  exposureTotalCount: number;
  exposurePercent: number;
  exposureSharePercent: number;
}

export interface LoopVsBranchingComparison {
  loop: ConceptMasteryStat;
  branching: ConceptMasteryStat;
  leader: 'LOOP' | 'BRANCHING' | 'TIE' | 'NONE';
  summaryText: string;
}

export interface LearningStatsSummary {
  totalCompleted: number;
  totalLevels: number;
  overallPercent: number;
  totalStars: number;
  maxStars: number;
  perfectCount: number;
  totalExposureCompleted: number;
  concepts: ConceptMasteryStat[];
  rankedConcepts: ConceptMasteryStat[];
  topConcept: ConceptMasteryStat | null;
  recommendedConcept: ConceptMasteryStat | null;
  loopVsBranching: LoopVsBranchingComparison;
}

interface ConceptDefinition {
  id: ConceptCategoryId;
  zoneId: string;
  label: string;
  shortLabel: string;
  sectorLabel: string;
  description: string;
  icon: ConceptIconName;
  colorHex: string;
  barClass: string;
  textClass: string;
  badgeClass: string;
  matchesExposure: (level: LevelDefinition) => boolean;
}

const hasAnyCommand = (level: LevelDefinition, commands: CommandType[]): boolean =>
  commands.some((cmd) => level.allowedCommands.includes(cmd));

const CONCEPT_DEFINITIONS: ConceptDefinition[] = [
  {
    id: 'loop',
    zoneId: 'zone-2',
    label: 'Konsep Dasar: Pengenalan Pola',
    shortLabel: 'Pengenalan Pola',
    sectorLabel: 'Konsep Dasar',
    description: 'Menemukan kesamaan langkah berulang & meringkas instruksi dengan blok Ulangi / Selama.',
    icon: 'Repeat',
    colorHex: '#a855f7',
    barClass: 'bg-purple-500',
    textClass: 'text-purple-300',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
    matchesExposure: (lvl) =>
      lvl.zoneId === 'zone-2' || hasAnyCommand(lvl, ['REPEAT', 'WHILE_VAR']),
  },
  {
    id: 'list',
    zoneId: 'zone-3',
    label: 'Konsep Dasar: Abstraksi',
    shortLabel: 'Abstraksi',
    sectorLabel: 'Konsep Dasar',
    description: 'Menyaring informasi inti rute dan menjalankan antrean daftar langkah terurut.',
    icon: 'ListOrdered',
    colorHex: '#3b82f6',
    barClass: 'bg-blue-500',
    textClass: 'text-blue-300',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/40',
    matchesExposure: (lvl) =>
      lvl.zoneId === 'zone-3' ||
      hasAnyCommand(lvl, ['READ_LIST']) ||
      Boolean(lvl.initialLists && Object.keys(lvl.initialLists).length > 0),
  },
  {
    id: 'functions',
    zoneId: 'zone-4',
    label: 'Konsep Dasar: Dekomposisi',
    shortLabel: 'Dekomposisi',
    sectorLabel: 'Konsep Dasar',
    description: 'Memecah masalah besar menjadi sub-tugas kecil (Fungsi F1 & F2) yang terstruktur.',
    icon: 'Boxes',
    colorHex: '#10b981',
    barClass: 'bg-emerald-500',
    textClass: 'text-emerald-300',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    matchesExposure: (lvl) =>
      lvl.zoneId === 'zone-4' ||
      Boolean(lvl.allowF1 || lvl.allowF2) ||
      hasAnyCommand(lvl, ['CALL_F1', 'CALL_F2']),
  },
  {
    id: 'variables',
    zoneId: 'zone-1',
    label: 'Algoritma & Flowchart',
    shortLabel: 'Algoritma & Flowchart',
    sectorLabel: 'Algoritma & Flowchart',
    description: 'Menyusun urutan instruksi jelas & berurutan serta membacanya melalui diagram alir.',
    icon: 'Cpu',
    colorHex: '#06b6d4',
    barClass: 'bg-cyan-500',
    textClass: 'text-cyan-300',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
    matchesExposure: (lvl) => lvl.zoneId === 'zone-1',
  },
];

export function computeLearningStats(progress: UserProgress): LearningStatsSummary {
  const completedMap = progress.completedLevels || {};
  const tp1Levels = getLevelsForStage('SD');

  let totalCompleted = 0;
  let totalStars = 0;
  let perfectCount = 0;

  for (const level of tp1Levels) {
    const record = completedMap[level.id];
    if (record) {
      totalCompleted += 1;
      const stars = Math.min(3, Math.max(0, record.stars || 0));
      totalStars += stars;
      if (stars >= 3) perfectCount += 1;
    }
  }

  const rawExposureCompletedSum = CONCEPT_DEFINITIONS.reduce((acc, def) => {
    const count = tp1Levels.filter(
      (lvl) => def.matchesExposure(lvl) && Boolean(completedMap[lvl.id])
    ).length;
    return acc + count;
  }, 0);

  const concepts: ConceptMasteryStat[] = CONCEPT_DEFINITIONS.map((def) => {
    const sectorLevels = tp1Levels.filter((lvl) => lvl.zoneId === def.zoneId);
    const totalCount = sectorLevels.length;
    let completedCount = 0;
    let starsEarned = 0;
    let sectorPerfectCount = 0;

    for (const lvl of sectorLevels) {
      const record = completedMap[lvl.id];
      if (record) {
        completedCount += 1;
        const stars = Math.min(3, Math.max(0, record.stars || 0));
        starsEarned += stars;
        if (stars >= 3) sectorPerfectCount += 1;
      }
    }

    const exposureLevels = tp1Levels.filter((lvl) => def.matchesExposure(lvl));
    const exposureTotalCount = exposureLevels.length;
    const exposureCompletedCount = exposureLevels.filter((lvl) =>
      Boolean(completedMap[lvl.id])
    ).length;

    const maxStars = totalCount * 3;
    const masteryPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    const shareOfCompletedPercent =
      totalCompleted > 0 ? Math.round((completedCount / totalCompleted) * 100) : 0;
    const starPercent = maxStars > 0 ? Math.round((starsEarned / maxStars) * 100) : 0;
    const exposurePercent =
      exposureTotalCount > 0
        ? Math.round((exposureCompletedCount / exposureTotalCount) * 100)
        : 0;
    const exposureSharePercent =
      rawExposureCompletedSum > 0
        ? Math.round((exposureCompletedCount / rawExposureCompletedSum) * 100)
        : 0;

    return {
      id: def.id,
      zoneId: def.zoneId,
      label: def.label,
      shortLabel: def.shortLabel,
      sectorLabel: def.sectorLabel,
      description: def.description,
      icon: def.icon,
      colorHex: def.colorHex,
      barClass: def.barClass,
      textClass: def.textClass,
      badgeClass: def.badgeClass,
      completedCount,
      totalCount,
      masteryPercent,
      shareOfCompletedPercent,
      starsEarned,
      maxStars,
      starPercent,
      perfectCount: sectorPerfectCount,
      exposureCompletedCount,
      exposureTotalCount,
      exposurePercent,
      exposureSharePercent,
    };
  });

  const rankedConcepts = [...concepts].sort((a, b) => {
    if (b.masteryPercent !== a.masteryPercent) return b.masteryPercent - a.masteryPercent;
    if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
    return b.starsEarned - a.starsEarned;
  });

  const topConcept =
    totalCompleted > 0 && rankedConcepts[0] && rankedConcepts[0].completedCount > 0
      ? rankedConcepts[0]
      : null;

  const unfinishedConcepts = concepts.filter((c) => c.completedCount < c.totalCount);
  const recommendedConcept =
    unfinishedConcepts.length > 0
      ? [...unfinishedConcepts].sort((a, b) => {
          if (a.masteryPercent !== b.masteryPercent) return a.masteryPercent - b.masteryPercent;
          return a.completedCount - b.completedCount;
        })[0]
      : null;

  const algoStat = concepts.find((c) => c.id === 'variables')!;
  const polaStat = concepts.find((c) => c.id === 'loop')!;
  const abstraksiStat = concepts.find((c) => c.id === 'list')!;
  const dekomposisiStat = concepts.find((c) => c.id === 'functions')!;

  const konsepDasarCompleted =
    polaStat.completedCount + abstraksiStat.completedCount + dekomposisiStat.completedCount;
  const konsepDasarTotal =
    polaStat.totalCount + abstraksiStat.totalCount + dekomposisiStat.totalCount;
  const konsepDasarStars =
    polaStat.starsEarned + abstraksiStat.starsEarned + dekomposisiStat.starsEarned;
  const konsepDasarMaxStars = konsepDasarTotal * 3;
  const konsepDasarPercent =
    konsepDasarTotal > 0 ? Math.round((konsepDasarCompleted / konsepDasarTotal) * 100) : 0;

  const konsepDasarAggregate: ConceptMasteryStat = {
    id: 'loop',
    zoneId: 'zone-2',
    label: 'Konsep Dasar (Dekomposisi, Pola & Abstraksi)',
    shortLabel: 'Konsep Dasar',
    sectorLabel: 'TP 1 · Sub-Materi 1',
    description: 'Dekomposisi, pengenalan pola, dan abstraksi masalah sehari-hari.',
    icon: 'Boxes',
    colorHex: '#10b981',
    barClass: 'bg-emerald-500',
    textClass: 'text-emerald-300',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    completedCount: konsepDasarCompleted,
    totalCount: konsepDasarTotal,
    masteryPercent: konsepDasarPercent,
    shareOfCompletedPercent:
      totalCompleted > 0 ? Math.round((konsepDasarCompleted / totalCompleted) * 100) : 0,
    starsEarned: konsepDasarStars,
    maxStars: konsepDasarMaxStars,
    starPercent:
      konsepDasarMaxStars > 0 ? Math.round((konsepDasarStars / konsepDasarMaxStars) * 100) : 0,
    perfectCount:
      polaStat.perfectCount + abstraksiStat.perfectCount + dekomposisiStat.perfectCount,
    exposureCompletedCount: konsepDasarCompleted,
    exposureTotalCount: konsepDasarTotal,
    exposurePercent: konsepDasarPercent,
    exposureSharePercent: 50,
  };

  let leader: LoopVsBranchingComparison['leader'] = 'NONE';
  let summaryText =
    'Selesaikan misi Konsep Dasar (Dekomposisi, Pola, Abstraksi) dan Algoritma & Flowchart untuk membandingkan penguasaan TP 1.';

  if (konsepDasarAggregate.completedCount > 0 || algoStat.completedCount > 0) {
    if (konsepDasarAggregate.masteryPercent > algoStat.masteryPercent) {
      leader = 'LOOP';
      summaryText = `Penguasaan Konsep Dasar (${konsepDasarAggregate.masteryPercent}% · ${konsepDasarAggregate.completedCount}/${konsepDasarAggregate.totalCount} misi) lebih tinggi dibanding Algoritma & Flowchart (${algoStat.masteryPercent}% · ${algoStat.completedCount}/${algoStat.totalCount} misi).`;
    } else if (algoStat.masteryPercent > konsepDasarAggregate.masteryPercent) {
      leader = 'BRANCHING';
      summaryText = `Penguasaan Algoritma & Flowchart (${algoStat.masteryPercent}% · ${algoStat.completedCount}/${algoStat.totalCount} misi) lebih tinggi dibanding Konsep Dasar (${konsepDasarAggregate.masteryPercent}% · ${konsepDasarAggregate.completedCount}/${konsepDasarAggregate.totalCount} misi).`;
    } else if (konsepDasarAggregate.completedCount === algoStat.completedCount) {
      leader = 'TIE';
      summaryText = `Penguasaan Konsep Dasar dan Algoritma & Flowchart seimbang (${konsepDasarAggregate.masteryPercent}%). Teruskan untuk menuntaskan seluruh TP 1!`;
    } else if (konsepDasarAggregate.starsEarned >= algoStat.starsEarned) {
      leader = 'LOOP';
      summaryText = `Penguasaan seimbang (${konsepDasarAggregate.masteryPercent}%), dengan Konsep Dasar unggul di perolehan bintang (${konsepDasarAggregate.starsEarned}★ vs ${algoStat.starsEarned}★).`;
    } else {
      leader = 'BRANCHING';
      summaryText = `Penguasaan seimbang (${algoStat.masteryPercent}%), dengan Algoritma & Flowchart unggul di perolehan bintang (${algoStat.starsEarned}★ vs ${konsepDasarAggregate.starsEarned}★).`;
    }
  }

  const totalLevels = tp1Levels.length;
  return {
    totalCompleted,
    totalLevels,
    overallPercent: totalLevels > 0 ? Math.round((totalCompleted / totalLevels) * 100) : 0,
    totalStars,
    maxStars: totalLevels * 3,
    perfectCount,
    totalExposureCompleted: rawExposureCompletedSum,
    concepts,
    rankedConcepts,
    topConcept,
    recommendedConcept,
    loopVsBranching: {
      loop: konsepDasarAggregate,
      branching: algoStat,
      leader,
      summaryText,
    },
  };
}
