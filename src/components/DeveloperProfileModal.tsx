import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileDown,
  Fingerprint,
  GraduationCap,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  appendOriginalityAuditEntry,
  buildCitationText,
  ClassroomImplementationAuditEntry,
  COMPETITION_COMPLIANCE_INFO,
  computeOriginalityVerification,
  exportOriginalityCertificatePdf,
  loadOriginalityAuditLog,
  OFFICIAL_DEVELOPER_PROFILE,
  OriginalityVerificationResult,
} from '../data/developerProfile';
import { CP_ATP_ITEMS } from '../data/curriculumCpAtp';
import { sounds } from '../utils/audio';

interface DeveloperProfileModalProps {
  onClose: () => void;
  onOpenCurriculum?: () => void;
}

export const DeveloperProfileModal: React.FC<DeveloperProfileModalProps> = ({
  onClose,
  onOpenCurriculum,
}) => {
  const [verification, setVerification] = useState<OriginalityVerificationResult | null>(null);
  const [auditLog, setAuditLog] = useState<ClassroomImplementationAuditEntry[]>(() =>
    loadOriginalityAuditLog()
  );
  const [copiedCitation, setCopiedCitation] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);

  // Classroom verification form state
  const [schoolName, setSchoolName] = useState('');
  const [verifierName, setVerifierName] = useState('');
  const [classLabel, setClassLabel] = useState('Kelas 6 SD');
  const [notes, setNotes] = useState('');
  const [auditNotice, setAuditNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void computeOriginalityVerification().then((res) => {
      if (active) setVerification(res);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleCopyCitation = () => {
    sounds.playClick();
    const text = buildCitationText(verification);
    try {
      navigator.clipboard?.writeText(text)?.catch(() => {});
    } catch {}
    setCopiedCitation(true);
    setTimeout(() => setCopiedCitation(false), 2200);
  };

  const handleCopyHash = () => {
    if (!verification) return;
    sounds.playClick();
    try {
      navigator.clipboard?.writeText(verification.sha256Hex)?.catch(() => {});
    } catch {}
    setCopiedHash(true);
    setTimeout(() => setCopiedHash(false), 2000);
  };

  const handleRecordAudit = (e: React.FormEvent) => {
    e.preventDefault();
    sounds.playClick();
    if (!schoolName.trim() || !verifierName.trim()) {
      setAuditNotice('Mohon isi Nama Satuan Pendidikan dan Nama Guru/Penilai.');
      return;
    }
    const next = appendOriginalityAuditEntry({
      schoolName: schoolName.trim(),
      verifierName: verifierName.trim(),
      classLabel: classLabel.trim() || 'Kelas 6 SD',
      notes: notes.trim() || 'Verifikasi implementasi media pembelajaran Fokus TP 1: Berpikir Komputasional & Algoritma (30 Misi)',
      verificationCode: verification?.shortVerificationCode || 'WDA-FASEC-2026',
    });
    setAuditLog(next);
    setSchoolName('');
    setVerifierName('');
    setNotes('');
    setAuditNotice('Catatan pelacakan penggunaan & keaslian karya berhasil direkam.');
    setTimeout(() => setAuditNotice(null), 3000);
  };

  const handleDownloadPdf = () => {
    if (!verification) return;
    sounds.playVictory();
    exportOriginalityCertificatePdf(verification, auditLog[0]);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-profile-title"
      className="fixed inset-0 z-[75] flex items-center justify-center p-2 sm:p-5 bg-slate-950/90 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="game-panel relative w-full max-w-4xl max-h-[92dvh] rounded-2xl border border-cyan-500/35 flex flex-col overflow-hidden text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-slate-950/85 gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="dev-profile-title"
                className="text-sm sm:text-lg font-bold font-display text-white truncate"
              >
                Profil Pengembang Media &amp; Pelacakan Orisinalitas Karya
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate">
                Identitas resmi pengembang · Edutransform Teaching Competition 2026 (Kategori SD/MI)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            aria-label="Tutup profil pengembang"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-900">
          {/* Official Developer Identity Card */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-7 p-4 sm:p-5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Identitas Resmi Pengembang</span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold font-display text-white mt-1">
                    {OFFICIAL_DEVELOPER_PROFILE.fullName}
                  </h3>
                  <p className="text-xs text-cyan-300 font-medium mt-0.5">
                    {OFFICIAL_DEVELOPER_PROFILE.role}
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800/80 text-xs">
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5">
                  <span className="text-slate-400">Kategori Kompetisi</span>
                  <span className="text-amber-300 font-semibold sm:text-right">
                    {OFFICIAL_DEVELOPER_PROFILE.competitionCategory}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5">
                  <span className="text-slate-400">Fokus Kurikulum</span>
                  <span className="text-slate-200 font-semibold sm:text-right">
                    {OFFICIAL_DEVELOPER_PROFILE.curriculumFocus}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5">
                  <span className="text-slate-400">Format &amp; Akses</span>
                  <span className="text-slate-200 sm:text-right">
                    {OFFICIAL_DEVELOPER_PROFILE.mediaFormat}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5">
                  <span className="text-slate-400">Edisi &amp; Tahun Rilis</span>
                  <span className="text-cyan-300 sm:text-right">
                    {OFFICIAL_DEVELOPER_PROFILE.editionVersion}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:justify-between gap-0.5">
                  <span className="text-slate-400">Status Hak Cipta</span>
                  <span className="text-emerald-300 font-medium sm:text-right">
                    {OFFICIAL_DEVELOPER_PROFILE.licenseType}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed pt-2 border-t border-slate-800/80">
                {OFFICIAL_DEVELOPER_PROFILE.originalityDeclaration}
              </p>
            </div>

            {/* Digital Fingerprint & Originality Verification */}
            <div className="md:col-span-5 p-4 sm:p-5 rounded-xl bg-slate-950/90 border border-emerald-500/35 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <Fingerprint className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Pelacakan Orisinalitas Karya</span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{verification ? verification.integrityStatus : 'MEMVERIFIKASI'}</span>
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="text-[11px] text-slate-400">ID Registrasi Karya Resmi</div>
                    <div className="font-mono font-bold text-sm text-cyan-300 mt-0.5 tabular-nums">
                      {OFFICIAL_DEVELOPER_PROFILE.registryId}
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-400">Kode Verifikasi Singkat</span>
                      <span className="font-mono font-bold text-amber-300 tabular-nums">
                        {verification?.shortVerificationCode || '...'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-2 flex items-center justify-between">
                      <span>Sidik Jari Digital (SHA-256)</span>
                      <button
                        type="button"
                        onClick={handleCopyHash}
                        className="text-cyan-300 hover:text-cyan-200 inline-flex items-center gap-1 text-[11px] font-semibold cursor-pointer"
                      >
                        {copiedHash ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedHash ? 'Disalin' : 'Salin Hash'}</span>
                      </button>
                    </div>
                    <div className="font-mono text-[10px] text-slate-300 break-all mt-1 select-all">
                      {verification?.sha256Hex || 'Menghitung sidik jari SHA-256...'}
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 space-y-1 pt-1">
                    <div className="flex justify-between gap-2">
                      <span>Validasi Kurikulum Fokus TP 1</span>
                      <span className="font-mono text-emerald-300 tabular-nums">
                        {CP_ATP_ITEMS.length} Sub-Materi ·{' '}
                        {verification?.mappedMissionCount ??
                          CP_ATP_ITEMS.reduce((sum, item) => sum + item.mappedLevelIds.length, 0)}{' '}
                        Misi
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span>Host Akses Terdeteksi</span>
                      <span className="font-mono text-slate-300 truncate max-w-[180px]">
                        {verification?.verifiedHost || '-'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={!verification}
                  className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Unduh Bukti Keaslian &amp; Profil (PDF)</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyCitation}
                  className="w-full min-h-[38px] px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-cyan-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedCitation ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-cyan-400" />
                  )}
                  <span>
                    {copiedCitation ? 'Sitasi & ID Pelacakan Disalin' : 'Salin Sitasi & Kode Pelacakan'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 4 Mandatory Elements & Competition Compliance Checklist */}
          <div className="p-4 sm:p-5 rounded-xl bg-slate-950/75 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white font-display flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Pemenuhan 4 Unsur Wajib Media · {COMPETITION_COMPLIANCE_INFO.eventName}</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {COMPETITION_COMPLIANCE_INFO.organizer} · {COMPETITION_COMPLIANCE_INFO.categoryLabel} · {COMPETITION_COMPLIANCE_INFO.accessGuarantee}
                </p>
              </div>
              {onOpenCurriculum && (
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    onClose();
                    onOpenCurriculum();
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-500/40 text-xs font-semibold text-emerald-200 flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Lihat Modul Ajar TP 1</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {COMPETITION_COMPLIANCE_INFO.mandatoryElements.map((el) => (
                <div
                  key={el.id}
                  className="p-3 rounded-xl bg-slate-900/75 border border-slate-800/90 space-y-1"
                >
                  <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{el.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">{el.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Classroom Implementation & Originality Tracking Log */}
          <div className="p-4 sm:p-5 rounded-xl bg-slate-950/75 border border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white font-display flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-cyan-400" />
                  <span>Catatan Pelacakan Implementasi &amp; Validasi Sekolah</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Rekam identitas sekolah dan guru/penilai saat media digunakan atau dinilai di kelas SD Fase C.
                </p>
              </div>
              {onOpenCurriculum && (
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    onClose();
                    onOpenCurriculum();
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded-xl bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/40 text-xs font-semibold text-cyan-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Buka Modul Ajar TP 1</span>
                </button>
              )}
            </div>

            <form onSubmit={handleRecordAudit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs">
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="Nama SD / MI (misal: SDN Harapan Bangsa)"
                className="sm:col-span-4 min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                value={verifierName}
                onChange={(e) => setVerifierName(e.target.value)}
                placeholder="Nama Guru / Kepala Sekolah / Penilai"
                className="sm:col-span-3 min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                value={classLabel}
                onChange={(e) => setClassLabel(e.target.value)}
                placeholder="Kelas (misal: Kelas 6A)"
                className="sm:col-span-2 min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                className="sm:col-span-3 min-h-[38px] px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Catat Verifikasi</span>
              </button>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Catatan singkat penggunaan kelas / observasi (opsional)"
                className="sm:col-span-12 min-h-[36px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </form>

            {auditNotice && (
              <div className="px-3 py-2 rounded-lg bg-emerald-950/60 border border-emerald-500/40 text-xs text-emerald-200 font-medium">
                {auditNotice}
              </div>
            )}

            {auditLog.length > 0 ? (
              <div className="divide-y divide-slate-800/80 border border-slate-800 rounded-xl bg-slate-900/50 max-h-44 overflow-y-auto">
                {auditLog.map((item) => (
                  <div
                    key={item.id}
                    className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-white">
                        {item.schoolName} <span className="text-slate-500">·</span>{' '}
                        <span className="text-cyan-300">{item.classLabel}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        Penilai: {item.verifierName} — {item.notes}
                      </div>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 shrink-0 tabular-nums sm:text-right">
                      <div>{item.verificationCode}</div>
                      <div>{new Date(item.recordedAtIso).toLocaleDateString('id-ID')}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-400 py-2 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-slate-500 shrink-0" />
                <span>
                  Belum ada catatan verifikasi lokal. Isi formulir di atas saat media dipakai di kelas untuk mendokumentasikan jejak penggunaan.
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
