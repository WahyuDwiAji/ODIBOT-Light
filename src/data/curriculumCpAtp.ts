import { ALL_LEVELS } from './levels';
import { EducationStage, LevelDefinition, UserProgress } from '../types/game';

/**
 * Kurikulum Merdeka — FOKUS TUNGGAL TP 1:
 * 1. Berpikir Komputasional & Algoritma
 *   • Konsep Dasar: Memahami cara memecahkan masalah sehari-hari secara sistematis melalui dekomposisi, pengenalan pola, dan abstraksi.
 *   • Algoritma & Flowchart: Menyusun urutan langkah-langkah instruksi yang jelas dan berurutan agar komputer dapat menjalankan tugas sesuai harapan, yang sering digambarkan menggunakan diagram alir (flowchart).
 */
export type CurriculumFase = 'FASE_C' | 'FASE_D' | 'FASE_E' | 'FASE_F';

export const ALL_CURRICULUM_FASES: CurriculumFase[] = ['FASE_C'];

export const EDUCATION_STAGES: EducationStage[] = ['SD'];

export interface EducationStageMeta {
  id: EducationStage;
  label: string;
  shortLabel: string;
  gradeRange: string;
  faseLabel: string;
  phases: CurriculumFase[];
  accentHex: string;
  tagline: string;
  description: string;
  defaultLevelId: string;
}

const TP1_DESCRIPTION =
  'Berfokus penuh pada TP 1: Berpikir Komputasional & Algoritma melalui dua pilar utama: Konsep Dasar (dekomposisi, pengenalan pola, dan abstraksi masalah sehari-hari) serta Algoritma & Flowchart (urutan instruksi jelas dan berurutan dengan diagram alir) dalam 30 misi Odibot.';

export const EDUCATION_STAGE_META: Record<EducationStage, EducationStageMeta> = {
  SD: {
    id: 'SD',
    label: 'TP 1 · Berpikir Komputasional & Algoritma (30 Misi)',
    shortLabel: 'TP 1 Fokus',
    gradeRange: 'Kelas 6 SD · TP 1',
    faseLabel: 'TP 1: Berpikir Komputasional & Algoritma',
    phases: ['FASE_C'],
    accentHex: '#10B981',
    tagline: 'Konsep Dasar (Dekomposisi, Pengenalan Pola, Abstraksi) & Algoritma/Flowchart',
    description: TP1_DESCRIPTION,
    defaultLevelId: 'lvl-1-1',
  },
  SMP: {
    id: 'SD',
    label: 'TP 1 · Berpikir Komputasional & Algoritma (30 Misi)',
    shortLabel: 'TP 1 Fokus',
    gradeRange: 'Kelas 6 SD · TP 1',
    faseLabel: 'TP 1: Berpikir Komputasional & Algoritma',
    phases: ['FASE_C'],
    accentHex: '#10B981',
    tagline: 'Konsep Dasar & Algoritma/Flowchart',
    description: TP1_DESCRIPTION,
    defaultLevelId: 'lvl-1-1',
  },
  SMA: {
    id: 'SD',
    label: 'TP 1 · Berpikir Komputasional & Algoritma (30 Misi)',
    shortLabel: 'TP 1 Fokus',
    gradeRange: 'Kelas 6 SD · TP 1',
    faseLabel: 'TP 1: Berpikir Komputasional & Algoritma',
    phases: ['FASE_C'],
    accentHex: '#10B981',
    tagline: 'Konsep Dasar & Algoritma/Flowchart',
    description: TP1_DESCRIPTION,
    defaultLevelId: 'lvl-1-1',
  },
};

export interface CurriculumFaseMeta {
  fase: CurriculumFase;
  stage: EducationStage;
  label: string;
  shortLabel: string;
  jenjang: string;
  fokus: string;
  cpUmum: string;
  elemenUtama: {
    nama: string;
    ringkasan: string;
  }[];
}

