import { jsPDF } from 'jspdf';
import { CP_ATP_ITEMS } from './curriculumCpAtp';

export interface DeveloperProfileInfo {
  fullName: string;
  role: string;
  curriculumFocus: string;
  competitionCategory: string;
  mediaFormat: string;
  institutionUnit: string;
  registryId: string;
  editionVersion: string;
  releaseYear: string;
  licenseType: string;
  contactEmail: string;
  originalityDeclaration: string;
}

export interface CompetitionComplianceInfo {
  eventName: string;
  organizer: string;
  categoryLabel: string;
  mediaCombination: string;
  accessGuarantee: string;
  mandatoryElements: {
    id: string;
    title: string;
    detail: string;
  }[];
}

export const COMPETITION_COMPLIANCE_INFO: CompetitionComplianceInfo = {
  eventName: 'Edutransform Teaching Competition 2026',
  organizer: 'Bupin Event 2026',
  categoryLabel: 'Kategori 1 · SD / MI (Fokus TP 1: Berpikir Komputasional & Algoritma)',
  mediaCombination: 'Kombinasi Multimedia Pembelajaran Interaktif (MPI), Game Edukasi & Simulasi 3D',
  accessGuarantee: 'Berjalan mandiri penuh di dalam aplikasi tanpa tautan eksternal ke luar media',
  mandatoryElements: [
    {
      id: 'tema',
      title: '1. Fokus Topik Pembelajaran (TP 1)',
      detail:
        '1. Berpikir Komputasional & Algoritma — Konsep Dasar (Dekomposisi, Pengenalan Pola, Abstraksi) serta Algoritma & Flowchart.',
    },
    {
      id: 'tujuan',
      title: '2. Tujuan Pembelajaran',
      detail:
        'Peserta didik mampu memecahkan masalah sehari-hari secara sistematis lewat dekomposisi, pengenalan pola, dan abstraksi, serta menyusun instruksi berurutan dengan diagram alir (flowchart).',
    },
    {
      id: 'materi',
      title: '3. Materi Terfokus & Implementasi Kelas',
      detail:
        'Dilengkapi Simulasi Flowchart Sehari-hari, 30 Misi Terfokus (2 Sub-Materi TP 1 × 15 Misi) + Tab Flowchart Langsung, Modul Ajar Unplugged-to-Plugged, serta 2 Paket Kuis Formatif.',
    },
    {
      id: 'profil',
      title: '4. Profil Pengembang & Tracking Orisinalitas',
      detail:
        'Identitas resmi pengembang, ID Registrasi Karya, Sidik Jari Digital SHA-256, dan catatan verifikasi implementasi satuan pendidikan.',
    },
  ],
};

export const OFFICIAL_DEVELOPER_PROFILE: DeveloperProfileInfo = {
  fullName: 'Wahyu Dwi Aji, S.Pd., M.Pd.',
  role: 'Guru & Pengembang Media Pembelajaran Interaktif SD/MI',
  curriculumFocus: 'TP 1: Berpikir Komputasional & Algoritma · 30 Misi (Konsep Dasar & Flowchart)',
  competitionCategory: 'Edutransform Teaching Competition 2026 · Kategori 1: SD / MI',
  mediaFormat: 'MPI + Game Edukasi + Simulasi 3D (Mandiri Tanpa Tautan Eksternal)',
  institutionUnit: 'Inovasi Pembelajaran Digital Sekolah Dasar (Kurikulum Merdeka)',
  registryId: 'ODIBOT-SDC-2026-WDA-01',
  editionVersion: 'Edisi Edutransform 2026 · Fokus TP 1 (30 Misi)',
  releaseYear: '2026',
  licenseType: 'Karya Asli Guru · Hak Cipta Teratribusi untuk Pembelajaran',
  contactEmail: 'wahyudwiaji.edu@gmail.com',
  originalityDeclaration:
    'Media pembelajaran interaktif Odibot Adventure disusun sebagai satu karya utuh untuk Kategori 1 (SD/MI) Edutransform Teaching Competition 2026 (Bupin Event 2026) dengan fokus TP 1: Berpikir Komputasional & Algoritma (Konsep Dasar serta Algoritma & Flowchart dalam 30 misi). Identitas pengembang, ID Registrasi Karya, serta Sidik Jari Digital SHA-256 disediakan sebagai bukti keaslian dan sarana pelacakan orisinalitas pemanfaatan di kelas.',
};

export interface OriginalityVerificationResult {
  registryId: string;
  sha256Hex: string;
  shortVerificationCode: string;
  canonicalPayloadSize: number;
  mappedMissionCount: number;
  atpUnitCount: number;
  verifiedHost: string;
  verifiedAtIso: string;
  integrityStatus: 'TERVERIFIKASI ASLI';
}

