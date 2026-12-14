export interface QuizQuestion {
  id: string;
  prompt: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ConceptQuiz {
  id: string;
  zoneId: string;
  title: string;
  subtitle: string;
  fase: 'FASE_C' | 'FASE_D' | 'FASE_E';
  questions: QuizQuestion[];
}

export const CONCEPT_QUIZZES: ConceptQuiz[] = [
  {
    id: 'quiz-zone-2',
    zoneId: 'zone-2',
    title: 'Kuis Konsep Dasar: Dekomposisi, Pengenalan Pola & Abstraksi',
    subtitle: 'Uji pemahaman cara memecahkan masalah sehari-hari secara sistematis.',
    fase: 'FASE_C',
    questions: [
      {
        id: 'q1a-1',
        prompt: 'Saat diminta membersihkan seluruh rumah, Rina membaginya menjadi tugas kecil: menyapu ruang tamu, merapikan kamar tidur, dan mencuci piring. Teknik berpikir komputasional apa yang digunakan Rina?',
        options: [
          'Dekomposisi (memecah masalah besar menjadi bagian-bagian kecil)',
          'Penghapusan data secara acak',
          'Mengubah bentuk layar komputer',
          'Mengulang satu gerakan tanpa berhenti',
        ],
        correctIndex: 0,
        explanation: 'Dekomposisi adalah cara memecah masalah besar atau kompleks menjadi sub-tugas yang lebih kecil sehingga mudah dikerjakan.',
      },
      {
        id: 'q1a-2',
        prompt: 'Di lintasan Odibot terdapat 3 anak tangga yang bentuk langkahnya sama persis (Lompat -> Ambil Kristal -> Maju). Mengenali kesamaan ini lalu meringkasnya memakai blok Ulangi (3×) merupakan contoh dari...',
        options: [
          'Kesalahan urutan langkah',
          'Pengenalan Pola (Pattern Recognition)',
          'Menghapus seluruh perintah',
          'Mengabaikan posisi tujuan',
        ],
        correctIndex: 1,
        explanation: 'Pengenalan Pola membantu kita menemukan bagian langkah yang sama dan berulang agar solusi menjadi jauh lebih singkat dan rapi.',
      },
      {
        id: 'q1a-3',
        prompt: 'Saat membuat daftar barang wajib untuk berkemah, Dani hanya mencatat tenda, senter, dan botol minum, serta mengabaikan warna baju cadangan atau merek tas. Proses menyaring hal paling inti ini disebut...',
        options: [
          'Abstraksi (fokus pada informasi inti yang paling relevan)',
          'Pengulangan tanpa batas',
          'Percabangan dua arah',
          'Mengacak urutan kegiatan',
        ],
        correctIndex: 0,
        explanation: 'Abstraksi adalah menyaring detail yang tidak penting agar kita dapat berfokus pada informasi inti yang dibutuhkan untuk menyelesaikan masalah.',
      },
      {
        id: 'q1a-4',
        prompt: 'Pada Odibot, kita memisahkan paket langkah "Lompat -> Ambil Kristal -> Lompat" ke dalam tab Fungsi F1() agar bisa dipanggil berkali-kali dari Program Utama. Langkah ini mempraktikkan konsep...',
        options: [
          'Dekomposisi menjadi sub-tugas modular',
          'Mengisi daya baterai secara manual',
          'Mematikan seluruh sensor robot',
          'Menukar arah panah ke belakang',
        ],
        correctIndex: 0,
        explanation: 'Memecah lintasan besar menjadi paket sub-tugas di Fungsi F1/F2 adalah penerapan langsung dekomposisi agar kode terstruktur rapi.',
      },
      {
        id: 'q1a-5',
        prompt: 'Diberikan daftar_rute = ["MAJU", "KANAN", "LOMPAT", "AMBIL"]. Jika komputer mulai menghitung urutan dari indeks 0, perintah pada urutan ke-2 adalah...',
        codeSnippet: 'daftar_rute = ["MAJU", "KANAN", "LOMPAT", "AMBIL"]',
        options: ['"MAJU"', '"KANAN"', '"LOMPAT"', '"AMBIL"'],
        correctIndex: 2,
        explanation: 'Abstraksi rute dapat disimpan dalam Daftar Langkah: indeks 0 = "MAJU", indeks 1 = "KANAN", dan indeks 2 = "LOMPAT".',
      },
    ],
  },
  {
    id: 'quiz-zone-1',
    zoneId: 'zone-1',
    title: 'Kuis Algoritma & Flowchart (Diagram Alir)',
    subtitle: 'Uji pemahaman urutan instruksi yang jelas, berurutan, serta simbol diagram alir.',
    fase: 'FASE_C',
    questions: [
      {
        id: 'q1b-1',
        prompt: 'Apa pengertian algoritma yang paling tepat agar komputer dapat menjalankan tugas sesuai harapan?',
        options: [
          'Urutan langkah-langkah instruksi yang jelas, logis, dan berurutan',
          'Kumpulan gambar hiasan tanpa arah',
          'Daftar perintah acak yang dijalankan sesuka hati',
          'Nama komponen perangkat keras di dalam komputer',
        ],
        correctIndex: 0,
        explanation: 'Algoritma harus tersusun dalam urutan langkah yang jelas dan berurutan dari awal hingga akhir agar komputer mengeksekusi tugas dengan benar.',
      },
      {
        id: 'q1b-2',
        prompt: 'Pada diagram alir (flowchart), simbol berbentuk OVAL (terminator) digunakan untuk menandai...',
        options: [
          'Langkah proses atau aksi yang sedang dikerjakan',
          'Titik Mulai (Start) dan Selesai (End)',
          'Pertanyaan keputusan Ya atau Tidak',
          'Batas maksimal baterai robot',
        ],
        correctIndex: 1,
        explanation: 'Simbol Oval (Terminator) selalu dipakai di bagian awal (Mulai) dan bagian akhir (Selesai) pada sebuah diagram alir.',
      },
      {
        id: 'q1b-3',
        prompt: 'Dalam flowchart "Menyeberang Jalan di Zebra Cross", simbol apa yang digunakan untuk pertanyaan "Apakah jalan sudah aman/sepi?" dengan cabang Ya dan Tidak?',
        options: [
          'Persegi Panjang (Proses)',
          'Oval (Terminator)',
          'Belah Ketupat (Keputusan / Decision)',
          'Garis Lurus Tanpa Panah',
        ],
        correctIndex: 2,
        explanation: 'Simbol Belah Ketupat (Decision) digunakan untuk kondisi pertanyaan yang bercabang menjadi dua pilihan alur: Ya dan Tidak.',
      },
      {
        id: 'q1b-4',
        prompt: 'Simbol PERSEGI PANJANG pada diagram alir (flowchart) melambangkan...',
        options: [
          'Satu langkah proses atau instruksi aksi nyata (misal: Maju, Ambil Kristal, Cuci Tangan)',
          'Akhir dari seluruh program',
          'Arah gerak garis alur',
          'Hiasan bingkai poster',
        ],
        correctIndex: 0,
        explanation: 'Persegi Panjang (Process) menunjukkan langkah instruksi atau tindakan nyata yang dikerjakan secara berurutan.',
      },
      {
        id: 'q1b-5',
        prompt: 'Apa akibatnya jika instruksi robot.ambil_kristal() diletakkan SEBELUM robot.maju() menuju petak kristal?',
        codeSnippet: 'robot.ambil_kristal()  # Salah urutan!\nrobot.maju()',
        options: [
          'Kristal tetap otomatis terambil dari jauh',
          'Komputer mengabaikan seluruh baris kode',
          'Kristal gagal diambil karena urutan langkahnya tertukar sebelum tiba di petak kristal',
          'Robot melompati seluruh rintangan',
        ],
        correctIndex: 2,
        explanation: 'Komputer menjalankan algoritma secara berurutan mengikuti arah panah flowchart. Robot wajib maju ke petak kristal lebih dulu sebelum mengambilnya.',
      },
    ],
  },
];

export function getQuizForZone(zoneId: string): ConceptQuiz | undefined {
  if (zoneId === 'zone-3' || zoneId === 'zone-4') {
    return CONCEPT_QUIZZES.find((q) => q.id === 'quiz-zone-2');
  }
  return CONCEPT_QUIZZES.find((q) => q.zoneId === zoneId);
}

export function getQuizById(quizId: string): ConceptQuiz | undefined {
  return CONCEPT_QUIZZES.find((q) => q.id === quizId);
}