const FASE_C_META_CONTENT: CurriculumFaseMeta = {
  fase: 'FASE_C',
  stage: 'SD',
  label: '1. Berpikir Komputasional & Algoritma',
  shortLabel: 'TP 1 · Berpikir Komputasional & Algoritma',
  jenjang: 'Fokus Tunggal TP 1 (Kelas 6 SD · Fase C)',
  fokus: '30 Misi Terarah · Konsep Dasar (Dekomposisi, Pola, Abstraksi) & Algoritma/Flowchart',
  cpUmum:
    'Tujuan Pembelajaran 1 (Berpikir Komputasional & Algoritma): Peserta didik memahami cara memecahkan masalah sehari-hari secara sistematis melalui dekomposisi, pengenalan pola, dan abstraksi (Konsep Dasar), serta mampu menyusun urutan langkah-langkah instruksi yang jelas dan berurutan agar komputer dapat menjalankan tugas sesuai harapan menggunakan diagram alir (Algoritma & Flowchart).',
  elemenUtama: [
    {
      nama: 'Konsep Dasar (Dekomposisi, Pengenalan Pola & Abstraksi)',
      ringkasan:
        'Memahami cara memecahkan masalah sehari-hari secara sistematis melalui dekomposisi (memecah tugas besar menjadi sub-tugas kecil), pengenalan pola (menemukan langkah berulang), dan abstraksi (menyaring informasi inti rute).',
    },
    {
      nama: 'Algoritma & Flowchart (Diagram Alir)',
      ringkasan:
        'Menyusun urutan langkah-langkah instruksi yang jelas dan berurutan agar komputer dapat menjalankan tugas sesuai harapan, yang digambarkan menggunakan simbol diagram alir (Oval, Persegi Panjang, Belah Ketupat, dan Panah Alir).',
    },
  ],
};

export const CURRICULUM_FASE_META: Record<CurriculumFase, CurriculumFaseMeta> = {
  FASE_C: FASE_C_META_CONTENT,
  FASE_D: FASE_C_META_CONTENT,
  FASE_E: FASE_C_META_CONTENT,
  FASE_F: FASE_C_META_CONTENT,
};

export interface ClassroomImplementationPlan {
  alokasiWaktu: string;
  modelPembelajaran: string;
  pertanyaanPemantik: string;
  kegiatanPendahuluan: string;
  aktivitasUnplugged: string;
  aktivitasPlugged: string;
  refleksiAsesmen: string;
}

export interface MateriPembelajaranDetail {
  ringkasanMateri: string;
  contohSehariHari: string;
  poinInti: string[];
}

export interface CpAtpItem {
  code: string;
  stage: EducationStage;
  fase: CurriculumFase;
  jenjang: string;
  tema: string;
  elemen: string;
  cpSummary: string;
  tujuanPembelajaran: string;
  indikatorKetercapaian: string[];
  materiPembelajaran: MateriPembelajaranDetail;
  implementasiKelas: ClassroomImplementationPlan;
  recommendedSectorId: string;
  mappedLevelIds: string[];
  konsepKunci: string[];
  quizId?: string;
}

