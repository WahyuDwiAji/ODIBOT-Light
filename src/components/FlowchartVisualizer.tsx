import React, { useMemo, useState } from 'react';
import { BlockCommand } from '../types/game';
import { sounds } from '../utils/audio';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  GitBranch,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  AlertCircle,
} from 'lucide-react';

// ============================================================================
// 1. LIVE BLOCK-TO-FLOWCHART VISUALIZER (USED IN BLOCK WORKSPACE)
// ============================================================================

interface LiveBlocksFlowchartProps {
  blocks: BlockCommand[];
  tabName: 'MAIN' | 'F1' | 'F2';
  activeExecutingBlockId?: string;
  errorBlockId?: string | null;
  isEn?: boolean;
  onSelectBlockInEditor?: (blockId: string) => void;
  onSwitchToBlocks?: () => void;
}

function getBlockFlowLabel(block: BlockCommand, isEn: boolean): string {
  switch (block.type) {
    case 'MOVE_FORWARD':
      return isEn ? 'Move 1 Tile Forward' : 'Maju 1 Petak';
    case 'TURN_LEFT':
      return isEn ? 'Turn Left 90°' : 'Putar Kiri 90°';
    case 'TURN_RIGHT':
      return isEn ? 'Turn Right 90°' : 'Putar Kanan 90°';
    case 'JUMP':
      return isEn ? 'Jump Platform' : 'Lompat Tebing';
    case 'COLLECT':
      return isEn ? 'Collect Crystal' : 'Ambil Kristal';
    case 'TOGGLE_SWITCH':
      return isEn ? 'Press Laser Switch' : 'Tekan Saklar Laser';
    case 'SET_VAR':
      return `${block.varName || 'baterai'} = ${block.varValue ?? 5}`;
    case 'CHANGE_VAR': {
      const delta = block.varDelta ?? 1;
      return `${block.varName || 'baterai'} ${delta >= 0 ? `+ ${delta}` : `- ${Math.abs(delta)}`}`;
    }
    case 'READ_LIST':
      return isEn
        ? `Run List: ${block.listName || 'daftar_rute'}`
        : `Jalankan Daftar: ${block.listName || 'daftar_rute'}`;
    case 'CALL_F1':
      return isEn ? 'Run Sub-Process F1()' : 'Jalankan Sub-Proses F1()';
    case 'CALL_F2':
      return isEn ? 'Run Sub-Process F2()' : 'Jalankan Sub-Proses F2()';
    case 'REPEAT':
      return isEn
        ? `Repeat ${block.repeatCount ?? 2}× done?`
        : `Sudah ulang ${block.repeatCount ?? 2}×?`;
    case 'WHILE_VAR':
      return `${block.varName || 'baterai'} ${block.varOperator || '>'} ${block.varValue ?? 0}?`;
    case 'IF_COLOR': {
      const target = block.conditionColor === 'YELLOW' ? (isEn ? 'Yellow' : 'Kuning') : isEn ? 'Blue' : 'Biru';
      const prefix = block.negateCondition ? (isEn ? 'NOT ' : 'BUKAN ') : '';
      return isEn ? `${prefix}Tile is ${target}?` : `Ubin ${prefix}${target}?`;
    }
    case 'IF_OBSTACLE':
      return block.negateCondition
        ? isEn
          ? 'Path is clear ahead?'
          : 'Jalan depan aman?'
        : isEn
        ? 'Obstacle ahead?'
        : 'Ada halangan di depan?';
    case 'IF_VAR':
      return `${block.varName || 'baterai'} ${block.varOperator || '>'} ${block.varValue ?? 2}?`;
    default:
      return String(block.type);
  }
}

function FlowArrowDown({ label }: { label?: string }) {
  return (
    <div className="flex flex-col items-center my-0.5 select-none" aria-hidden="true">
      <div className="w-0.5 h-3.5 bg-cyan-500/65" />
      {label && (
        <span className="text-[10px] font-bold text-cyan-200 bg-slate-900 px-1.5 py-0.5 rounded border border-cyan-500/35 my-0.5">
          {label}
        </span>
      )}
      <div className="w-0 h-0 border-l-[5px] border-r-[5px] border-t-[6px] border-l-transparent border-r-transparent border-t-cyan-400" />
    </div>
  );
}

