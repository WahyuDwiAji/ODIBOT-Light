import { jsPDF } from 'jspdf';
import { FASE_C_LEVELS_COUNT } from '../data/constants';
import { OFFICIAL_DEVELOPER_PROFILE } from '../data/developerProfile';
import { ACHIEVEMENT_BADGES } from '../data/badges';

interface PdfSectionItem {
  title: string;
  desc: string;
}

interface PdfSection {
  number: string;
  title: string;
  accent: [number, number, number];
  intro?: string;
  items: PdfSectionItem[];
}

const FEATURE_SECTIONS: PdfSection[] = [
  {
    number: '01',
    title: 'Beranda Edutransform 2026 (SD/MI), 4 Unsur Wajib & Identitas Pengembang',
    accent: [16, 185, 129],
    intro:
      'Halaman utama dirancang khusus untuk Kategori 1 SD/MI pada Edutransform Teaching Competition 2026 (Bupin Event) dengan fokus TP 1: Berpikir Komputasional & Algoritma.',
    items: [
      {
        title: 'Kombinasi MPI, Game Edukasi & Simulasi 3D Mandiri',
        desc: 'Menyatukan materi konsep interaktif, simulasi flowchart sehari-hari, arena robot 3D dek pesawat luar angkasa, dan editor balok visual dalam satu aplikasi tanpa tautan eksternal.',
      },
      {
        title: 'Memuat Lengkap 4 Unsur Wajib Media Pembelajaran',
        desc: `Menghadirkan ${FASE_C_LEVELS_COUNT} misi terfokus TP 1 (Konsep Dasar: Dekomposisi, Pengenalan Pola, Abstraksi serta Algoritma & Flowchart) lengkap dengan Rancangan Implementasi Kelas.`,
      },
      {
        title: 'Profil Pengembang Resmi & Pelacakan Orisinalitas Karya',
        desc: `Dilengkapi kartu identitas pengembang resmi (${OFFICIAL_DEVELOPER_PROFILE.fullName}, ID Karya ${OFFICIAL_DEVELOPER_PROFILE.registryId}), sidik jari SHA-256, pencatatan verifikasi kelas, serta unduhan PDF bukti orisinalitas.`,
      },
      {
        title: 'Strip Telemetri Pilot, Bahasa Ganda (ID/EN) & Mode Offline PWA',
        desc: 'Menampilkan Level Pilot, pangkat, XP, bintang, streak kemenangan, Target Harian siap klaim, serta dukungan tombol ganti bahasa ID/EN dan instalasi aplikasi offline (PWA).',
      },
    ],
  },
  {
    number: '02',
    title: `Fokus Kurikulum TP 1: Berpikir Komputasional & Algoritma (${FASE_C_LEVELS_COUNT} Misi)`,
    accent: [6, 182, 212],
    intro:
      `Seluruh ${FASE_C_LEVELS_COUNT} misi dirancang bertahap untuk menguasai dua sub-materi inti TP 1 beserta alur aktivitas kelas:`,
    items: [
      {
        title: 'Sub-Materi 1A (15 Misi) · Konsep Dasar (Dekomposisi, Pengenalan Pola & Abstraksi)',
        desc: 'Memecah masalah kompleks menjadi bagian kecil memakai Fungsi F1/F2 (dekomposisi), menemukan pola langkah berulang dengan blok Loop (pengenalan pola), dan menyaring inti rute penting memakai Daftar Rute (abstraksi).',
      },
      {
        title: 'Sub-Materi 1B (15 Misi) · Algoritma & Flowchart (Diagram Alir)',
        desc: 'Menyusun urutan langkah instruksi yang jelas, logis, dan berurutan agar komputer/Odibot menjalankan tugas tepat harapan, serta membacanya melalui simbol Oval, Proses, Belah Ketupat, dan Panah Alir.',
      },
    ],
  },
  {
    number: '03',
    title: 'Arena 3D/2D Isometrik, Model Robot Ekspresif & Efek Visual',
    accent: [59, 130, 246],
    items: [
      {
        title: 'Kamera 3D Isometrik, Mode 2D Datar & Ikuti Robot',
        desc: 'Arena dapat dilihat dalam perspektif 3D maupun 2D, diputar sudut pandangnya, diperbesar/perkecil (zoom), digeser bebas, dan mengikuti gerak robot pada peta luas.',
      },
      {
        title: 'Model Robot 3D Ekspresif, Jejak Modern & Laser Akurat',
        desc: 'Robot 3D menampilkan ekspresi mata dan wajah dinamis (idle, happy, excited, celebrating, shocked, moving, thinking), jejak langkah modern transparan, serta berkas laser saklar yang mengarah tepat.',
      },
      {
        title: 'Ragam Ubin & Kemudi Manual / Pintasan Keyboard',
        desc: 'Mencakup Ubin Datar, Tebing (+1m/+2m), Kristal, Terminal Emas, Saklar & Laser Merah, Sensor Biru & Kuning, Peti, Charger, Portal Kuantum, plus D-Pad dan pintasan keyboard (WASD/Panah, J, E, F, Spasi, R).',
      },
    ],
  },
  {
    number: '04',
    title: 'Workspace Balok Visual & Penerjemah Python Real-Time',
    accent: [168, 85, 247],
    items: [
      {
        title: 'Palet 16 Balok Perintah Terkategori',
        desc: 'Kategori Gerak (Maju, Kiri/Kanan, Lompat, Ambil Kristal, Saklar Laser), Loop (Ulangi/For, Selama/While), Variabel & Data (Atur/Ubah Variabel, Baca List Rute), Logika (Cek Warna, Halangan, Jika Nilai + Else), serta Fungsi F1() & F2().',
      },
      {
        title: 'Editor Susunan Kode Fleksibel, Logika Gabungan & Tab F1/F2',
        desc: 'Mendukung penyisipan balok ke dalam blok bersarang (Loop/If/Else), negasi (TIDAK), kondisi ganda (AND/OR), seret-urut (drag & drop), duplikat, Undo/Redo, serta tab terpisah Program Utama, F1, dan F2.',
      },
      {
        title: 'Tab Flowchart Live & Editor Kode Python 3 Dua Arah',
        desc: 'Tab Flowchart menampilkan diagram alir dari susunan balok secara langsung, sementara tab Python 3 mendukung penerjemahan real-time sekaligus pengeditan kode Python untuk diterapkan atau dijalankan kembali menjadi balok.',
      },
    ],
  },
  {
    number: '05',
    title: 'Inspektor Memori RAM, Penelusuran Trace, Breakpoint & Bantuan Belajar',
    accent: [245, 158, 11],
    items: [
      {
        title: 'Eksekusi 1 Langkah Maju/Mundur, Breakpoint & Auto-Run',
        desc: 'Siswa dapat mengeksekusi instruksi maju atau mundur per langkah (tombol 1 Langkah / pintasan . dan ,), memasang Breakpoint (titik henti merah) pada balok tertentu, atau menyalakan mode Auto-Run.',
      },
      {
        title: 'Inspektor Memori RAM, Tabel Trace & Terminal Log',
        desc: 'Menampilkan sisa baterai, jumlah kristal, koordinat (X, Y), arah hadap, nilai variabel, isi Daftar Rute, riwayat langkah pada Tabel Trace, serta catatan sistem di Terminal.',
      },
      {
        title: 'Sistem Penilaian Efisiensi 1–3 Bintang & Target Bonus',
        desc: 'Menilai efisiensi jumlah balok (Maks. Bintang) serta menyediakan Target Bonus opsional pada misi untuk meraih ekstra XP.',
      },
      {
        title: 'Petunjuk, Contoh Solusi, Tips Sektor, Briefing & Tur Antarmuka',
        desc: 'Tersedia Petunjuk Misi, Contoh Solusi pada level pengantar, Tips per Sektor, Briefing Misi, Tutorial Koding Interaktif, serta Tur Antarmuka.',
      },
    ],
  },
  {
    number: '06',
    title: 'Tantangan Harian & Duel Kode Teman',
    accent: [249, 115, 22],
    items: [
      {
        title: 'Misi Harian Deterministik & Pelacak Streak',
        desc: 'Menghasilkan peta tantangan unik setiap hari yang sama untuk semua pengguna dan terjamin selalu dapat diselesaikan, lengkap dengan penghitung streak harian.',
      },
      {
        title: 'Duel Kode Teman (Peer Challenge)',
        desc: 'Siswa dapat membuat tautan/kode tantangan dari misi yang dituntaskan untuk menantang teman mengalahkan jumlah balok dan perolehan bintangnya.',
      },
    ],
  },
  {
    number: '07',
    title: 'Kuis Konsep TP 1 & Arena Kuis Live Real-Time',
    accent: [244, 63, 94],
    items: [
      {
        title: 'Kuis Konsep Formatif per Sub-Materi',
        desc: 'Bank soal pilihan ganda untuk menguji pemahaman Konsep Dasar (Dekomposisi, Pola, Abstraksi) serta Algoritma & Flowchart, lengkap dengan pembahasan langsung dan penyimpanan skor terbaik.',
      },
      {
        title: 'Kuis Live Serentak Berbasis PIN (Host & Peserta)',
        desc: 'Fitur kuis kelas real-time melalui Firebase Firestore: guru membuat ruang dengan PIN 6 digit dan memilih paket soal (per sektor atau campuran), siswa bergabung dari perangkat masing-masing.',
      },
      {
        title: 'Timer Soal, Skor Kecepatan, Streak & Podium Juara',
        desc: 'Setiap pertanyaan memiliki hitung mundur waktu, poin otomatis berbasis kecepatan + bonus streak, grafik batang distribusi jawaban A/B/C/D real-time, Podium Juara 1–2–3, dan ekspor hasil CSV.',
      },
    ],
  },
  {
    number: '08',
    title: 'Studio Sandbox & Hub Komunitas',
    accent: [234, 179, 8],
    items: [
      {
        title: 'Desainer Peta Kustom (4×4 hingga 6×6)',
        desc: 'Siswa maupun guru dapat merancang misi sendiri menggunakan kuas Ubin Datar, Tebing, Kristal, Peti, Portal, Charger, Sensor Warna, serta menautkan Saklar dengan Gerbang Laser.',
      },
      {
        title: 'Simpan Lokal, Kode Berbagi & Galeri Komunitas',
        desc: 'Peta kustom dapat disimpan di perangkat, dibagikan lewat kode teks (Share Code), atau dipublikasikan ke Galeri Komunitas agar bisa dimainkan dan disukai (Like) pengguna lain.',
      },
    ],
  },
  {
    number: '09',
    title: 'Kurikulum TP 1 & Mode Kelas Guru',
    accent: [16, 185, 129],
    items: [
      {
        title: 'Pemetaan 2 Sub-Materi TP 1 (ATP-C.1 & ATP-C.2)',
        desc: `Menghubungkan ${FASE_C_LEVELS_COUNT} misi terfokus ke Konsep Dasar (Dekomposisi, Pengenalan Pola, Abstraksi) dan Algoritma & Flowchart beserta Rancangan Implementasi Kelas (Unplugged-to-Plugged).`,
      },
      {
        title: 'Mode Kelas Live Guru–Siswa',
        desc: 'Guru dapat membuat Ruang Kelas dengan kode unik dan paket target ATP tertentu. Siswa bergabung memakai kode ruang sehingga progres misi, bintang, dan nilai kuis terpantau live.',
      },
      {
        title: 'Sertifikat PNG, Kartu Kemenangan, Rapor Siswa & Rekap Kelas CSV',
        desc: 'Mendukung unduhan Sertifikat PNG beresolusi cetak (1400×980px), cetak rapor kompetensi siswa, kartu berbagi kemenangan, serta ekspor rekap seluruh kelas format CSV/HTML.',
      },
    ],
  },
  {
    number: '10',
    title: 'Gamifikasi Lengkap, Bengkel Kostum & Toko Aksesori',
    accent: [245, 158, 11],
    items: [
      {
        title: '8 Kostum Bentuk Robot 3D Unik',
        desc: 'Bintang misi membuka 8 bentuk robot 3D: Odibot Aero-3D (0★), Mochi Neko-Bot (3★), DJ Mochi Beat (5★), Dino Cub-Bot (10★), Sakura Bunny Jet (15★), Kelinci Kosmik (20★), Keropi Explorer (25★), dan Pangeran Bintang (40★).',
      },
      {
        title: 'Toko Aksesori 14 Item (Kepala, Sayap/Jejak & Pendamping)',
        desc: 'Bintang dapat dibelanjakan untuk 6 aksesori kepala (Topi Baling-Baling, Holo-Neko, Topi Penyihir, Mahkota Emas, Tanduk Mecha, Halo Kuantum), 4 efek sayap/jejak, dan 4 pendamping/aura (Kucing Mini, Starbot Drone, Aura Galaksi, Perisai Prisma).',
      },
      {
        title: `Level Pilot XP, 6 Pangkat, 3 Target Harian, ${ACHIEVEMENT_BADGES.length} Lencana & Leaderboard`,
        desc: `Sistem Level Pilot & XP dengan 6 pangkat, Kombo Kemenangan (Win Streak), 3 Target Harian berhadiah XP/Bintang, ${ACHIEVEMENT_BADGES.length} lencana otomatis TP 1, dan Papan Peringkat online.`,
      },
    ],
  },
  {
    number: '11',
    title: 'Sinkronisasi Cloud, Audio BGM Jernih, Aksesibilitas & PWA Offline',
    accent: [56, 189, 248],
    items: [
      {
        title: 'Sinkronisasi Google Cloud, Firebase & Kode Cadangan Offline',
        desc: 'Masuk dengan akun Google untuk mencadangkan progres level, bintang, kostum, aksesori toko, XP, lencana, dan skor kuis lintas perangkat, atau gunakan fitur Ekspor/Impor Kode Cadangan secara offline.',
      },
      {
        title: 'Audio Adaptif & Musik Latar (BGM) Multi-Gaya Bebas Distorsi',
        desc: 'Musik latar procedural 3 gaya (Ceria, Arcade, Santai) untuk tiap adegan dengan harmoni konsonan, filter hangat, dan kompresor pelindung suara agar bersih tanpa suara aneh, plus pengaturan volume SFX & BGM.',
      },
      {
        title: 'Aksesibilitas Inklusif & Aplikasi Siap Offline (PWA)',
        desc: 'Pilihan ukuran teks Normal/Besar, Reduced Motion, Mode Ramah Buta Warna (Dual-Coding), Pembaca Teks Suara (TTS), bahasa ID/EN, dan dukungan instalasi offline PWA.',
      },
    ],
  },
];

function drawPageFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(16, pageHeight - 14, pageWidth - 16, pageHeight - 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Odibot Adventure SD Fase C - ${OFFICIAL_DEVELOPER_PROFILE.fullName} (${OFFICIAL_DEVELOPER_PROFILE.registryId})`,
    16,
    pageHeight - 9
  );
  doc.text(`Halaman ${pageNum} dari ${totalPages}`, pageWidth - 16, pageHeight - 9, {
    align: 'right',
  });
}

export function exportOdibotFeaturesPdf(): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  const bottomLimit = pageHeight - 20;

  let y = 14;

  // --- Cover / Header Banner ---
  doc.setFillColor(15, 23, 42); // slate-900
  doc.roundedRect(marginX, y, contentWidth, 38, 3, 3, 'F');

  // Top emerald + cyan accent stripe inside banner
  doc.setFillColor(16, 185, 129);
  doc.rect(marginX, y, contentWidth * 0.5, 2, 'F');
  doc.setFillColor(6, 182, 212);
  doc.rect(marginX + contentWidth * 0.5, y, contentWidth * 0.5, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('ODIBOT ADVENTURE', marginX + 7, y + 12);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(103, 232, 249); // cyan-300
  doc.text(
    'Dokumentasi Fitur Fokus TP 1: Berpikir Komputasional & Algoritma',
    marginX + 7,
    y + 19
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${FASE_C_LEVELS_COUNT} Misi Terfokus  |  Konsep Dasar  |  Algoritma & Flowchart  |  Kuis Live PIN  |  Sandbox`,
    marginX + 7,
    y + 27
  );
  doc.text(
    `Dicetak: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}  |  Pengembang: ${OFFICIAL_DEVELOPER_PROFILE.fullName} (${OFFICIAL_DEVELOPER_PROFILE.registryId})`,
    marginX + 7,
    y + 33
  );

  y += 45;

  // Quick Overview Box
  const overviewLines = doc.splitTextToSize(
    `Odibot Adventure memfokuskan seluruh pembelajaran pada TP 1: Berpikir Komputasional & Algoritma — mencakup Konsep Dasar (Dekomposisi, Pengenalan Pola, dan Abstraksi) serta Algoritma & Diagram Alir (Flowchart) melalui ${FASE_C_LEVELS_COUNT} misi simulasi robot pesawat luar angkasa 3D, kuis formatif, serta rancangan implementasi kelas tanpa tautan eksternal.`,
    contentWidth - 10
  );
  const overviewHeight = overviewLines.length * 4.4 + 8;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(marginX, y, contentWidth, overviewHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(overviewLines, marginX + 5, y + 6);
  y += overviewHeight + 7;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      doc.addPage();
      y = 18;
    }
  };

  for (const section of FEATURE_SECTIONS) {
    // Estimate header + at least first item so heading is never orphaned at page bottom
    const firstItem = section.items[0];
    const firstDescLines = firstItem
      ? doc.splitTextToSize(firstItem.desc, contentWidth - 8)
      : [];
    const introLines = section.intro
      ? doc.splitTextToSize(section.intro, contentWidth)
      : [];
    const minBlockHeight =
      14 +
      (introLines.length > 0 ? introLines.length * 4.3 + 3 : 0) +
      (firstItem ? 6 + firstDescLines.length * 4.2 + 4 : 0);

    ensureSpace(minBlockHeight);

    // Section Banner Heading
    doc.setFillColor(248, 250, 252);
    doc.roundedRect(marginX, y, contentWidth, 9.5, 1.5, 1.5, 'F');
    doc.setFillColor(section.accent[0], section.accent[1], section.accent[2]);
    doc.rect(marginX, y, 2.5, 9.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(`${section.number}.  ${section.title}`, marginX + 6, y + 6.4);
    y += 12.5;

    if (introLines.length > 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.8);
      doc.setTextColor(71, 85, 105);
      doc.text(introLines, marginX + 1, y);
      y += introLines.length * 4.3 + 2.5;
    }

    for (const item of section.items) {
      const descLines = doc.splitTextToSize(item.desc, contentWidth - 8);
      const itemHeight = 5.2 + descLines.length * 4.2 + 2.8;
      ensureSpace(itemHeight);

      // Small colored bullet square
      doc.setFillColor(section.accent[0], section.accent[1], section.accent[2]);
      doc.circle(marginX + 2.5, y - 1.1, 1.1, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.4);
      doc.setTextColor(15, 23, 42);
      doc.text(item.title, marginX + 6.5, y);
      y += 4.6;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      doc.setTextColor(51, 65, 85);
      doc.text(descLines, marginX + 6.5, y);
      y += descLines.length * 4.2 + 2.8;
    }

    y += 3.5;
  }

  // Add page numbers & footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawPageFooter(doc, p, totalPages);
  }

  doc.save('Panduan-Lengkap-Fitur-Odibot-Adventure.pdf');
}