export const CP_ATP_ITEMS: CpAtpItem[] = [
  {
    code: 'ATP-C.1',
    stage: 'SD',
    fase: 'FASE_C',
    jenjang: 'TP 1 · Sub-Materi 1',
    tema: '1A. Konsep Dasar (Dekomposisi, Pengenalan Pola & Abstraksi)',
    elemen: 'Dekomposisi · Pengenalan Pola · Abstraksi',
    cpSummary:
      'Memahami cara memecahkan masalah sehari-hari secara sistematis melalui dekomposisi, pengenalan pola, dan abstraksi.',
    tujuanPembelajaran:
      'Memahami cara memecahkan masalah sehari-hari secara sistematis melalui dekomposisi (memecah masalah besar ke sub-tugas F1/F2), pengenalan pola (merangkum langkah berulang dengan blok Ulangi), dan abstraksi (menyaring inti rute menjadi daftar langkah penting).',
    indikatorKetercapaian: [
      'Dekomposisi: Memecah masalah besar atau lintasan kompleks menjadi sub-tugas kecil (Fungsi F1 & F2) yang mudah diselesaikan.',
      'Pengenalan Pola: Mengenali kesamaan urutan langkah yang berulang dan meringkasnya menggunakan blok Ulangi / Selama.',
      'Abstraksi: Menyaring informasi penting dari masalah sehari-hari dan menyusunnya menjadi daftar langkah inti (List Rute).',
    ],
    materiPembelajaran: {
      ringkasanMateri:
        'Konsep Dasar Berpikir Komputasional membantu kita memecahkan masalah sehari-hari secara sistematis lewat 3 pilar: (1) Dekomposisi: memecah tugas besar menjadi bagian-bagian kecil agar mudah ditangani; (2) Pengenalan Pola: menemukan langkah yang mirip atau berulang; dan (3) Abstraksi: berfokus pada inti masalah dan mengabaikan detail yang tidak perlu.',
      contohSehariHari:
        'Menyiapkan acara piknik kelas: pecah menjadi sub-tugas konsumsi, transportasi, dan perlengkapan (Dekomposisi); gunakan jadwal berangkat yang sama untuk tiap kelompok (Pengenalan Pola); dan catat barang wajib saja di daftar cek (Abstraksi).',
      poinInti: [
        'Dekomposisi: Memecah tantangan besar menjadi sub-bagian kecil F1() dan F2() yang rapi dan terkelola.',
        'Pengenalan Pola: Menemukan pola gerakan berulang (tangga, sudut taman, zig-zag) lalu meringkasnya.',
        'Abstraksi: Memilih inti instruksi yang paling dibutuhkan dari persoalan nyata ke dalam daftar rute.',
        'Pemecahan Sistematis: Menggabungkan ketiga teknik untuk menyelesaikan misi dengan jumlah balok minimal.',
      ],
    },
    implementasiKelas: {
      alokasiWaktu: '2 × 35 Menit (Pertemuan 1)',
      modelPembelajaran: 'Unplugged-to-Plugged Problem Solving',
      pertanyaanPemantik:
        'Jika kamu diminta membereskan seluruh ruang kelas yang berantakan sebelum bel masuk, bagaimana cara memecah tugasnya agar cepat selesai bersama teman?',
      kegiatanPendahuluan:
        'Guru memperkenalkan tiga jurus Konsep Dasar Berpikir Komputasional (Dekomposisi, Pengenalan Pola, dan Abstraksi) melalui masalah sehari-hari siswa.',
      aktivitasUnplugged:
        'Permainan "Kartu Masalah Harian": siswa berkelompok memecah kegiatan "Menyiapkan Sarapan & Berangkat Sekolah" menjadi sub-tugas kecil, menandai pola berulang, lalu menyaring langkah paling inti.',
      aktivitasPlugged:
        'Siswa mempraktikkan 15 misi Konsep Dasar Odibot: menyederhanakan rute berpola (Ulangi), menyaring inti langkah (Daftar Rute), dan memecah lintasan menjadi sub-tugas F1/F2.',
      refleksiAsesmen:
        'Siswa menjelaskan penerapan dekomposisi, pola, dan abstraksi pada satu misi, lalu mengerjakan Kuis Sub-Materi Konsep Dasar.',
    },
    recommendedSectorId: 'zone-2',
    mappedLevelIds: [
      'lvl-2-1',
      'lvl-2-2',
      'lvl-2-3',
      'lvl-2-4',
      'lvl-2-5',
      'lvl-2-11',
      'lvl-2-12',
      'lvl-3-1',
      'lvl-3-2',
      'lvl-3-3',
      'lvl-4-1',
      'lvl-4-2',
      'lvl-4-3',
      'lvl-4-11',
      'lvl-4-12',
    ],
    konsepKunci: ['Dekomposisi', 'Pengenalan Pola', 'Abstraksi'],
    quizId: 'quiz-zone-2',
  },
  {
    code: 'ATP-C.2',
    stage: 'SD',
    fase: 'FASE_C',
    jenjang: 'TP 1 · Sub-Materi 2',
    tema: '1B. Algoritma & Flowchart (Diagram Alir)',
    elemen: 'Algoritma Berurutan · Diagram Alir (Flowchart)',
    cpSummary:
      'Menyusun urutan langkah-langkah instruksi yang jelas dan berurutan agar komputer dapat menjalankan tugas sesuai harapan, yang sering digambarkan menggunakan diagram alir (flowchart).',
    tujuanPembelajaran:
      'Menyusun urutan langkah-langkah instruksi yang jelas, logis, dan berurutan agar komputer (Odibot) dapat menjalankan tugas sesuai harapan, serta membaca dan menggambarkannya menggunakan diagram alir (flowchart).',
    indikatorKetercapaian: [
      'Menyusun urutan instruksi yang jelas dan tidak tertukar agar komputer menjalankan tugas sesuai harapan.',
      'Mengenal dan membaca 4 simbol dasar diagram alir (Oval Mulai/Selesai, Persegi Panjang Proses, Belah Ketupat Keputusan, dan Panah Alir).',
      'Menelusuri jalannya instruksi langkah demi langkah pada diagram alir dan lintasan 15 misi Algoritma & Flowchart.',
    ],
    materiPembelajaran: {
      ringkasanMateri:
        'Algoritma adalah urutan langkah-langkah instruksi yang jelas, logis, dan berurutan agar komputer dapat menjalankan tugas tepat sesuai harapan. Agar alur berpikir mudah dipahami sebelum atau saat dijalankan, algoritma digambarkan dengan Diagram Alir (Flowchart) memakai simbol Oval (Mulai/Selesai), Persegi Panjang (Proses), Belah Ketupat (Keputusan Ya/Tidak), dan Panah Alir.',
      contohSehariHari:
        'Membuat teh hangat atau menyeberang di zebra cross: Mulai (Oval) -> Tengok kiri & kanan (Proses) -> Apakah jalan aman? (Belah Ketupat: Ya = Seberangi / Tidak = Tunggu) -> Selesai (Oval).',
      poinInti: [
        'Urutan Jelas & Berurutan: Komputer mengeksekusi perintah satu per satu persis sesuai urutannya.',
        'Oval (Terminator): Menandai awal mulai (Start) dan akhir selesai (End) pada flowchart.',
        'Persegi Panjang (Proses): Menyatakan satu instruksi aksi nyata (misal: Maju, Lompat, Ambil Kristal, Tekan Saklar).',
        'Belah Ketupat (Keputusan) & Panah Alir: Menunjukkan arah alur langkah dan percabangan Ya/Tidak.',
      ],
    },
    implementasiKelas: {
      alokasiWaktu: '2 × 35 Menit (Pertemuan 2)',
      modelPembelajaran: 'Flowchart-Guided Discovery Learning',
      pertanyaanPemantik:
        'Mengapa komputer tidak bisa menebak maksud kita jika urutan langkahnya tertukar? Bagaimana diagram alir membantu memeriksa urutan langkah?',
      kegiatanPendahuluan:
        'Guru mendemonstrasikan perintah lisan yang urutannya tertukar (misalnya memakai sepatu sebelum kaus kaki) lalu memperkenalkan simbol diagram alir.',
      aktivitasUnplugged:
        'Siswa menyusun diagram alir masalah sehari-hari ("Menyeberang Jalan" dan "Menggosok Gigi") menggunakan kartu Oval, Persegi Panjang, Belah Ketupat, dan Panah.',
      aktivitasPlugged:
        'Siswa bereksperimen dengan Simulasi Flowchart Harian serta menuntaskan 15 misi Algoritma & Flowchart sambil memantau tab Flowchart langsung di ruang kerja Odibot.',
      refleksiAsesmen:
        'Siswa membandingkan susunan balok kode dengan diagram alir di tab Flowchart lalu mengerjakan Kuis Sub-Materi Algoritma & Flowchart.',
    },
    recommendedSectorId: 'zone-1',
    mappedLevelIds: [
      'lvl-1-1',
      'lvl-1-2',
      'lvl-1-3',
      'lvl-1-4',
      'lvl-1-5',
      'lvl-1-6',
      'lvl-1-7',
      'lvl-1-8',
      'lvl-1-9',
      'lvl-1-10',
      'lvl-1-11',
      'lvl-1-12',
      'lvl-1-13',
      'lvl-1-14',
      'lvl-1-17',
    ],
    konsepKunci: ['Algoritma Berurutan', 'Diagram Alir (Flowchart)', 'Penelusuran Langkah'],
    quizId: 'quiz-zone-1',
  },
];