function DiamondDecisionNode({
  label,
  isActive,
  isError,
  onClick,
  kindTag,
}: {
  label: string;
  isActive: boolean;
  isError: boolean;
  onClick?: () => void;
  kindTag: string;
}) {
  const strokeColor = isError
    ? '#F43F5E'
    : isActive
    ? '#34D399'
    : '#F59E0B';
  const fillColor = isError
    ? 'rgba(136, 19, 55, 0.55)'
    : isActive
    ? 'rgba(6, 78, 59, 0.65)'
    : 'rgba(120, 53, 15, 0.38)';

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex flex-col items-center justify-center focus:outline-none cursor-pointer"
      title={`${kindTag}: Klik untuk melihat di editor balok`}
    >
      <div className="relative w-[228px] sm:w-[252px] h-[74px] flex items-center justify-center">
        <svg
          viewBox="0 0 240 76"
          className="absolute inset-0 w-full h-full drop-shadow-sm transition-transform group-hover:scale-[1.02]"
          aria-hidden="true"
        >
          <polygon
            points="120,3 236,38 120,73 4,38"
            fill={fillColor}
            stroke={strokeColor}
            strokeWidth={isActive || isError ? '2.5' : '1.8'}
          />
        </svg>
        <div className="relative z-10 px-8 text-center">
          <div className="text-[9px] font-mono font-bold text-amber-300/90 leading-none mb-0.5">
            {kindTag}
          </div>
          <div className="text-[11px] font-bold text-white leading-tight line-clamp-2">
            {label}
          </div>
        </div>
      </div>
    </button>
  );
}

