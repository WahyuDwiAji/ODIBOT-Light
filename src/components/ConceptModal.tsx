import React, { useState } from 'react';
import { sounds } from '../utils/audio';
import {
  X,
  BookOpen,
  Repeat,
  ListOrdered,
  Boxes,
  GitBranch,
  Code2,
  ShieldCheck,
  Zap,
  Terminal,
  Activity,
  Layers,
  Waypoints,
} from 'lucide-react';
import { DailyProblemFlowchartSimulator } from './FlowchartVisualizer';

interface ConceptModalProps {
  onClose: () => void;
  activeConceptZoneId?: string;
}

const normalizeTopicId = (raw?: string): string => {
  if (!raw) return 'dekomposisi';
  if (raw === 'algoritma_flowchart' || raw === 'variabel' || raw === 'flowchart') return 'flowchart';
  if (raw === 'perulangan' || raw === 'pola') return 'pola';
  if (raw === 'struktur_data' || raw === 'abstraksi') return 'abstraksi';
  if (raw === 'fungsi' || raw === 'dekomposisi') return 'dekomposisi';
  if (raw === 'algoritma') return 'algoritma';
  return 'dekomposisi';
};

export const ConceptModal: React.FC<ConceptModalProps> = ({ onClose, activeConceptZoneId }) => {
  const [selectedTopic, setSelectedTopic] = useState<string>(
    normalizeTopicId(activeConceptZoneId)
  );

  const topics = [
    {
      id: 'dekomposisi',
      title: '1. Konsep Dasar: Dekomposisi',
      csConcept: 'Problem Decomposition & Sub-Tugas F1/F2',
      temaTerkait: 'TP 1 · Konsep Dasar: Memecahkan Masalah Besar Menjadi Bagian Kecil',
      tujuanPembelajaran:
        'Memahami cara memecahkan masalah sehari-hari secara sistematis melalui dekomposisi: membagi tugas besar menjadi bagian-bagian kecil (sub-tugas F1 dan F2) agar lebih mudah diselesaikan.',
      subtitle: 'Memecah Masalah Besar Menjadi Sub-Tugas Kecil yang Rapi',
      icon: Boxes,
      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
      badge: 'Konsep Dasar · 1A',
      thematicStory:
        'Saat Odibot menghadapi dua sayap jembatan kembar atau lintasan bercabang, menulis seluruh langkah sekaligus akan terasa panjang dan membingungkan. Dengan dekomposisi, kita memecahnya menjadi sub-tugas kecil di tab F1 dan F2!',
      csTheory:
        'Dekomposisi adalah langkah pertama berpikir komputasional: memecah masalah besar yang rumit menjadi sub-masalah kecil yang lebih sederhana, terfokus, dan mudah ditangani.\n\n• Setiap sub-bagian diselesaikan satu per satu.\n• Di Odibot, satu paket langkah kecil disimpan ke Fungsi F1() atau F2(), lalu dipanggil ulang dari Program Utama.',
      traceTableExample: [
        { step: 'Utama', code: 'Panggil F1()', regBaterai: '5', regKristal: '0', note: 'Masuk sub-tugas F1' },
        { step: 'F1-1', code: 'odibot.lompat()', regBaterai: '4', regKristal: '0', note: 'Naik ke tebing' },
        { step: 'F1-2', code: 'odibot.ambil_kristal()', regBaterai: '4', regKristal: '1', note: 'Sub-tugas beres!' },
      ],
      realWorldCS:
        'Contoh Sehari-hari: Membagi tugas membersihkan rumah menjadi sub-tugas kecil (menyapu lantai, mencuci piring, merapikan meja), atau memecah persiapan pentas seni kelas menjadi tim konsumsi, dekorasi, dan perlengkapan.',
      pythonSnippets: [
        {
          label: 'Membuat Sub-Tugas Kecil F1',
          code: 'def F1_ambil_di_tebing():\n    odibot.lompat()\n    odibot.ambil_kristal()\n    odibot.lompat()',
        },
        {
          label: 'Memanggil Sub-Tugas di Program Utama',
          code: '# Tugas besar jadi singkat & rapi\nF1_ambil_di_tebing()\nodibot.maju()\nF1_ambil_di_tebing()',
        },
      ],
    },
    {
      id: 'pola',
      title: '2. Konsep Dasar: Pengenalan Pola',
      csConcept: 'Pattern Recognition & Loop (Ulangi / Selama)',
      temaTerkait: 'TP 1 · Konsep Dasar: Menemukan Kesamaan Pola Langkah Berulang',
      tujuanPembelajaran:
        'Memahami cara memecahkan masalah sehari-hari secara sistematis melalui pengenalan pola: menemukan urutan langkah yang mirip/berulang lalu meringkasnya memakai blok Ulangi atau Selama.',
      subtitle: 'Mengenali Gerakan yang Berulang & Meringkas Kode',
      icon: Repeat,
      color: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
      badge: 'Konsep Dasar · 1A',
      thematicStory:
        'Di taman persegi, anak tangga, atau jalur zig-zag, Odibot melakukan rangkaian gerak yang sama berkali-kali. Mengenali pola tersebut membantu kita menulis instruksi yang jauh lebih ringkas!',
      csTheory:
        'Pengenalan Pola (Pattern Recognition) adalah kemampuan menemukan kesamaan, keteraturan, atau perulangan di dalam suatu masalah.\n\n• Jika ada pola yang berulang dengan jumlah pasti (misal 4 sisi taman), bungkus dengan blok Ulangi (For).\n• Jika pola berulang hingga suatu batas tercapai (misal baterai > 1), gunakan blok Selama (While).',
      traceTableExample: [
        { step: 'Putaran 1', code: 'Ulangi 3×: maju + lompat', regBaterai: '9', regKristal: '1', note: 'Tangga ke-1 selesai' },
        { step: 'Putaran 2', code: 'Ulangi 3×: maju + lompat', regBaterai: '7', regKristal: '2', note: 'Tangga ke-2 selesai' },
        { step: 'Putaran 3', code: 'Ulangi 3×: maju + lompat', regBaterai: '5', regKristal: '3', note: 'Tangga ke-3 selesai' },
      ],
      realWorldCS:
        'Contoh Sehari-hari: Menemukan pola yang sama saat menaiki anak tangga, mengelilingi lapangan upacara 4 sisi, atau jadwal rutinitas pagi setiap hari sekolah.',
      pythonSnippets: [
        {
          label: 'Meringkas Pola dengan Ulangi (For)',
          code: 'for sisi in range(4):\n    odibot.maju()\n    odibot.ambil_kristal()\n    odibot.putar_kanan()',
        },
        {
          label: 'Pola Berulang Bersyarat (While)',
          code: 'while baterai > 1:\n    odibot.maju()\n    odibot.ambil_kristal()',
        },
      ],
    },
    {
      id: 'abstraksi',
      title: '3. Konsep Dasar: Abstraksi',
      csConcept: 'Abstraction & Essential Step Lists',
      temaTerkait: 'TP 1 · Konsep Dasar: Menyaring Informasi Inti Masalah',
      tujuanPembelajaran:
        'Memahami cara memecahkan masalah sehari-hari secara sistematis melalui abstraksi: menyaring detail penting dari persoalan nyata dan menyusunnya menjadi daftar langkah inti.',
      subtitle: 'Berfokus pada Langkah Inti & Mengabaikan Detail yang Tidak Perlu',
      icon: ListOrdered,
      color: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
      badge: 'Konsep Dasar · 1A',
      thematicStory:
        'Ketika menghadapi peta rute yang ramai dengan hiasan ruang angkasa, Odibot cukup berfokus pada informasi inti: daftar perintah gerak yang harus dijalankan berurutan (daftar_rute).',
      csTheory:
        'Abstraksi adalah proses menyaring dan memilih informasi atau langkah yang paling penting saja untuk menyelesaikan masalah, sambil mengabaikan detail yang tidak berpengaruh.\n\n• Dari masalah nyata, kita merangkum inti langkah ke dalam Daftar Langkah (List), misalnya ["MAJU", "LOMPAT", "AMBIL"].\n• Komputer membaca daftar mulai dari urutan ke-0 hingga selesai.',
      traceTableExample: [
        { step: 'Urutan 0', code: 'daftar[0] == "MAJU"', regBaterai: '5', regKristal: '0', note: 'Langkah inti ke-1' },
        { step: 'Urutan 1', code: 'daftar[1] == "AMBIL"', regBaterai: '5', regKristal: '1', note: 'Langkah inti ke-2' },
        { step: 'Urutan 2', code: 'daftar[2] == "MAJU"', regBaterai: '4', regKristal: '1', note: 'Tiba di tujuan' },
      ],
      realWorldCS:
        'Contoh Sehari-hari: Membuat peta rute singkat ke sekolah (hanya menggambar jalan utama dan belokan penting tanpa menggambar tiap pohon), atau mencatat daftar barang wajib kemah.',
      pythonSnippets: [
        {
          label: 'Menyaring Langkah Inti ke Daftar',
          code: 'daftar_rute = ["MAJU", "MAJU", "AMBIL", "KANAN"]\n# Fokus hanya pada aksi utama',
        },
        {
          label: 'Menjalankan Daftar Langkah',
          code: 'for aksi in daftar_rute:\n    odibot.jalankan(aksi)',
        },
      ],
    },
    {
      id: 'algoritma',
      title: '4. Algoritma: Urutan Instruksi Jelas',
      csConcept: 'Sequential Algorithm & Execution Order',
      temaTerkait: 'TP 1 · Algoritma & Flowchart: Langkah Jelas dan Berurutan',
      tujuanPembelajaran:
        'Menyusun urutan langkah-langkah instruksi yang jelas, logis, dan berurutan agar komputer dapat menjalankan tugas sesuai harapan tanpa salah urutan.',
      subtitle: 'Menyusun Langkah dari Awal hingga Selesai Tanpa Tertukar',
      icon: Waypoints,
      color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
      badge: 'Algoritma · 1B',
      thematicStory:
        'Komputer dan robot Odibot bekerja persis mengikuti perintah yang diberikan. Jika perintah Ambil Kristal dipasang sebelum Maju, atau melintasi laser sebelum menekan saklar, misi akan gagal!',
      csTheory:
        'Algoritma adalah urutan langkah-langkah instruksi yang jelas, pasti, dan berurutan untuk menyelesaikan suatu tugas agar komputer berjalan sesuai harapan.\n\n• Jelas: Setiap perintah punya satu arti pasti (misal: Maju 1 petak, Belok Kanan 90°).\n• Berurutan: Langkah dijalankan satu per satu dari atas ke bawah. Urutan syarat (seperti menekan saklar atau mengambil kristal sebelum turun tebing) wajib diperhatikan.',
      traceTableExample: [
        { step: '1', code: 'odibot.maju()', regBaterai: '5 -> 4', regKristal: '0', note: 'Tiba di petak kristal' },
        { step: '2', code: 'odibot.ambil_kristal()', regBaterai: '4', regKristal: '1', note: 'Urutan tepat!' },
        { step: '3', code: 'odibot.tekan_saklar()', regBaterai: '4', regKristal: '1', note: 'Gerbang laser terbuka' },
      ],
      realWorldCS:
        'Contoh Sehari-hari: Tata cara menyalakan komputer, resep membuat teh manis hangat, atau urutan memakai kaus kaki sebelum memakai sepatu.',
      pythonSnippets: [
        {
          label: 'Algoritma Berurutan yang Benar',
          code: '# Urutan jelas & sesuai harapan\nodibot.maju()\nodibot.ambil_kristal()\nodibot.lompat()\nodibot.maju()',
        },
        {
          label: 'Urutan Syarat (Saklar Sebelum Laser)',
          code: 'odibot.belok_ke_saklar()\nodibot.tekan_saklar()  # Syarat wajib!\nodibot.lewati_laser()',
        },
      ],
    },
    {
      id: 'flowchart',
      title: '5. Flowchart: Diagram Alir & Simulasi',
      csConcept: 'Flowchart Symbols & Daily Problem Tracing',
      temaTerkait: 'TP 1 · Algoritma & Flowchart: Menggambarkan Algoritma dengan Diagram Alir',
      tujuanPembelajaran:
        'Mengenal, membaca, dan menyusun diagram alir (flowchart) menggunakan simbol Oval (Mulai/Selesai), Persegi Panjang (Proses), Belah Ketupat (Keputusan Ya/Tidak), dan Panah Alir.',
      subtitle: 'Menggambarkan Urutan Algoritma dalam Bentuk Diagram Alir',
      icon: GitBranch,
      color: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
      badge: 'Flowchart · 1B',
      thematicStory:
        'Di ruang kerja Odibot, setiap susunan balokmu langsung digambarkan menjadi Diagram Alir di tab Flowchart! Coba juga Simulasi Flowchart Masalah Sehari-hari di bawah ini.',
      csTheory:
        'Flowchart (Diagram Alir) adalah bagan alur yang menggambarkan urutan langkah algoritma memakai simbol standar:\n• Oval (Terminator): Menandai titik Mulai dan Selesai.\n• Persegi Panjang (Proses): Menyatakan satu instruksi aksi nyata (misalnya Maju, Ambil Kristal, Tuang Air).\n• Belah Ketupat (Keputusan): Menguji pertanyaan dengan dua cabang Ya / Tidak.\n• Panah Alir: Menunjukkan arah urutan langkah berikutnya.',
      traceTableExample: [
        { step: 'Mulai', code: 'Oval (Terminator)', regBaterai: '5', regKristal: '0', note: 'Awal diagram alir' },
        { step: 'Proses', code: 'Persegi Panjang: Maju', regBaterai: '4', regKristal: '0', note: 'Jalankan aksi' },
        { step: 'Keputusan', code: 'Belah Ketupat: Aman?', regBaterai: '4', regKristal: '1', note: 'Cabang Ya / Tidak' },
        { step: 'Selesai', code: 'Oval (Terminator)', regBaterai: '4', regKristal: '1', note: 'Akhir diagram alir' },
      ],
      realWorldCS:
        'Contoh Sehari-hari: Diagram alir menyebrang jalan di zebra cross, alur membuat teh hangat, dan peta keputusan saat merapikan tas sekolah.',
      pythonSnippets: [
        {
          label: 'Diagram Alir -> Langkah Berurutan',
          code: '# Mulai -> Proses 1 -> Proses 2 -> Selesai\nsiapkan_gelas()\ntuang_air_hangat()\naduk_teh()',
        },
        {
          label: 'Simbol Belah Ketupat (Keputusan)',
          code: 'if jalan_aman == "YA":\n    seberangi_zebra_cross()\nelse:\n    tunggu_sebentar()',
        },
      ],
    },
  ];

  const currentTopic = topics.find((t) => t.id === selectedTopic) || topics[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-slate-950/90 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="game-panel relative w-full max-w-5xl max-h-[92dvh] border border-slate-700/80 shadow-2xl rounded-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Modal Top Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-800 bg-slate-950/80 shrink-0 gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400 shadow-sm shrink-0">
              <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h2 className="text-sm sm:text-lg font-bold font-display text-white truncate">
                  Materi TP 1: Berpikir Komputasional &amp; Algoritma
                </h2>
                <span className="text-[11px] font-bold text-emerald-400 font-mono shrink-0">
                  · 30 Misi Terarah
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate mt-0.5">
                Konsep Dasar (Dekomposisi, Pengenalan Pola, Abstraksi) serta Algoritma &amp; Diagram Alir (Flowchart)
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors shrink-0"
            title="Tutup Jendela"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content Grid */}
        <div className="flex-1 flex flex-col md:grid md:grid-cols-12 min-h-0 overflow-hidden">
          {/* Topic Selector */}
          <div className="md:col-span-4 p-2.5 md:p-3 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-950/50 flex flex-row md:flex-col overflow-x-auto md:overflow-y-auto gap-1.5 no-scrollbar shrink-0">
            <div className="hidden md:flex text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1 items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>Sub-Materi TP 1:</span>
            </div>

            {topics.map((t) => {
              const ItemIcon = t.icon;
              const isSelected = t.id === selectedTopic;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    sounds.playClick();
                    setSelectedTopic(t.id);
                  }}
                  className={`shrink-0 md:w-full max-w-[220px] md:max-w-none flex items-center gap-2.5 p-2 md:p-2.5 min-h-[44px] rounded-xl text-left transition-all ${
                    isSelected
                      ? 'bg-slate-800 border border-cyan-500/50 shadow-md text-white'
                      : 'bg-slate-900/60 md:bg-transparent hover:bg-slate-850 text-slate-300 hover:text-white border border-slate-800 md:border-transparent'
                  }`}
                >
                  <div className={`w-7 h-7 md:w-8 md:h-8 rounded-lg flex items-center justify-center shrink-0 border ${t.color}`}>
                    <ItemIcon className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold truncate">{t.title}</div>
                    <div className="hidden md:block text-[10px] text-slate-400 truncate font-mono">{t.csConcept}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Concept Detail Deck */}
          <div className="flex-1 md:col-span-8 p-3.5 sm:p-5 overflow-y-auto bg-slate-900 flex flex-col space-y-3.5 sm:space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-wider font-mono block truncate">
                  {currentTopic.csConcept}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-white font-display mt-0.5">
                  {currentTopic.title}
                </h3>
                <p className="text-xs text-slate-300 mt-1">
                  {currentTopic.subtitle}
                </p>
              </div>
              <div className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 self-start shrink-0 ${currentTopic.color}`}>
                <Zap className="w-3.5 h-3.5" />
                <span>{currentTopic.badge}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-xs space-y-1">
              <div className="font-bold text-emerald-300">{currentTopic.temaTerkait}</div>
              <p className="text-slate-200 leading-relaxed">
                <span className="font-semibold text-cyan-300">Tujuan Pembelajaran: </span>
                {currentTopic.tujuanPembelajaran}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-cyan-200">
              <span className="font-bold text-cyan-400 uppercase tracking-wider text-[10px] block mb-1">
                Konteks Misi Odibot:
              </span>
              <p className="text-slate-300 leading-relaxed font-sans">
                {currentTopic.thematicStory}
              </p>
            </div>

            {currentTopic.id === 'flowchart' && <DailyProblemFlowchartSimulator />}

            <div>
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                <span>Penjelasan Materi Inti:</span>
              </h4>
              <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-line bg-slate-950/80 p-3 sm:p-3.5 rounded-xl border border-slate-800 font-sans">
                {currentTopic.csTheory}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <h4 className="text-xs font-bold text-purple-300 uppercase tracking-wider flex items-center gap-1.5 font-mono">
                  <Terminal className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span>Tabel Trace Langkah:</span>
                </h4>
                <span className="hidden sm:inline text-[10px] text-slate-500 font-mono">Penelusuran Memori &amp; Alur</span>
              </div>

              <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-950">
                <table className="w-full text-left text-xs font-mono border-collapse min-w-[420px]">
                  <thead>
                    <tr className="border-b border-slate-800 bg-slate-900/60 text-slate-400 text-[11px]">
                      <th className="py-1.5 px-3">Langkah</th>
                      <th className="py-1.5 px-3">Instruksi</th>
                      <th className="py-1.5 px-3">Baterai</th>
                      <th className="py-1.5 px-3">Kristal</th>
                      <th className="py-1.5 px-3">Catatan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentTopic.traceTableExample.map((tr, idx) => (
                      <tr key={idx} className="border-b border-slate-900 text-slate-300 text-[11px] hover:bg-slate-900/40">
                        <td className="py-1.5 px-3 text-cyan-400">{tr.step}</td>
                        <td className="py-1.5 px-3 text-white font-bold">{tr.code}</td>
                        <td className="py-1.5 px-3 text-amber-300">{tr.regBaterai}</td>
                        <td className="py-1.5 px-3 text-emerald-300">{tr.regKristal}</td>
                        <td className="py-1.5 px-3 text-slate-400 font-sans">{tr.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5 mb-2 font-mono">
                <Code2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Contoh Bentuk Kode Python:</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentTopic.pythonSnippets.map((ex, i) => (
                  <div key={i} className="p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                    <div className="text-[11px] font-semibold text-slate-400 mb-1">
                      {ex.label}
                    </div>
                    <pre className="font-mono text-xs text-cyan-300 bg-slate-900 p-2.5 rounded border border-slate-800/60 overflow-x-auto whitespace-pre">
                      {ex.code}
                    </pre>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-emerald-900/40 text-xs text-emerald-200 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{currentTopic.realWorldCS}</span>
            </div>
          </div>
        </div>

        {/* Modal Bottom Footer */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-t border-slate-800 bg-slate-950/90 shrink-0 text-xs text-slate-400">
          <span className="hidden sm:inline">
            Fokus TP 1 · Berpikir Komputasional &amp; Algoritma (Konsep Dasar serta Algoritma &amp; Flowchart).
          </span>
          <button
            onClick={() => {
              sounds.playClick();
              onClose();
            }}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white rounded-xl font-bold text-xs transition-all shadow-md active:scale-95 sm:ml-auto"
          >
            Terapkan di Lab Misi!
          </button>
        </div>
      </div>
    </div>
  );
};