export interface LevelCurriculumInfo {
  stage: EducationStage;
  fase: CurriculumFase;
  atpCode: string;
  tema: string;
  elemen: string;
  tujuanPembelajaran: string;
  cpSummary: string;
  jenjangLabel: string;
}

const LEVEL_CURRICULUM_MAP = new Map<string, LevelCurriculumInfo>();
for (const item of CP_ATP_ITEMS) {
  for (const levelId of item.mappedLevelIds) {
    if (!LEVEL_CURRICULUM_MAP.has(levelId)) {
      LEVEL_CURRICULUM_MAP.set(levelId, {
        stage: 'SD',
        fase: 'FASE_C',
        atpCode: item.code,
        tema: item.tema,
        elemen: item.elemen,
        tujuanPembelajaran: item.tujuanPembelajaran,
        cpSummary: item.cpSummary,
        jenjangLabel: item.jenjang,
      });
    }
  }
}

const FALLBACK_INFO: LevelCurriculumInfo = {
  stage: 'SD',
  fase: 'FASE_C',
  atpCode: 'ATP-C.2',
  tema: '1B. Algoritma & Flowchart (Diagram Alir)',
  elemen: 'Algoritma Berurutan · Diagram Alir (Flowchart)',
  tujuanPembelajaran:
    'Menyusun urutan langkah-langkah instruksi yang jelas dan berurutan agar komputer dapat menjalankan tugas sesuai harapan, yang sering digambarkan menggunakan diagram alir (flowchart).',
  cpSummary:
    'Berpikir Komputasional & Algoritma: Dekomposisi, Pengenalan Pola, Abstraksi, serta Algoritma & Flowchart.',
  jenjangLabel: 'TP 1 · Berpikir Komputasional & Algoritma',
};

