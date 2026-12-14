import React, { useState } from 'react';
import { sounds } from '../utils/audio';
import { OdibotMascot } from './OdibotMascot';
import {
  X,
  Compass,
  Map,
  Repeat,
  Trophy,
  Play,
  Gamepad2,
  Lightbulb,
  Sparkles,
  Boxes,
  ListOrdered,
  Star,
  CheckCircle2,
  BookMarked,
  Keyboard,
  FileDown,
  Radio,
  GraduationCap,
  Swords,
  Palette,
  SlidersHorizontal,
  BookOpen,
  Code2,
  ShieldCheck,
  Cloud,
  Cpu,
} from 'lucide-react';
import { exportOdibotFeaturesPdf } from '../utils/featurePdfExport';

interface GuideModalProps {
  onClose: () => void;
  onStartFirstMission?: () => void;
  onReplayWalkthrough?: () => void;
}

type GuideTab =
  | 'START'
  | 'TILES'
  | 'LOGIC'
  | 'SANDBOX'
  | 'LIVE_CLASS'
  | 'PROFILE_SETTINGS';

export const GuideModal: React.FC<GuideModalProps> = ({
  onClose,
  onStartFirstMission,
  onReplayWalkthrough,
}) => {
  const [activeTab, setActiveTab] = useState<GuideTab>('START');
  const [pdfDownloaded, setPdfDownloaded] = useState(false);

  const handleDownloadPdf = () => {
    sounds.playClick();
    exportOdibotFeaturesPdf();
    setPdfDownloaded(true);
    window.setTimeout(() => setPdfDownloaded(false), 3000);
  };

  const tabs: {
    id: GuideTab;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'START', label: '1. Beranda & Misi', shortLabel: 'Beranda', icon: Play },
    { id: 'TILES', label: '2. Peta & Ubin', shortLabel: 'Peta', icon: Map },
    { id: 'LOGIC', label: '3. Balok & Python', shortLabel: 'Balok', icon: Repeat },
    { id: 'SANDBOX', label: '4. Materi, Kuis & Sandbox', shortLabel: 'Sandbox', icon: Sparkles },
    { id: 'LIVE_CLASS', label: '5. Live, Guru & Rapor', shortLabel: 'Live & Guru', icon: Radio },
    { id: 'PROFILE_SETTINGS', label: '6. Profil, Kostum & Atur', shortLabel: 'Profil & Atur', icon: SlidersHorizontal },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-slate-950/90 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="game-panel relative w-full max-w-5xl max-h-[92dvh] border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-800/90 bg-slate-950/80 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400 shrink-0">
              <BookMarked className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-bold font-display text-white truncate">
                Panduan Lengkap Seluruh Fitur Odibot Adventure
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate mt-0.5">
                Fokus TP 1: Berpikir Komputasional &amp; Algoritma · 30 Misi, Kuis Live, Sandbox, Mode Guru &amp; Kustomisasi
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                pdfDownloaded
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                  : 'bg-emerald-600/20 hover:bg-emerald-500/30 border-emerald-400/45 text-emerald-200'
              }`}
              title="Unduh dokumen PDF penjelasan lengkap semua fitur Odibot"
            >
              {pdfDownloaded ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <FileDown className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span className="hidden sm:inline">
                {pdfDownloaded ? 'PDF Diunduh' : 'Unduh PDF Fitur'}
              </span>
              <span className="sm:hidden">{pdfDownloaded ? 'Tersimpan' : 'PDF'}</span>
            </button>

            {onReplayWalkthrough && (
              <button
                onClick={() => {
                  sounds.playClick();
                  onReplayWalkthrough();
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 text-xs font-bold flex items-center gap-1.5 transition-colors"
                title="Mulai tur interaktif antarmuka Arena & Workspace Kode"
              >
                <Compass className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Tur Antarmuka</span>
                <span className="sm:hidden">Tur</span>
              </button>
            )}

            <button
              onClick={() => {
                sounds.playClick();
                onClose();
              }}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors shrink-0"
              title="Tutup Panduan"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 px-3 sm:px-6 py-2 bg-slate-950/50 border-b border-slate-800 overflow-x-auto no-scrollbar shrink-0">
          {tabs.map((tab) => {
            const TabIcon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  sounds.playClick();
                  setActiveTab(tab.id);
                }}
                className={`flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-semibold rounded-xl whitespace-nowrap transition-all shrink-0 ${
                  isActive
                    ? 'bg-cyan-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <TabIcon className="w-3.5 h-3.5" />
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content Body */}
        <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-4 bg-slate-900">
          {/* TAB 1: BERANDA & MISI */}
          {activeTab === 'START' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl">
                <OdibotMascot size="sm" className="shrink-0" />
                <div className="text-xs text-slate-300 leading-relaxed space-y-1">
                  <div className="font-bold text-cyan-300 font-display text-sm">
                    Selamat Datang di Odibot Adventure (Fokus TP 1 · 30 Misi)!
                  </div>
                  <p>
                    Odibot Adventure adalah media pembelajaran interaktif <strong>Berpikir Komputasional &amp; Algoritma</strong> yang memadukan materi konsep, simulasi flowchart, arena pesawat luar angkasa 3D/2D, editor balok &amp; Python, kuis live kelas, dan Studio Sandbox. Tugas utama di setiap misi adalah memprogram Odibot untuk mengumpulkan seluruh <strong>Kristal Energi</strong> lalu berhenti tepat di <strong>Terminal Emas</strong>.
                  </p>
                </div>
              </div>

              {/* Beranda Overview */}
              <div className="p-4 bg-slate-950/70 border border-slate-800 rounded-xl space-y-2.5">
                <div className="text-xs sm:text-sm font-bold text-white font-display">
                  Navigasi Layar Beranda
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
                  <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1">
                    <div className="font-bold text-cyan-300">Tombol Utama &amp; Kartu Hanggar</div>
                    <ul className="list-disc list-inside space-y-1 text-slate-300 leading-relaxed">
                      <li><strong>Mulai / Lanjut Belajar TP 1:</strong> Langsung menuju misi berikutnya yang belum selesai.</li>
                      <li><strong>Pilih Misi TP 1 (30):</strong> Membuka peta semua 30 misi dengan filter sub-materi (<em>Konsep Dasar</em> / <em>Algoritma &amp; Flowchart</em>) dan tingkat kesulitan.</li>
                      <li><strong>Tantangan Harian:</strong> Misi acak harian yang sama untuk semua pemain + penghitung <em>streak</em> harian.</li>
                      <li><strong>Kartu Unit Hanggar Aktif:</strong> Klik ikon speaker untuk ganti ekspresi/suara Odibot; klik kartu untuk membuka <strong>Bengkel Kostum</strong>.</li>
                    </ul>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1">
                    <div className="font-bold text-emerald-300">Bar Atas &amp; 4 Kartu Studio</div>
                    <ul className="list-disc list-inside space-y-1 text-slate-300 leading-relaxed">
                      <li><strong>Bar Atas:</strong> Tombol <em>Instal Offline (PWA)</em>, <em>Profil &amp; Lencana</em>, <em>Peringkat</em>, <em>Tema Neon/Klasik</em>, <em>Suara</em>, dan <em>Menu</em> lengkap.</li>
                      <li><strong>Strip Telemetri Pilot:</strong> Menampilkan Level Pilot, pangkat, progres misi, jumlah bintang, <em>Win Streak</em>, serta pintasan klaim <em>Target Harian</em>.</li>
                      <li><strong>4 Kartu Bawah:</strong> Akses cepat ke <em>Materi Konsep &amp; Flowchart</em>, <em>Kuis Konsep TP 1</em>, <em>Arena Kuis Live</em>, dan <em>Studio Sandbox</em>.</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* 4 Steps inside Arena */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-xl space-y-1.5">
                  <div className="text-xs font-bold text-cyan-300 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center font-mono text-[11px]">
                      1
                    </span>
                    <span>Amati Arena 3D/2D &amp; Arah Robot</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Cek <strong>panah oranye</strong> di badan robot (Utara, Timur, Selatan, Barat). Kamu bisa mengganti mode <strong>3D / 2D</strong>, memutar kamera, memperbesar/memperkecil (<em>zoom</em>), menggeser peta, dan mengaktifkan fitur ikuti robot.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-xl space-y-1.5">
                  <div className="text-xs font-bold text-emerald-300 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-mono text-[11px]">
                      2
                    </span>
                    <span>Susun Kode &amp; Pantau Flowchart</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Ketuk balok di panel <strong>Pilih Balok Perintah</strong> untuk menambah ke <strong>Susunan Kode Odibot</strong>. Ubah tab ke <strong>Flowchart</strong> atau <strong>Python</strong> kapan saja untuk melihat diagram alir dan terjemahan teks Python 3 secara langsung.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-xl space-y-1.5">
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center font-mono text-[11px]">
                      3
                    </span>
                    <span>Jalankan, 1 Langkah &amp; Auto</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Tekan <strong>▶ Jalankan</strong> untuk eksekusi penuh, <strong>1 Langkah</strong> (atau tombol <code className="px-1 bg-slate-800 rounded">.</code> / <code className="px-1 bg-slate-800 rounded">,</code>) untuk maju/mundur per instruksi, atau nyalakan <strong>Auto</strong> agar kode langsung diuji begitu selesai dirangkai.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-xl space-y-1.5">
                  <div className="text-xs font-bold text-purple-300 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-300 flex items-center justify-center font-mono text-[11px]">
                      4
                    </span>
                    <span>Bantuan Misi &amp; Layar Menang</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Gunakan tombol <strong>Petunjuk</strong>, <strong>Contoh Solusi</strong> (level pengantar), <strong>Briefing Misi Ini</strong>, serta <strong>Tutorial Koding Interaktif</strong> di menu misi. Saat menang, kamu bisa langsung mengirim <strong>Duel Kode Teman</strong>.
                  </p>
                </div>
              </div>

              {/* Manual D-Pad & Keyboard */}
              <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Gamepad2 className="w-4 h-4 text-amber-400" />
                    <span>Kemudi Langsung (D-Pad) &amp; Pintasan Keyboard</span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    Bisa dipakai untuk menguji rute sebelum menyusun balok kode
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-start gap-2">
                    <Gamepad2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span>
                      Klik tombol <strong>Kemudi</strong> di pojok kiri bawah arena untuk memunculkan tombol sentuh (Maju, Kiri, Kanan, Lompat, Ambil, Saklar).
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-start gap-2">
                    <Keyboard className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span className="font-mono text-[11px] leading-relaxed">
                      <strong className="text-white">↑/W</strong> Maju · <strong className="text-white">←/A</strong> Kiri · <strong className="text-white">→/D</strong> Kanan · <strong className="text-white">J</strong> Lompat · <strong className="text-white">E</strong> Ambil · <strong className="text-white">F</strong> Saklar · <strong className="text-white">Spasi</strong> Jalankan · <strong className="text-white">R</strong> Reset · <strong className="text-white">. / ,</strong> Langkah Maju/Mundur · <strong className="text-white">Ctrl+Z/Y</strong> Undo/Redo
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PETA & UBIN */}
          {activeTab === 'TILES' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-300 leading-relaxed">
                Kenali seluruh jenis ubin dan objek di dek pesawat luar angkasa Odibot agar algoritma yang kamu susun tepat sasaran. Aktifkan <strong>Mode Ramah Buta Warna</strong> di Pengaturan bila ingin menampilkan simbol geometris di atas ubin warna.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-slate-900 border border-slate-700 shrink-0 flex items-center justify-center text-[11px] font-mono text-slate-300">
                    0m
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-white">Ubin Jalan Datar (Path)</div>
                    <p className="text-slate-400 leading-relaxed">
                      Ubin datar aman dilalui memakai blok <strong>Maju 1 Petak</strong>. Tiap langkah maju menghabiskan <strong>1 unit baterai</strong> pada misi yang memakai batas energi.
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-950 border border-blue-500/70 shrink-0 flex items-center justify-center text-[11px] font-mono font-bold text-blue-300">
                    +1m
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-blue-300">Tebing Bertingkat (+1m / +2m)</div>
                    <p className="text-slate-400 leading-relaxed">
                      Gunakan blok <strong>Lompat Tebing</strong> untuk naik atau turun selisih ketinggian 1 tingkat. Jika memakai <em>Maju</em> ke ketinggian berbeda, robot akan tertahan.
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-cyan-950 border border-cyan-500/60 shrink-0 flex items-center justify-center text-lg">
                    💎
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-cyan-300">Kristal Energi</div>
                    <p className="text-slate-400 leading-relaxed">
                      Berhenti di atas ubin kristal lalu pasang blok <strong>Ambil Kristal</strong>. Semua kristal wajib diambil sebelum mengakhiri misi.
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-400 shrink-0 flex items-center justify-center text-lg text-amber-300 font-bold">
                    ★
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-amber-300">Terminal Emas (Tujuan)</div>
                    <p className="text-slate-400 leading-relaxed">
                      Titik akhir misi. Odibot harus berhenti tepat di ubin emas ini setelah seluruh kristal di peta berhasil dikumpulkan.
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-950 border border-amber-500 shrink-0 flex items-center justify-center">
                    <span className="w-5 h-5 rounded-full bg-amber-500 border-2 border-white inline-block" />
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-emerald-300">Tombol Saklar (Switch)</div>
                    <p className="text-slate-400 leading-relaxed">
                      Berdiri di atas ubin saklar lalu jalankan blok <strong>Saklar Laser</strong> untuk mematikan gerbang laser merah yang tertaut (berubah hijau saat aktif).
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-rose-950 border border-rose-500 shrink-0 flex items-center justify-center text-rose-200 font-black text-base">
                    ✕
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-rose-300">Gerbang Laser Merah (Hazard)</div>
                    <p className="text-slate-400 leading-relaxed">
                      Berbahaya jika dilangkahi saat masih merah. Matikan saklarnya terlebih dahulu hingga laser padam dan berubah aman.
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-amber-900/50 border border-amber-500/60 shrink-0 flex items-center justify-center text-lg">
                    📦
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-amber-200">Peti Dorong (Box)</div>
                    <p className="text-slate-400 leading-relaxed">
                      Dapat didorong maju 1 petak bila di depannya ada ubin kosong yang setinggi. Berguna untuk membuka akses jalur.
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-950 border border-emerald-400/70 shrink-0 flex items-center justify-center text-base font-bold text-emerald-300">
                    ⚡
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-emerald-300">Pad Charger Energi (+Baterai)</div>
                    <p className="text-slate-400 leading-relaxed">
                      Mengisi ulang baterai Odibot secara otomatis saat diinjak pada misi berjarak jauh.
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-fuchsia-950 border border-fuchsia-400/70 shrink-0 flex items-center justify-center text-base font-bold text-fuchsia-300">
                    🌀
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-fuchsia-300">Portal Kuantum (Teleporter)</div>
                    <p className="text-slate-400 leading-relaxed">
                      Memindahkan Odibot seketika ke ubin portal pasangannya di sisi lain arena.
                    </p>
                  </div>
                </div>

                <div className="p-3 bg-slate-950/70 border border-slate-800 rounded-xl flex items-start gap-3">
                  <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
                    <div className="w-8 h-8 rounded-lg bg-sky-600 border border-sky-300 flex items-center justify-center">
                      <span className="w-3.5 h-3.5 border border-white/80 inline-block" />
                    </div>
                    <div className="w-8 h-8 rounded-lg bg-yellow-600 border border-yellow-300 flex items-center justify-center">
                      <span className="w-3.5 h-3.5 border border-white/80 inline-block" />
                    </div>
                  </div>
                  <div className="text-xs space-y-1">
                    <div className="font-bold text-sky-300">Ubin Sensor Biru &amp; Sensor Kuning</div>
                    <p className="text-slate-400 leading-relaxed">
                      Dibaca oleh blok <strong>Cek Warna</strong>. Saat robot berdiri di atas warna yang cocok, cabang instruksi di dalam blok sensor dijalankan.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: BALOK, LOGIKA, FLOWCHART & PYTHON */}
          {activeTab === 'LOGIC' && (
            <div className="space-y-3.5">
              {/* Palette Summary */}
              <div className="p-3.5 bg-slate-950/75 border border-slate-800 rounded-xl space-y-2 text-xs">
                <div className="font-bold text-cyan-300 font-display text-sm">
                  Kategori Palet Balok Visual
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-300">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <strong className="text-white">Gerak:</strong> Maju 1 Petak, Putar Kiri, Putar Kanan, Lompat Tebing, Ambil Kristal, Saklar Laser.
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <strong className="text-purple-300">Loop &amp; Fungsi:</strong> Ulangi (For), Selama (While), serta Panggil <code>F1()</code> &amp; <code>F2()</code>.
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <strong className="text-blue-300">Variabel &amp; Data:</strong> Atur Variabel, Ubah Variabel (+/-), dan Baca List Rute (abstraksi daftar langkah).
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                    <strong className="text-orange-300">Logika (Flowchart):</strong> Cek Warna, Jika Halangan, Jika Nilai, lengkap dengan <strong>+ Else</strong>, negasi (<strong>TIDAK</strong>), dan gabungan (<strong>AND / OR</strong>).
                  </div>
                </div>
              </div>

              {/* How to use Loop */}
              <div className="p-4 bg-purple-950/30 border border-purple-700/50 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-purple-300 font-display">
                  <Repeat className="w-4 h-4 text-purple-400" />
                  <span>Cara Mengisi Loop (Ulangi / Selama) &amp; Percabangan (If / Else)</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-xs text-slate-200 leading-relaxed">
                  <li>
                    Klik blok <strong className="text-purple-300">Ulangi</strong>, <strong className="text-purple-300">Selama</strong>, atau blok <strong className="text-orange-300">Cek Warna / Jika Halangan / Jika Nilai</strong> di palet. Kotak berbingkai kuning menandakan <strong>Mode Isi Blok aktif</strong>.
                  </li>
                  <li>
                    Ketuk balok perintah di palet — balok otomatis masuk ke dalam kotak tersebut. Untuk percabangan, klik <strong>+ Else</strong> jika butuh cabang alternatif saat kondisi bernilai Salah (<em>Tidak</em>).
                  </li>
                  <li>
                    Klik chip warna/operator/negasi (<strong>TIDAK</strong>) atau tambahkan kondisi kedua (<strong>AND / OR</strong>) langsung di kepala blok. Setelah selesai, klik <strong>✓ Selesai Isi</strong>.
                  </li>
                </ol>
              </div>

              {/* Decomposition & Abstraction + Python & Debugger */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 bg-emerald-950/25 border border-emerald-700/50 rounded-xl space-y-1.5 text-xs">
                  <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <Boxes className="w-4 h-4 text-emerald-400" />
                    <span>Dekomposisi dengan Fungsi F1 &amp; F2</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">
                    Buka tab <strong>F1</strong> atau <strong>F2</strong> di atas susunan kode, isi dengan paket sub-tugas kecil (misal <em>Lompat ➔ Ambil ➔ Lompat</em>), lalu kembali ke <strong>Program Utama</strong> dan pasang blok <code>Panggil F1()</code>. Hindari memanggil F1 di dalam F1 sendiri.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-950/70 border border-slate-800 rounded-xl space-y-1.5 text-xs">
                  <div className="font-bold text-blue-300 flex items-center gap-1.5">
                    <ListOrdered className="w-4 h-4 text-blue-400" />
                    <span>Mengatur Urutan, Sisip &amp; Breakpoint</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Seret ikon pegangan (drag-and-drop) atau tekan ▲ ▼ untuk menggeser balok, gunakan tombol salin/duplikat atau <strong>Undo / Redo</strong>, dan klik ikon titik merah (<strong>Breakpoint</strong>) di balok bila ingin menghentikan simulasi tepat di baris tersebut.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-950/70 border border-cyan-800/50 rounded-xl space-y-1.5 text-xs">
                  <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <Code2 className="w-4 h-4 text-cyan-400" />
                    <span>Tab Flowchart &amp; Editor Python 3</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Di atas susunan kode terdapat 3 tampilan: <strong>Balok</strong>, <strong>Flowchart</strong> (diagram alir live), dan <strong>Python</strong>. Di tab Python kamu tidak hanya membaca terjemahan kode, tetapi juga dapat mengedit teks Python 3 lalu menerapkannya kembali menjadi balok atau langsung menjalankannya!
                  </p>
                </div>

                <div className="p-3.5 bg-slate-950/70 border border-amber-800/50 rounded-xl space-y-1.5 text-xs">
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Cpu className="w-4 h-4 text-amber-400" />
                    <span>Inspektor Memori RAM, Trace &amp; Terminal</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Buka panel di bawah arena untuk memilih 3 tab: <strong>Memori RAM</strong> (pantau koordinat, arah, sisa baterai, kristal, variabel, dan isi daftar rute), <strong>Tabel Trace</strong> (riwayat tiap langkah eksekusi), dan <strong>Terminal</strong> (log kejadian sistem).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: MATERI, KUIS MANDIRI, SANDBOX & TANTANGAN */}
          {activeTab === 'SANDBOX' && (
            <div className="space-y-3.5">
              {/* Concept & Quiz */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 bg-slate-950/75 border border-cyan-500/35 rounded-xl space-y-2 text-xs">
                  <div className="font-bold text-cyan-300 flex items-center gap-1.5 text-sm font-display">
                    <BookOpen className="w-4 h-4 text-cyan-400" />
                    <span>Materi Konsep &amp; Simulasi Flowchart</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Buka dari kartu pertama beranda atau tombol <strong>Konsep</strong> di arena. Berisi 5 materi TP 1 (<strong>Dekomposisi</strong>, <strong>Pengenalan Pola</strong>, <strong>Abstraksi</strong>, <strong>Algoritma</strong>, <strong>Flowchart</strong>) lengkap dengan cerita misi, contoh sehari-hari, tabel trace, contoh Python, serta <strong>Simulasi Flowchart Masalah Sehari-hari</strong> interaktif.
                  </p>
                </div>

                <div className="p-4 bg-slate-950/75 border border-teal-500/35 rounded-xl space-y-2 text-xs">
                  <div className="font-bold text-teal-300 flex items-center gap-1.5 text-sm font-display">
                    <Lightbulb className="w-4 h-4 text-teal-400" />
                    <span>Kuis Konsep TP 1 (Formatif Mandiri)</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Buka kartu kedua di beranda atau lewat Menu arena. Pilih paket kuis <strong>Konsep Dasar</strong> atau <strong>Algoritma &amp; Flowchart</strong> (masing-masing 5 soal pilihan ganda). Setelah menjawab, langsung tampil pembahasan konsep dan skor terbaikmu otomatis tersimpan.
                  </p>
                </div>
              </div>

              {/* Studio Sandbox */}
              <div className="p-4 bg-amber-950/20 border border-amber-500/40 rounded-xl space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-300 font-display">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Studio Sandbox &amp; Galeri Komunitas</span>
                </div>
                <ol className="list-decimal list-inside space-y-1 text-xs text-slate-200 leading-relaxed">
                  <li>Buka <strong>Studio Sandbox</strong> dari beranda atau Menu arena, lalu pilih ukuran papan <strong>4×4</strong>, <strong>5×5</strong>, atau <strong>6×6</strong>.</li>
                  <li>Pilih kuas ubin (Jalan, Tebing +1m/+2m, Kristal, Peti, Portal, Charger, Sensor Biru/Kuning, Saklar, Laser, posisi awal Odibot, dan Terminal Emas).</li>
                  <li>Untuk menautkan Saklar dengan Laser, pilih kuas <strong>Tautkan Saklar ➔ Laser</strong>, klik ubin Saklar lalu klik Laser Merah targetnya.</li>
                  <li>Sistem otomatis memvalidasi apakah peta dapat diselesaikan! Kamu bisa langsung <strong>Mainkan Uji Coba</strong>, <strong>Simpan Lokal</strong>, menyalin <strong>Kode Berbagi</strong>, atau menekan <strong>Publikasikan</strong> ke tab <strong>Galeri Komunitas</strong> agar bisa dimainkan &amp; disukai (<em>Like</em>) pengguna lain.</li>
                </ol>
              </div>

              {/* Stars, Daily & Duel */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-950/75 border border-slate-800 rounded-xl space-y-1.5 text-xs">
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>Penilaian 1★–3★ &amp; Target Bonus</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    <strong>★★★ (3 Bintang):</strong> Jumlah balok &le; batas optimal <code>Maks. ★</code>. <strong>★★:</strong> Efisiensi menengah. <strong>★:</strong> Misi selesai dengan lebih banyak balok. Selesaikan juga <strong>Target Bonus</strong> opsional untuk ekstra XP dan progres lencana!
                  </p>
                </div>

                <div className="p-3.5 bg-slate-950/75 border border-slate-800 rounded-xl space-y-1.5 text-xs">
                  <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <Swords className="w-4 h-4 text-cyan-400" />
                    <span>Tantangan Harian &amp; Duel Kode Teman</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Mainkan <strong>Tantangan Harian</strong> setiap hari untuk menjaga <em>streak</em>. Setelah menamatkan misi, buka <strong>Duel Kode Teman</strong> (lewat layar menang atau Menu) untuk membuat kode/tautan adu efisiensi jumlah balok bersama teman sekelas.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: LIVE, GURU, RAPOR & ORISINALITAS */}
          {activeTab === 'LIVE_CLASS' && (
            <div className="space-y-3.5">
              {/* Arena Kuis Live */}
              <div className="p-4 bg-fuchsia-950/25 border border-fuchsia-500/40 rounded-xl space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-bold text-fuchsia-300 font-display">
                  <Radio className="w-4 h-4 text-fuchsia-400" />
                  <span>Arena Kuis Live (Kuis Serentak Pakai PIN 6 Digit)</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Buka kartu <strong>Arena Kuis Live</strong> di beranda. Host (Guru) maupun Peserta (Siswa) wajib menekan <strong>Masuk dengan Google</strong> agar tersambung real-time ke server kelas.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="p-3 rounded-lg bg-slate-950/75 border border-slate-800 space-y-1">
                    <div className="font-bold text-cyan-300">Langkah Guru / Host</div>
                    <ol className="list-decimal list-inside space-y-1 text-slate-300 leading-relaxed">
                      <li>Pilih tab <strong>Buat Ruang (Host)</strong>, atur judul kuis, pilih paket soal TP 1 (atau tambah soal kustom), dan tentukan timer per soal.</li>
                      <li>Buat ruang hingga tampil <strong>PIN 6 digit</strong>, lalu bagikan PIN tersebut ke siswa.</li>
                      <li>Setelah siswa masuk lobi, klik <strong>Mulai Soal</strong>, pantau grafik distribusi jawaban A/B/C/D real-time, lanjutkan hingga <strong>Podium Juara 1–2–3</strong>, lalu unduh rekap <strong>CSV</strong>.</li>
                    </ol>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950/75 border border-slate-800 space-y-1">
                    <div className="font-bold text-emerald-300">Langkah Siswa / Peserta</div>
                    <ol className="list-decimal list-inside space-y-1 text-slate-300 leading-relaxed">
                      <li>Pilih tab <strong>Gabung Pakai PIN</strong>, masukkan PIN 6 digit dari guru dan nama panggilanmu.</li>
                      <li>Tunggu di lobi sampai soal pertama dimulai oleh guru.</li>
                      <li>Ketuk jawaban <strong>A / B / C / D</strong> secepat dan setepat mungkin untuk memperoleh poin kecepatan dan bonus <em>streak</em>.</li>
                    </ol>
                  </div>
                </div>
              </div>

              {/* Ruang Kelas Live & Kurikulum */}
              <div className="p-4 bg-emerald-950/20 border border-emerald-500/40 rounded-xl space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-300 font-display">
                  <GraduationCap className="w-4 h-4 text-emerald-400" />
                  <span>Kurikulum TP 1, Ruang Kelas Live &amp; Paket Kelas Offline</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Buka lewat <strong>Menu ➔ Kurikulum &amp; Materi Ajar TP 1</strong> (atau kartu <strong>TP 1 · Konsep Dasar &amp; Flowchart</strong> di beranda). Di tab pertama terdapat pemetaan 2 sub-materi (ATP-C.1 &amp; ATP-C.2), rancangan implementasi kelas <em>Unplugged-to-Plugged</em>, serta tombol langsung <strong>Latih Misi</strong> dan <strong>Uji Kuis</strong>. Di tab <strong>Mode Guru, Kelas &amp; Rapor</strong>:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
                  <div className="p-3 rounded-lg bg-slate-950/75 border border-slate-800 space-y-1">
                    <div className="font-bold text-white">Ruang Kelas Live (Firebase Real-Time)</div>
                    <p className="leading-relaxed">
                      <strong>Guru:</strong> Setelah Masuk Google, klik <strong>Buat Ruang Live Baru</strong> untuk mendapat kode ruang 6 huruf, lalu pantau jumlah misi tuntas, bintang, dan nilai kuis tiap siswa secara langsung + ekspor <strong>CSV Kelas</strong>.<br />
                      <strong>Siswa:</strong> Masukkan kode di <strong>Siswa: Gabung Kode Ruang Guru</strong> lalu tekan <strong>Gabung &amp; Sinkronkan</strong>.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-950/75 border border-slate-800 space-y-1">
                    <div className="font-bold text-white">Paket Tugas Kelas Offline</div>
                    <p className="leading-relaxed">
                      Jika kelas berjalan tanpa internet aktif, guru dapat mengisi identitas kelas dan membuat kode paket tugas <code className="px-1 bg-slate-800 rounded text-emerald-300">ODIBOT-KELAS-v1:...</code> untuk disalin siswa di kolom <strong>Gabung Paket Kelas Offline</strong>.
                    </p>
                  </div>
                </div>
              </div>

              {/* Rapor, Sertifikat & Developer Profile */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-950/75 border border-amber-500/35 rounded-xl space-y-1.5 text-xs">
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span>Rapor Belajar &amp; Sertifikat (PDF / PNG / CSV / HTML)</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Di tab Mode Guru, isi nama siswa, kelas, sekolah, dan guru untuk mengunduh <strong>Rapor PDF</strong>, <strong>Rapor CSV</strong>, <strong>Cetak HTML</strong>, serta <strong>Sertifikat Penyelesaian Digital (PDF)</strong> per sektor maupun lulus TP 1. Untuk mengunduh sertifikat gambar resolusi tinggi (<strong>PNG 1400×980px</strong>), buka <strong>Menu ➔ Sertifikat &amp; Rapor Belajar</strong>.
                  </p>
                </div>

                <div className="p-3.5 bg-slate-950/75 border border-cyan-500/35 rounded-xl space-y-1.5 text-xs">
                  <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-cyan-400" />
                    <span>Profil Pengembang &amp; Pelacakan Orisinalitas Karya</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    Buka <strong>Menu ➔ Profil Pengembang &amp; Keaslian</strong> untuk melihat identitas resmi pengembang, sidik jari verifikasi <strong>SHA-256</strong>, salin sitasi karya, mencatat log verifikasi implementasi kelas di sekolah, serta mengunduh <strong>Sertifikat Orisinalitas PDF</strong>.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: PROFIL, KOSTUM & PENGATURAN */}
          {activeTab === 'PROFILE_SETTINGS' && (
            <div className="space-y-3.5">
              {/* Profile, Quests, Badges, Stats & Cloud */}
              <div className="p-4 bg-slate-950/75 border border-cyan-500/35 rounded-xl space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-bold text-cyan-300 font-display">
                  <Cloud className="w-4 h-4 text-cyan-400" />
                  <span>Profil Pilot, Target Harian, 12 Lencana, Statistik &amp; Google Cloud</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                    <div className="font-bold text-white">Tab Profil &amp; Lencana</div>
                    <p className="leading-relaxed">
                      Klik tombol <strong>Profil</strong> di bar atas untuk melihat Level Pilot (6 pangkat), mengklaim hadiah XP &amp; bintang dari <strong>3 Target Harian</strong>, menyaring <strong>12 Lencana Prestasi</strong> (Semua/Terbuka/Terkunci), serta memantau grafik donat &amp; batang pada <strong>Statistik Belajar</strong>.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                    <div className="font-bold text-white">Tab Google Cloud, Cadangan &amp; Peringkat</div>
                    <p className="leading-relaxed">
                      Masuk dengan akun Google untuk mencadangkan progres misi, bintang, kostum, aksesori, XP, dan skor kuis lintas perangkat serta bersaing di <strong>Papan Peringkat</strong>. Tersedia juga fitur <strong>Ekspor / Impor Kode Cadangan</strong> untuk memindahkan progres secara manual tanpa akun Google.
                    </p>
                  </div>
                </div>
              </div>

              {/* Bengkel Kostum & Toko */}
              <div className="p-4 bg-purple-950/25 border border-purple-500/40 rounded-xl space-y-2 text-xs">
                <div className="flex items-center gap-2 text-sm font-bold text-purple-300 font-display">
                  <Palette className="w-4 h-4 text-purple-400" />
                  <span>Bengkel Kostum Odibot (8 Bentuk 3D) &amp; Toko Aksesori (14 Item)</span>
                </div>
                <p className="text-slate-200 leading-relaxed">
                  Klik kartu <strong>Unit Hanggar Aktif</strong> di beranda atau buka <strong>Menu ➔ Bengkel Kostum Odibot</strong>. Di sebelah kiri terdapat panggung pratinjau <strong>3D / 2D</strong> dengan tombol uji pose &amp; ekspresi Odibot:
                </p>
                <ul className="list-disc list-inside space-y-1 text-slate-300 leading-relaxed">
                  <li><strong>Tab Bentuk Robot (8 Skin):</strong> Terbuka otomatis seiring jumlah total bintang yang kamu kumpulkan (0★ hingga 40★), mulai dari <em>Odibot Aero-3D</em> hingga <em>Pangeran Bintang</em>.</li>
                  <li><strong>Tab Toko Aksesori (14 Item):</strong> Belanjakan bintang untuk membeli <strong>6 Aksesori Kepala</strong>, <strong>4 Efek Sayap/Jejak</strong>, dan <strong>4 Pendamping/Aura</strong>, lalu pasang atau lepas kapan saja.</li>
                </ul>
              </div>

              {/* Pengaturan Audio, Aksesibilitas & PWA */}
              <div className="p-4 bg-slate-950/75 border border-sky-500/35 rounded-xl space-y-2 text-xs">
                <div className="flex items-center gap-2 text-sm font-bold text-sky-300 font-display">
                  <SlidersHorizontal className="w-4 h-4 text-sky-400" />
                  <span>Pengaturan Audio, Aksesibilitas &amp; Mode Offline (PWA)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-slate-300">
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                    <div className="font-bold text-white">Audio &amp; Musik Latar Adaptif</div>
                    <p className="leading-relaxed">
                      Atur slider <strong>Volume Efek Suara (SFX)</strong>, nyalakan/matikan <strong>Musik Latar (BGM)</strong> beserta volumenya, dan pilih 3 gaya musik: <strong>Ceria</strong> (Synth-Pop), <strong>Arcade</strong> (Chiptune), atau <strong>Santai</strong> (Marimba).
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                    <div className="font-bold text-white">Tampilan, Aksesibilitas &amp; Offline</div>
                    <p className="leading-relaxed">
                      Ubah tema <strong>Space Klasik / Neon Modern</strong>, ukuran teks <strong>Normal / Besar</strong>, <strong>Reduced Motion</strong>, <strong>Mode Ramah Buta Warna</strong>, <strong>Pembaca Teks Suara (TTS)</strong>, bahasa label <strong>ID / EN</strong>, serta tombol <strong>Instal Aplikasi (PWA)</strong> agar misi bisa dimainkan tanpa internet.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 sm:px-6 py-3 border-t border-slate-800 bg-slate-950/90 shrink-0 text-xs">
          <span className="text-slate-400 hidden sm:inline">
            Tips: Klik <strong>Unduh PDF Fitur</strong> untuk menyimpan dokumentasi lengkap semua fitur Odibot.
          </span>
          <div className="flex items-center gap-2 w-full sm:w-auto sm:ml-auto">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200 border border-emerald-500/45 rounded-xl font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
            >
              <FileDown className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{pdfDownloaded ? 'PDF Tersimpan' : 'Simpan Dokumen PDF'}</span>
            </button>
            {onStartFirstMission && (
              <button
                onClick={() => {
                  sounds.playClick();
                  onClose();
                  onStartFirstMission();
                }}
                className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 rounded-xl font-semibold text-xs transition-colors"
              >
                Mulai Bermain
              </button>
            )}
            <button
              onClick={() => {
                sounds.playClick();
                onClose();
              }}
              className="flex-1 sm:flex-initial min-h-[44px] px-5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 rounded-xl font-bold text-xs transition-all shadow-md active:scale-95"
            >
              Saya Mengerti!
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