const FlowNodeList: React.FC<{
  nodes: BlockCommand[];
  activeExecutingBlockId?: string;
  errorBlockId?: string | null;
  isEn: boolean;
  onSelectBlockInEditor?: (blockId: string) => void;
  depth?: number;
}> = ({
  nodes,
  activeExecutingBlockId,
  errorBlockId,
  isEn,
  onSelectBlockInEditor,
  depth = 0,
}) => {
  return (
    <div className="flex flex-col items-center w-full">
      {nodes.map((node, idx) => {
        const isActive = activeExecutingBlockId === node.id;
        const isError = errorBlockId === node.id;
        const label = getBlockFlowLabel(node, isEn);

        const isDecision =
          node.type === 'IF_COLOR' ||
          node.type === 'IF_OBSTACLE' ||
          node.type === 'IF_VAR';
        const isLoop = node.type === 'REPEAT' || node.type === 'WHILE_VAR';
        const isSubProcess = node.type === 'CALL_F1' || node.type === 'CALL_F2';

        return (
          <React.Fragment key={node.id}>
            {idx > 0 && <FlowArrowDown />}

            {isDecision ? (
              <div className="flex flex-col items-center w-full max-w-md">
                <DiamondDecisionNode
                  label={label}
                  isActive={isActive}
                  isError={isError}
                  kindTag={isEn ? 'Decision' : 'Keputusan'}
                  onClick={() => onSelectBlockInEditor?.(node.id)}
                />

                {/* Branch Container: YA / TIDAK */}
                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1.5 p-2 rounded-xl border border-amber-500/30 bg-slate-950/60">
                  <div className="flex flex-col items-center p-2 rounded-lg bg-emerald-950/25 border border-emerald-500/30">
                    <span className="text-[10px] font-bold text-emerald-300 mb-1">
                      {isEn ? 'YES (True)' : 'YA (Terpenuhi)'}
                    </span>
                    {node.children && node.children.length > 0 ? (
                      <FlowNodeList
                        nodes={node.children}
                        activeExecutingBlockId={activeExecutingBlockId}
                        errorBlockId={errorBlockId}
                        isEn={isEn}
                        onSelectBlockInEditor={onSelectBlockInEditor}
                        depth={depth + 1}
                      />
                    ) : (
                      <div className="px-2.5 py-1.5 rounded border border-dashed border-slate-700 text-[10px] text-slate-400">
                        {isEn ? 'Empty branch' : 'Belum ada langkah'}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-center p-2 rounded-lg bg-slate-900/60 border border-slate-700/70">
                    <span className="text-[10px] font-bold text-slate-300 mb-1">
                      {isEn ? 'NO (False)' : 'TIDAK (Lewati/Else)'}
                    </span>
                    {node.elseChildren && node.elseChildren.length > 0 ? (
                      <FlowNodeList
                        nodes={node.elseChildren}
                        activeExecutingBlockId={activeExecutingBlockId}
                        errorBlockId={errorBlockId}
                        isEn={isEn}
                        onSelectBlockInEditor={onSelectBlockInEditor}
                        depth={depth + 1}
                      />
                    ) : (
                      <div className="px-2.5 py-1.5 rounded border border-dashed border-slate-700 text-[10px] text-slate-400">
                        {isEn ? 'Continue next step' : 'Lanjut ke langkah berikutnya'}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : isLoop ? (
              <div className="flex flex-col items-center w-full max-w-md">
                <DiamondDecisionNode
                  label={label}
                  isActive={isActive}
                  isError={isError}
                  kindTag={isEn ? 'Loop Check' : 'Cek Perulangan'}
                  onClick={() => onSelectBlockInEditor?.(node.id)}
                />
                <div className="w-full mt-1.5 p-2.5 rounded-xl border border-purple-500/40 bg-purple-950/20 flex flex-col items-center">
                  <div className="w-full flex items-center justify-between text-[10px] font-semibold mb-1.5">
                    <span className="text-purple-200">
                      {isEn ? 'NO → Run repeated steps:' : 'BELUM → Jalankan isi loop:'}
                    </span>
                    <span className="text-cyan-300 font-mono">
                      {isEn ? '↻ Loop back up' : '↻ Panah kembali ke atas'}
                    </span>
                  </div>
                  {node.children && node.children.length > 0 ? (
                    <FlowNodeList
                      nodes={node.children}
                      activeExecutingBlockId={activeExecutingBlockId}
                      errorBlockId={errorBlockId}
                      isEn={isEn}
                      onSelectBlockInEditor={onSelectBlockInEditor}
                      depth={depth + 1}
                    />
                  ) : (
                    <div className="px-3 py-1.5 rounded border border-dashed border-purple-500/40 text-[11px] text-purple-200/80">
                      {isEn ? 'Empty loop body' : 'Isi perulangan masih kosong'}
                    </div>
                  )}
                </div>
                <div className="text-[10px] font-bold text-emerald-300 mt-1">
                  {isEn ? 'YES (Finished) ↓ Continue' : 'SUDAH SELESAI ↓ Lanjut ke bawah'}
                </div>
              </div>
            ) : isSubProcess ? (
              <button
                type="button"
                onClick={() => onSelectBlockInEditor?.(node.id)}
                className={`relative min-w-[196px] max-w-[260px] px-5 py-2 rounded-md border-2 text-center transition-all cursor-pointer ${
                  isError
                    ? 'bg-rose-950/80 border-rose-400 text-rose-100'
                    : isActive
                    ? 'bg-emerald-950/90 border-emerald-400 text-white shadow-[0_0_16px_rgba(52,211,153,0.45)]'
                    : 'bg-emerald-950/45 border-emerald-500/60 hover:border-emerald-400 text-emerald-100'
                }`}
                title="Simbol Sub-Proses (Fungsi)"
              >
                <span aria-hidden="true" className="absolute inset-y-0 left-1.5 w-0.5 bg-emerald-400/50" />
                <span aria-hidden="true" className="absolute inset-y-0 right-1.5 w-0.5 bg-emerald-400/50" />
                <div className="text-[9px] font-mono text-emerald-300 leading-none mb-0.5">
                  {isEn ? 'Sub-Process' : 'Sub-Proses'}
                </div>
                <div className="text-xs font-bold leading-snug">{label}</div>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectBlockInEditor?.(node.id)}
                className={`min-w-[188px] max-w-[260px] px-4 py-2 rounded-md border text-center transition-all cursor-pointer ${
                  isError
                    ? 'bg-rose-950/85 border-rose-400 text-rose-100'
                    : isActive
                    ? 'bg-cyan-950/90 border-emerald-400 text-white shadow-[0_0_16px_rgba(34,211,238,0.45)] scale-[1.03]'
                    : 'bg-slate-900 border-sky-500/55 hover:border-cyan-400 text-slate-100'
                }`}
                title="Simbol Proses (Langkah Aksi): Klik untuk sorot di balok"
              >
                <div className="text-[9px] font-mono text-sky-300/85 leading-none mb-0.5">
                  {isEn ? 'Process' : 'Proses'}
                </div>
                <div className="text-xs font-bold leading-snug">{label}</div>
              </button>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export const LiveBlocksFlowchart: React.FC<LiveBlocksFlowchartProps> = ({
  blocks,
  tabName,
  activeExecutingBlockId,
  errorBlockId,
  isEn = false,
  onSelectBlockInEditor,
  onSwitchToBlocks,
}) => {
  const startLabel =
    tabName === 'MAIN'
      ? isEn
        ? 'Start Program'
        : 'Mulai Program'
      : isEn
      ? `Start ${tabName}()`
      : `Mulai Sub-Proses ${tabName}()`;
  const endLabel =
    tabName === 'MAIN'
      ? isEn
        ? 'Finish'
        : 'Selesai'
      : isEn
      ? `Return from ${tabName}`
      : `Kembali dari ${tabName}`;

  return (
    <div className="flex-1 flex flex-col p-3 sm:p-4 overflow-hidden bg-slate-950 min-h-0">
      {/* Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-800/90 shrink-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-300">
          <span className="font-bold text-cyan-300 font-display">
            {isEn ? 'Flowchart Symbols:' : 'Simbol Flowchart:'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-5 h-3 rounded-full border border-emerald-400 bg-emerald-950/60 inline-block" />
            <span>{isEn ? 'Oval = Start/End' : 'Oval = Mulai/Selesai'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-3 rounded-sm border border-sky-400 bg-slate-900 inline-block" />
            <span>{isEn ? 'Rectangle = Process' : 'Persegi = Proses'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rotate-45 border border-amber-400 bg-amber-950/50 inline-block" />
            <span>{isEn ? 'Diamond = Decision' : 'Belah Ketupat = Keputusan'}</span>
          </span>
        </div>

        {onSwitchToBlocks && (
          <button
            type="button"
            onClick={() => {
              sounds.playClick();
              onSwitchToBlocks();
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-cyan-300 cursor-pointer whitespace-nowrap"
          >
            {isEn ? 'Edit in Blocks' : 'Ubah di Tab Balok'}
          </button>
        )}
      </div>

      {/* Scrollable Diagram Canvas */}
      <div className="flex-1 overflow-y-auto px-2 py-3 rounded-xl bg-slate-900/55 border border-slate-800/90 flex flex-col items-center">
        {/* Oval Terminator Start */}
        <div className="px-6 py-2 rounded-full bg-emerald-950/70 border-2 border-emerald-400/80 text-emerald-100 text-xs font-bold shadow-sm text-center">
          <div className="text-[9px] font-mono text-emerald-300/90 leading-none mb-0.5">
            Terminator
          </div>
          {startLabel}
        </div>

        <FlowArrowDown />

        {blocks.length === 0 ? (
          <div className="my-2 px-5 py-4 rounded-xl border border-dashed border-slate-700 bg-slate-950/70 text-center max-w-xs space-y-1.5">
            <div className="text-xs font-bold text-slate-200">
              {isEn ? 'No process steps yet' : 'Belum ada langkah proses'}
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {isEn
                ? 'Add blocks in the Blocks tab to watch your Flowchart update automatically.'
                : 'Tambahkan balok perintah di tab Balok untuk melihat diagram Flowchart terbentuk otomatis langkah demi langkah.'}
            </p>
          </div>
        ) : (
          <FlowNodeList
            nodes={blocks}
            activeExecutingBlockId={activeExecutingBlockId}
            errorBlockId={errorBlockId}
            isEn={isEn}
            onSelectBlockInEditor={onSelectBlockInEditor}
          />
        )}

        <FlowArrowDown />

        {/* Oval Terminator End */}
        <div className="px-6 py-2 rounded-full bg-cyan-950/70 border-2 border-cyan-400/80 text-cyan-100 text-xs font-bold shadow-sm text-center">
          <div className="text-[9px] font-mono text-cyan-300/90 leading-none mb-0.5">
            Terminator
          </div>
          {endLabel}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. DAILY-LIFE FLOWCHART SIMULATOR & STEP-ORDER PUZZLE (FOR GRADE 6 CONCEPT)
// ============================================================================

interface DailyScenarioStep {
  id: string;
  shape: 'TERMINATOR' | 'PROCESS' | 'DECISION';
  label: string;
  detail: string;
  yesTargetId?: string;
  noTargetId?: string;
  nextId?: string;
}

interface DailyFlowchartScenario {
  id: string;
  title: string;
  problemQuestion: string;
  decisionPrompt: string;
  yesLabel: string;
  noLabel: string;
  steps: DailyScenarioStep[];
}

const DAILY_SCENARIOS: DailyFlowchartScenario[] = [
  {
    id: 'zebra-cross',
    title: 'Menyeberang Jalan di Zebra Cross',
    problemQuestion: 'Bagaimana urutan langkah yang aman saat ingin menyeberang jalan raya sepulang sekolah?',
    decisionPrompt: 'Apakah jalan sudah sepi & lampu penyeberang hijau?',
    yesLabel: 'Ya, aman menyeberang',
    noLabel: 'Tidak, masih ramai kendaraan',
    steps: [
      {
        id: 's1',
        shape: 'TERMINATOR',
        label: 'Mulai',
        detail: 'Titik awal algoritma: kamu berdiri hendak menyeberang di zebra cross.',
        nextId: 's2',
      },
      {
        id: 's2',
        shape: 'PROCESS',
        label: 'Berhenti di tepi trotoar & tengok kanan–kiri',
        detail: 'Langkah persiapan wajib dilakukan sebelum melangkah ke aspal jalan.',
        nextId: 's3',
      },
      {
        id: 's3',
        shape: 'DECISION',
        label: 'Apakah jalan aman & kendaraan berhenti?',
        detail: 'Simbol Belah Ketupat memeriksa kondisi nyata di jalan raya sebelum memutuskan aksi.',
        yesTargetId: 's4',
        noTargetId: 's3b',
      },
      {
        id: 's3b',
        shape: 'PROCESS',
        label: 'Tunggu dengan sabar di trotoar lalu tengok lagi',
        detail: 'Karena jawaban TIDAK, alur tidak boleh langsung menyeberang demi keselamatan.',
        nextId: 's5',
      },
      {
        id: 's4',
        shape: 'PROCESS',
        label: 'Berjalan lurus menyeberangi zebra cross',
        detail: 'Karena jawaban YA, langkah menyeberang dijalankan sampai trotoar seberang.',
        nextId: 's5',
      },
      {
        id: 's5',
        shape: 'TERMINATOR',
        label: 'Selesai',
        detail: 'Alur berakhir aman saat kondisi sudah tertangani.',
      },
    ],
  },
  {
    id: 'tas-sekolah',
    title: 'Menyiapkan Tas Sekolah Malam Hari',
    problemQuestion: 'Bagaimana langkah berurutan agar buku pelajaran dan PR besok tidak ada yang tertinggal?',
    decisionPrompt: 'Apakah besok ada tugas PR yang harus dikumpulkan?',
    yesLabel: 'Ya, ada tugas PR',
    noLabel: 'Tidak ada tugas PR',
    steps: [
      {
        id: 's1',
        shape: 'TERMINATOR',
        label: 'Mulai',
        detail: 'Siap menata tas sebelum tidur agar pagi hari tidak terburu-buru.',
        nextId: 's2',
      },
      {
        id: 's2',
        shape: 'PROCESS',
        label: 'Baca jadwal pelajaran hari esok & siapkan buku paket',
        detail: 'Memeriksa daftar pelajaran memastikan buku yang dimasukkan benar.',
        nextId: 's3',
      },
      {
        id: 's3',
        shape: 'DECISION',
        label: 'Apakah ada buku PR yang harus dibawa?',
        detail: 'Belah Ketupat mengecek syarat tambahan sebelum tas ditutup.',
        yesTargetId: 's4',
        noTargetId: 's3b',
      },
      {
        id: 's4',
        shape: 'PROCESS',
        label: 'Masukkan buku PR & kotak alat tulis ke tas',
        detail: 'Cabang YA menambahkan buku PR lebih dulu sebelum resleting ditutup.',
        nextId: 's5',
      },
      {
        id: 's3b',
        shape: 'PROCESS',
        label: 'Masukkan kotak alat tulis & tutup resleting tas',
        detail: 'Cabang TIDAK langsung merapikan kotak alat tulis dan menutup tas.',
        nextId: 's5',
      },
      {
        id: 's5',
        shape: 'TERMINATOR',
        label: 'Selesai',
        detail: 'Tas sekolah siap dipakai besok pagi tanpa ada barang tertinggal.',
      },
    ],
  },
  {
    id: 'cuci-tangan',
    title: 'Mencuci Tangan Sebelum Makan',
    problemQuestion: 'Bagaimana urutan mencuci tangan dengan sabun agar kuman benar-benar hilang?',
    decisionPrompt: 'Apakah seluruh busa sabun sudah dibilas bersih?',
    yesLabel: 'Ya, sudah bersih tanpa busa',
    noLabel: 'Tidak, masih tersisa busa',
    steps: [
      {
        id: 's1',
        shape: 'TERMINATOR',
        label: 'Mulai',
        detail: 'Tiba di wastafel sebelum jam makan siang.',
        nextId: 's2',
      },
      {
        id: 's2',
        shape: 'PROCESS',
        label: 'Basahi tangan dengan air & gosok sabun 20 detik',
        detail: 'Urutan memakai sabun terjadi setelah tangan dibasahi air.',
        nextId: 's3',
      },
      {
        id: 's3',
        shape: 'DECISION',
        label: 'Apakah busa sabun sudah dibilas bersih?',
        detail: 'Keputusan mengecek kebersihan bilasan sebelum mematikan keran.',
        yesTargetId: 's4',
        noTargetId: 's3b',
      },
      {
        id: 's3b',
        shape: 'PROCESS',
        label: 'Bilas kembali telapak & sela jari dengan air mengalir',
        detail: 'Cabang TIDAK memastikan tidak ada sabun tersisa di tangan.',
        nextId: 's5',
      },
      {
        id: 's4',
        shape: 'PROCESS',
        label: 'Matikan keran air & keringkan tangan dengan handuk',
        detail: 'Cabang YA menghemat air dan mengeringkan tangan sebelum makan.',
        nextId: 's5',
      },
      {
        id: 's5',
        shape: 'TERMINATOR',
        label: 'Selesai',
        detail: 'Tangan bersih dan siap makan!',
      },
    ],
  },
];

const CORRECT_TEA_STEPS = [
  { id: 'tea-1', text: 'Siapkan gelas, teh celup, dan sendok di meja' },
  { id: 'tea-2', text: 'Masukkan teh celup dan gula ke dalam gelas' },
  { id: 'tea-3', text: 'Tuangkan air hangat ke dalam gelas secukupnya' },
  { id: 'tea-4', text: 'Aduk merata sampai gula larut dan teh siap diminum' },
];

export const DailyProblemFlowchartSimulator: React.FC = () => {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [branchChoice, setBranchChoice] = useState<'YES' | 'NO'>('YES');
  const [tracePos, setTracePos] = useState<number>(0);

  // Interactive step ordering exercise state (scrambled initial order)
  const [orderList, setOrderList] = useState([
    CORRECT_TEA_STEPS[2],
    CORRECT_TEA_STEPS[0],
    CORRECT_TEA_STEPS[3],
    CORRECT_TEA_STEPS[1],
  ]);
  const [orderCheckResult, setOrderCheckResult] = useState<'IDLE' | 'PASS' | 'RETRY'>('IDLE');

  const scenario = DAILY_SCENARIOS[scenarioIdx];

  const activePathIds = useMemo(() => {
    const start = scenario.steps[0];
    const prep = scenario.steps[1];
    const dec = scenario.steps[2];
    const branchNode = branchChoice === 'YES' ? dec.yesTargetId : dec.noTargetId;
    const end = scenario.steps[scenario.steps.length - 1];
    return [start.id, prep.id, dec.id, branchNode || '', end.id].filter(Boolean);
  }, [scenario, branchChoice]);

  const currentHighlightedId = activePathIds[tracePos] || activePathIds[0];
  const currentHighlightedStep =
    scenario.steps.find((s) => s.id === currentHighlightedId) || scenario.steps[0];

  const moveOrderItem = (index: number, dir: -1 | 1) => {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= orderList.length) return;
    sounds.playClick();
    const copy = [...orderList];
    const temp = copy[index];
    copy[index] = copy[nextIdx];
    copy[nextIdx] = temp;
    setOrderList(copy);
    setOrderCheckResult('IDLE');
  };

  const handleCheckOrder = () => {
    sounds.playClick();
    const isExact = orderList.every((item, idx) => item.id === CORRECT_TEA_STEPS[idx].id);
    setOrderCheckResult(isExact ? 'PASS' : 'RETRY');
  };

  return (
    <div className="space-y-4">
      {/* 1. 4 Simbol Utama Flowchart Kelas 6 */}
      <div className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 space-y-2.5">
        <div className="text-xs font-bold text-cyan-300 font-display">
          Mengenal 4 Simbol Dasar Flowchart (Diagram Alir)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center gap-3">
            <div className="w-16 h-8 rounded-full border-2 border-emerald-400 bg-emerald-950/50 flex items-center justify-center text-[10px] font-bold text-emerald-200 shrink-0">
              Mulai
            </div>
            <div>
              <div className="font-bold text-white">1. Terminator (Oval)</div>
              <p className="text-[11px] text-slate-300 leading-snug">
                Menandai titik awal (<strong>Mulai</strong>) dan akhir (<strong>Selesai</strong>).
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center gap-3">
            <div className="w-16 h-8 rounded-md border-2 border-sky-400 bg-sky-950/40 flex items-center justify-center text-[10px] font-bold text-sky-200 shrink-0">
              Proses
            </div>
            <div>
              <div className="font-bold text-white">2. Proses (Persegi Panjang)</div>
              <p className="text-[11px] text-slate-300 leading-snug">
                Menuliskan langkah tindakan nyata secara jelas (misal: Tuang air, Maju 1 petak).
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center gap-3">
            <div className="w-16 h-10 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 64 40" className="w-16 h-10" aria-hidden="true">
                <polygon
                  points="32,2 62,20 32,38 2,20"
                  fill="rgba(120,53,15,0.45)"
                  stroke="#F59E0B"
                  strokeWidth="2"
                />
                <text x="32" y="23" textAnchor="middle" fill="#FDE68A" fontSize="9" fontWeight="bold">
                  Ya/Tdk
                </text>
              </svg>
            </div>
            <div>
              <div className="font-bold text-white">3. Keputusan (Belah Ketupat)</div>
              <p className="text-[11px] text-slate-300 leading-snug">
                Pertanyaan syarat dengan tepat 2 pilihan jalur: <strong>Ya</strong> atau <strong>Tidak</strong>.
              </p>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-center gap-3">
            <div className="w-16 h-8 flex items-center justify-center shrink-0">
              <div className="flex items-center">
                <div className="w-9 h-0.5 bg-cyan-400" />
                <div className="w-0 h-0 border-t-[5px] border-b-[5px] border-l-[7px] border-t-transparent border-b-transparent border-l-cyan-400" />
              </div>
            </div>
            <div>
              <div className="font-bold text-white">4. Panah Alir (Flowline)</div>
              <p className="text-[11px] text-slate-300 leading-snug">
                Menunjukkan urutan langkah mana yang dijalankan terlebih dahulu lalu berlanjut.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Interactive Daily-Life Flowchart Explorer */}
      <div className="p-3.5 rounded-xl bg-slate-950/85 border border-cyan-500/35 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-emerald-300 font-display flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5" />
              <span>Simulasi Flowchart Masalah Sehari-hari</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Pilih contoh masalah harian, tentukan kondisi Ya/Tidak, lalu jalankan simulasi langkah demi langkah.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setTracePos((p) => (p + 1 < activePathIds.length ? p + 1 : 0));
              }}
              className="px-3 py-1.5 min-h-[36px] rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>
                {tracePos + 1 < activePathIds.length ? 'Langkah Berikutnya' : 'Ulangi dari Mulai'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                sounds.playClick();
                setTracePos(0);
              }}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              title="Reset simulasi ke Mulai"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scenario Selector Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {DAILY_SCENARIOS.map((sc, idx) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                sounds.playClick();
                setScenarioIdx(idx);
                setTracePos(0);
              }}
              className={`px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                idx === scenarioIdx
                  ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {idx + 1}. {sc.title}
            </button>
          ))}
        </div>

        {/* Interactive Split: Flowchart Stage + Active Explanation & Condition Toggle */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          {/* Diagram */}
          <div className="lg:col-span-7 p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col items-center space-y-1">
            {(() => {
              const startStep = scenario.steps[0];
              const prepStep = scenario.steps[1];
              const decStep = scenario.steps[2];
              const yesStep = scenario.steps.find((s) => s.id === decStep.yesTargetId);
              const noStep = scenario.steps.find((s) => s.id === decStep.noTargetId);
              const endStep = scenario.steps[scenario.steps.length - 1];

              return (
                <>
                  {/* Mulai */}
                  <div
                    className={`px-5 py-1.5 rounded-full border-2 text-xs font-bold transition-all ${
                      currentHighlightedId === startStep.id
                        ? 'bg-emerald-600/35 border-emerald-300 text-white shadow-[0_0_14px_rgba(52,211,153,0.45)]'
                        : 'bg-emerald-950/45 border-emerald-500/60 text-emerald-200'
                    }`}
                  >
                    {startStep.label}
                  </div>
                  <FlowArrowDown />

                  {/* Proses 1 */}
                  <div
                    className={`w-full max-w-[260px] px-3 py-2 rounded-md border text-center text-xs font-semibold transition-all ${
                      currentHighlightedId === prepStep.id
                        ? 'bg-cyan-600/30 border-cyan-300 text-white shadow-[0_0_14px_rgba(34,211,238,0.4)]'
                        : 'bg-slate-950 border-sky-500/50 text-slate-200'
                    }`}
                  >
                    {prepStep.label}
                  </div>
                  <FlowArrowDown />

                  {/* Belah Ketupat Keputusan */}
                  <DiamondDecisionNode
                    label={decStep.label}
                    kindTag="Belah Ketupat (Keputusan)"
                    isActive={currentHighlightedId === decStep.id}
                    isError={false}
                  />

                  {/* Dual Branch */}
                  <div className="w-full grid grid-cols-2 gap-2 pt-1.5">
                    <div
                      className={`p-2 rounded-lg border text-center transition-all ${
                        branchChoice === 'YES'
                          ? 'border-emerald-400/70 bg-emerald-950/35'
                          : 'border-slate-800 bg-slate-950/40 opacity-55'
                      }`}
                    >
                      <div className="text-[10px] font-bold text-emerald-300 mb-1">Jalur YA</div>
                      <div
                        className={`px-2 py-1.5 rounded border text-[11px] font-semibold ${
                          currentHighlightedId === yesStep?.id
                            ? 'bg-emerald-600/35 border-emerald-300 text-white'
                            : 'bg-slate-900 border-sky-500/40 text-slate-200'
                        }`}
                      >
                        {yesStep?.label}
                      </div>
                    </div>

                    <div
                      className={`p-2 rounded-lg border text-center transition-all ${
                        branchChoice === 'NO'
                          ? 'border-amber-400/70 bg-amber-950/35'
                          : 'border-slate-800 bg-slate-950/40 opacity-55'
                      }`}
                    >
                      <div className="text-[10px] font-bold text-amber-300 mb-1">Jalur TIDAK</div>
                      <div
                        className={`px-2 py-1.5 rounded border text-[11px] font-semibold ${
                          currentHighlightedId === noStep?.id
                            ? 'bg-amber-600/35 border-amber-300 text-white'
                            : 'bg-slate-900 border-sky-500/40 text-slate-200'
                        }`}
                      >
                        {noStep?.label}
                      </div>
                    </div>
                  </div>
                  <FlowArrowDown />

                  {/* Selesai */}
                  <div
                    className={`px-5 py-1.5 rounded-full border-2 text-xs font-bold transition-all ${
                      currentHighlightedId === endStep.id
                        ? 'bg-cyan-600/35 border-cyan-300 text-white shadow-[0_0_14px_rgba(34,211,238,0.45)]'
                        : 'bg-cyan-950/45 border-cyan-500/60 text-cyan-200'
                    }`}
                  >
                    {endStep.label}
                  </div>
                </>
              );
            })()}
          </div>

          {/* Control & Concept Deck */}
          <div className="lg:col-span-5 space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-1.5">
              <div className="font-bold text-white">{scenario.title}</div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {scenario.problemQuestion}
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
              <div className="font-bold text-amber-300 text-[11px]">
                Uji Jawaban Belah Ketupat:
              </div>
              <div className="text-[11px] text-slate-200">{scenario.decisionPrompt}</div>
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setBranchChoice('YES');
                    setTracePos(2);
                  }}
                  className={`px-2.5 py-2 min-h-[38px] rounded-lg border text-left text-[11px] font-semibold transition-colors cursor-pointer ${
                    branchChoice === 'YES'
                      ? 'bg-emerald-950/80 border-emerald-400 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  Pilih Jalur YA: {scenario.yesLabel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playClick();
                    setBranchChoice('NO');
                    setTracePos(2);
                  }}
                  className={`px-2.5 py-2 min-h-[38px] rounded-lg border text-left text-[11px] font-semibold transition-colors cursor-pointer ${
                    branchChoice === 'NO'
                      ? 'bg-amber-950/80 border-amber-400 text-amber-200'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  Pilih Jalur TIDAK: {scenario.noLabel}
                </button>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-cyan-950/35 border border-cyan-500/40 space-y-1">
              <div className="text-[11px] font-bold text-cyan-300 flex items-center justify-between gap-2 tabular-nums">
                <span>
                  Sedang Dijalankan: {currentHighlightedStep.shape === 'TERMINATOR' ? 'Oval (Terminator)' : currentHighlightedStep.shape === 'DECISION' ? 'Belah Ketupat (Keputusan)' : 'Persegi Panjang (Proses)'}
                </span>
                <span>
                  Langkah {tracePos + 1}/{activePathIds.length}
                </span>
              </div>
              <div className="text-xs font-bold text-white">{currentHighlightedStep.label}</div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                {currentHighlightedStep.detail}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Mini-Exercise: Susun Urutan Langkah yang Benar */}
      <div className="p-3.5 rounded-xl bg-slate-950/80 border border-emerald-500/35 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-1.5 font-display">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Latihan Urutan Algoritma: Membuat Teh Manis Hangat</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Urutan langkah di bawah masih teracak! Gunakan tombol naik/turun agar menjadi algoritma yang logis dan berurutan.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCheckOrder}
            className="px-3.5 py-2 min-h-[38px] rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer whitespace-nowrap"
          >
            Periksa Urutan Langkah
          </button>
        </div>

        <div className="space-y-1.5">
          {orderList.map((item, idx) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 h-6 rounded-md bg-slate-800 border border-slate-700 font-mono font-bold text-cyan-300 flex items-center justify-center shrink-0 tabular-nums">
                  {idx + 1}
                </span>
                <Square className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="text-slate-100 font-medium">{item.text}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => moveOrderItem(idx, -1)}
                  disabled={idx === 0}
                  aria-label="Geser ke atas"
                  className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveOrderItem(idx, 1)}
                  disabled={idx === orderList.length - 1}
                  aria-label="Geser ke bawah"
                  className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {orderCheckResult === 'PASS' && (
          <div className="p-2.5 rounded-lg bg-emerald-950/70 border border-emerald-500/50 text-xs text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Urutan Tepat!</strong> Kamu berhasil menyusun langkah logis dari persiapan wadah hingga mengaduk dan menyajikan teh hangat.
            </span>
          </div>
        )}

        {orderCheckResult === 'RETRY' && (
          <div className="p-2.5 rounded-lg bg-amber-950/70 border border-amber-500/50 text-xs text-amber-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              <strong>Belum Berurutan:</strong> Cek lagi langkah awal menyiapkan gelas, memasukkan teh celup, menuang air, dan terakhir mengaduk teh.
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