export function getLevelCurriculumInfo(levelId: string): LevelCurriculumInfo {
  return LEVEL_CURRICULUM_MAP.get(levelId) || FALLBACK_INFO;
}

export function getStageForLevelId(_levelId: string): EducationStage {
  return 'SD';
}

export function getFaseForLevelId(_levelId: string): CurriculumFase {
  return 'FASE_C';
}

const TP1_ORDERED_LEVEL_IDS: string[] = [
  // Algoritma & Flowchart (15 Misi Dasar & Berurutan)
  'lvl-1-1',
  'lvl-1-2',
  'lvl-1-3',
  'lvl-1-4',
  'lvl-1-5',
  'lvl-1-6',
  'lvl-1-7',
  'lvl-1-8',
  'lvl-1-9',
  'lvl-1-10',
  'lvl-1-11',
  'lvl-1-12',
  'lvl-1-13',
  'lvl-1-14',
  'lvl-1-17',
  // Konsep Dasar: Pengenalan Pola (7 Misi)
  'lvl-2-1',
  'lvl-2-2',
  'lvl-2-3',
  'lvl-2-4',
  'lvl-2-5',
  'lvl-2-11',
  'lvl-2-12',
  // Konsep Dasar: Abstraksi (3 Misi)
  'lvl-3-1',
  'lvl-3-2',
  'lvl-3-3',
  // Konsep Dasar: Dekomposisi (5 Misi)
  'lvl-4-1',
  'lvl-4-2',
  'lvl-4-3',
  'lvl-4-11',
  'lvl-4-12',
];

export function getLevelsForStage(_stage?: EducationStage): LevelDefinition[] {
  const byId = new Map(ALL_LEVELS.map((l) => [l.id, l]));
  return TP1_ORDERED_LEVEL_IDS
    .map((id) => byId.get(id))
    .filter((l): l is LevelDefinition => Boolean(l));
}

export function getLevelsForFase(_fase?: CurriculumFase): LevelDefinition[] {
  return getLevelsForStage('SD');
}

export function getStageProgressStats(
  progress: UserProgress,
  _stage?: EducationStage
): { completed: number; total: number; stars: number; maxStars: number; percent: number } {
  const levels = getLevelsForStage('SD');
  const total = levels.length;
  let completed = 0;
  let stars = 0;
  for (const lvl of levels) {
    const rec = progress.completedLevels[lvl.id];
    if (rec) {
      completed += 1;
      stars += rec.stars || 0;
    }
  }
  const maxStars = total * 3;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, stars, maxStars, percent };
}

/**
 * Firestore classrooms & community_levels strictly validate ['FASE_C', 'FASE_D', 'FASE_E'].
 * All SD Fase C data maps directly to 'FASE_C'.
 */
export function toCloudFase(_fase?: CurriculumFase): 'FASE_C' | 'FASE_D' | 'FASE_E' {
  return 'FASE_C';
}

export interface AtpProgressStat {
  item: CpAtpItem;
  completedCount: number;
  totalCount: number;
  percent: number;
  statusLabel: 'Belum Mulai' | 'Sedang Berproses' | 'Tercapai';
}

export function computeCpAtpProgress(
  progress: UserProgress,
  _faseFilter?: CurriculumFase
): AtpProgressStat[] {
  return CP_ATP_ITEMS.map((item) => {
    const completedCount = item.mappedLevelIds.filter((id) =>
      Boolean(progress.completedLevels[id])
    ).length;
    const totalCount = item.mappedLevelIds.length;
    const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    const statusLabel: AtpProgressStat['statusLabel'] =
      completedCount === 0
        ? 'Belum Mulai'
        : completedCount >= totalCount
        ? 'Tercapai'
        : 'Sedang Berproses';

    return {
      item,
      completedCount,
      totalCount,
      percent,
      statusLabel,
    };
  });
}