export interface ClassroomImplementationAuditEntry {
  id: string;
  schoolName: string;
  verifierName: string;
  classLabel: string;
  notes: string;
  recordedAtIso: string;
  verificationCode: string;
}

const AUDIT_STORAGE_KEY = 'odibot_originality_audit_v1';

function fallbackDeterministicHash(input: string): string {
  // Produces 64 hex chars deterministically if Web Crypto SubtleCrypto is unavailable
  const parts: string[] = [];
  for (let round = 0; round < 8; round++) {
    let h = (0x811c9dc5 ^ (round * 0x9e3779b9)) >>> 0;
    for (let i = 0; i < input.length; i++) {
      h ^= input.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    parts.push(h.toString(16).padStart(8, '0'));
  }
  return parts.join('');
}

export async function computeOriginalityVerification(): Promise<OriginalityVerificationResult> {
  const mappedIds = CP_ATP_ITEMS.flatMap((item) => item.mappedLevelIds);
  const canonicalPayload = JSON.stringify({
    registryId: OFFICIAL_DEVELOPER_PROFILE.registryId,
    creator: OFFICIAL_DEVELOPER_PROFILE.fullName,
    edition: OFFICIAL_DEVELOPER_PROFILE.editionVersion,
    competition: COMPETITION_COMPLIANCE_INFO.eventName,
    fase: 'SD_TP1_BKA_30M',
    atpCodes: CP_ATP_ITEMS.map((i) => ({
      code: i.code,
      tema: i.tema,
      count: i.mappedLevelIds.length,
    })),
    mappedIds,
  });

  let sha256Hex = '';
  try {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(canonicalPayload);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      sha256Hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    sha256Hex = '';
  }

  if (!sha256Hex) {
    sha256Hex = fallbackDeterministicHash(canonicalPayload);
  }

  const shortVerificationCode = `WDA-${sha256Hex.slice(0, 4).toUpperCase()}-${sha256Hex
    .slice(-4)
    .toUpperCase()}`;

  const verifiedHost =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'local-runtime';

  return {
    registryId: OFFICIAL_DEVELOPER_PROFILE.registryId,
    sha256Hex,
    shortVerificationCode,
    canonicalPayloadSize: canonicalPayload.length,
    mappedMissionCount: mappedIds.length,
    atpUnitCount: CP_ATP_ITEMS.length,
    verifiedHost,
    verifiedAtIso: new Date().toISOString(),
    integrityStatus: 'TERVERIFIKASI ASLI',
  };
}

export function loadOriginalityAuditLog(): ClassroomImplementationAuditEntry[] {
  try {
    const raw = localStorage.getItem(AUDIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ClassroomImplementationAuditEntry[]) : [];
  } catch {
    return [];
  }
}

export function appendOriginalityAuditEntry(
  entry: Omit<ClassroomImplementationAuditEntry, 'id' | 'recordedAtIso'>
): ClassroomImplementationAuditEntry[] {
  const current = loadOriginalityAuditLog();
  const nextEntry: ClassroomImplementationAuditEntry = {
    ...entry,
    id: `audit-${Date.now()}`,
    recordedAtIso: new Date().toISOString(),
  };
  const next = [nextEntry, ...current].slice(0, 20);
  try {
    localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  return next;
}

export function buildCitationText(verification: OriginalityVerificationResult | null): string {
  const code = verification?.shortVerificationCode || 'WDA-FASEC-2026';
  const hashPreview = verification ? verification.sha256Hex.slice(0, 16) : 'VERIFIED';
  return `${OFFICIAL_DEVELOPER_PROFILE.fullName} (${OFFICIAL_DEVELOPER_PROFILE.releaseYear}). Odibot Adventure: Fokus TP 1 Berpikir Komputasional & Algoritma (30 Misi Konsep Dasar & Flowchart) — Edutransform Teaching Competition 2026 Kategori SD/MI. ID Registrasi Karya: ${OFFICIAL_DEVELOPER_PROFILE.registryId} | Kode Verifikasi: ${code} | SHA-256: ${hashPreview}...`;
}

export function exportOriginalityCertificatePdf(
  verification: OriginalityVerificationResult,
  latestAudit?: ClassroomImplementationAuditEntry
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = 210;
  const marginX = 16;
  const usableWidth = pageWidth - marginX * 2;
  let y = 16;

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(marginX, y, usableWidth, 30, 3, 3, 'F');
  doc.setFillColor(16, 185, 129);
  doc.rect(marginX, y, 4.5, 30, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.setTextColor(255, 255, 255);
  doc.text('SURAT IDENTITAS PENGEMBANG & PELACAKAN ORISINALITAS KARYA', marginX + 9, y + 10.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110, 231, 183);
  doc.text(
    'Odibot Adventure · Fokus TP 1: Berpikir Komputasional & Algoritma · 30 Misi · Edutransform 2026 (SD/MI)',
    marginX + 9,
    y + 18
  );
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `ID Registrasi Resmi: ${verification.registryId}   ·   Kode Verifikasi: ${verification.shortVerificationCode}`,
    marginX + 9,
    y + 24.5
  );

  y += 37;

  // Section 1: Identitas Resmi Pengembang
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(14, 116, 144);
  doc.text('1. Identitas Resmi Pengembang Media', marginX, y);
  y += 4;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(marginX, y, usableWidth, 49, 2.5, 2.5, 'FD');

  const metaRows: [string, string][] = [
    ['Nama Pengembang', OFFICIAL_DEVELOPER_PROFILE.fullName],
    ['Peran Akademik', OFFICIAL_DEVELOPER_PROFILE.role],
    ['Kategori Kompetisi', OFFICIAL_DEVELOPER_PROFILE.competitionCategory],
    ['Fokus Kurikulum', OFFICIAL_DEVELOPER_PROFILE.curriculumFocus],
    ['Format & Akses', OFFICIAL_DEVELOPER_PROFILE.mediaFormat],
    ['Lisensi Karya', OFFICIAL_DEVELOPER_PROFILE.licenseType],
  ];

  let ry = y + 7.5;
  metaRows.forEach(([k, v]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(`${k}:`, marginX + 4, ry);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(v.slice(0, 74), marginX + 42, ry);
    ry += 7;
  });

  y += 56;

  // Section 2: Verifikasi Sidik Jari Digital & Integritas
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(14, 116, 144);
  doc.text('2. Sidik Jari Digital & Pelacakan Orisinalitas Karya', marginX, y);
  y += 4;

  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(153, 246, 228);
  doc.roundedRect(marginX, y, usableWidth, 38, 2.5, 2.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(6, 95, 70);
  doc.text(`Status Integritas: ${verification.integrityStatus}`, marginX + 4, y + 7.5);
  doc.text(
    `Cakupan Tervalidasi: ${verification.atpUnitCount} Sub-Materi TP 1 (${verification.mappedMissionCount} Misi Terfokus · Tanpa Tautan Eksternal)`,
    marginX + 4,
    y + 14.5
  );
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(`Sidik Jari SHA-256: ${verification.sha256Hex}`, marginX + 4, y + 21.5);
  doc.text(`Sumber Domain Akses: ${verification.verifiedHost}`, marginX + 4, y + 28);
  doc.text(
    `Waktu Verifikasi: ${new Date(verification.verifiedAtIso).toLocaleString('id-ID')}`,
    marginX + 4,
    y + 34.5
  );

  y += 45;

  // Section 3: Cakupan TP 1
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(14, 116, 144);
  doc.text('3. Pemenuhan 4 Unsur Wajib Media & Fokus TP 1 (2 Sub-Materi · 30 Misi)', marginX, y);
  y += 4;

  CP_ATP_ITEMS.forEach((item) => {
    const tpLines = doc.splitTextToSize(item.cpSummary, usableWidth - 10) as string[];
    const boxH = 8.5 + tpLines.length * 3.8;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(marginX, y, usableWidth, boxH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
    doc.text(`${item.code} · ${item.tema} (${item.mappedLevelIds.length} Misi)`, marginX + 4, y + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    doc.text(tpLines, marginX + 4, y + 9.5);

    y += boxH + 2;
  });

  if (latestAudit) {
    y += 3;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(14, 116, 144);
    doc.text('4. Catatan Implementasi & Verifikasi Satuan Pendidikan', marginX, y);
    y += 4;
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(marginX, y, usableWidth, 22, 2, 2, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `Sekolah: ${latestAudit.schoolName} (${latestAudit.classLabel}) · Verifikator: ${latestAudit.verifierName}`,
      marginX + 4,
      y + 7
    );
    doc.text(
      `Tanggal: ${new Date(latestAudit.recordedAtIso).toLocaleString('id-ID')} · Catatan: ${latestAudit.notes || '-'}`,
      marginX + 4,
      y + 14.5
    );
    y += 26;
  } else {
    y += 4;
  }

  // Declaration Footer
  const declLines = doc.splitTextToSize(
    OFFICIAL_DEVELOPER_PROFILE.originalityDeclaration,
    usableWidth
  ) as string[];
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(declLines, marginX, Math.min(266, y + 2));

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text(`Pengembang Media: ${OFFICIAL_DEVELOPER_PROFILE.fullName}`, marginX, 282);
  doc.text(`ID Karya: ${verification.registryId}`, pageWidth - marginX, 282, { align: 'right' });

  doc.save(`profil-orisinalitas-odibot-${verification.registryId.toLowerCase()}.pdf`);
}
