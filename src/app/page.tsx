"use client";

import { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  BarChart3,
  AlertTriangle,
  CheckCircle2,
  FileJson,
  HelpCircle,
  FileCode,
  ShieldCheck,
  Zap,
  ChevronRight,
  Info,
  X,
  Search,
  Hash,
  Eye,
  Settings2
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import {
  analyzeInference,
  AnalysisResult,
  InferenceItem,
  PublicItem
} from "@/utils/analysis-utils";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Home() {
  const [inferenceData, setInferenceData] = useState<InferenceItem[] | null>(null);
  const [publicData, setPublicData] = useState<PublicItem[] | null>(null);
  const [isManualOpen, setIsManualOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<'dashboard' | 'rawData'>('dashboard');

  const analysis = useMemo(() => {
    if (inferenceData && publicData) {
      return analyzeInference(inferenceData, publicData);
    }
    return null;
  }, [inferenceData, publicData]);

  const filteredInferenceData = useMemo(() => {
    if (!inferenceData) return [];
    if (!searchTerm) return inferenceData;
    return inferenceData.filter(item =>
      item.task_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.generation.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [inferenceData, searchTerm]);

  const handleFileUpload = (type: 'inference' | 'public', e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (type === 'inference') setInferenceData(json);
        else setPublicData(json);
      } catch (err) {
        alert("JSONファイルの読み込みに失敗しました。形式を確認してください。");
      }
    };
    reader.readAsText(file);
  };

  const dashboardStats = [
    {
      label: "全タスク数",
      value: analysis?.total || 0,
      icon: <Hash className="w-5 h-5" />,
      color: "text-blue-500",
      description: "読み込まれた推論データの総件数です。"
    },
    {
      label: "思考の混入",
      value: analysis?.thoughtInclusions.length || 0,
      icon: <AlertTriangle className="w-5 h-5" />,
      color: "text-red-500",
      description: "思考プロセスタグ（thought等）や、モデルの思考文言が回答内に残っている可能性がある件数です。"
    },
    {
      label: "禁止語句",
      value: analysis?.prohibitedPhrases.length || 0,
      icon: <X className="w-5 h-5" />,
      color: "text-orange-500",
      description: "「はい」「承知しました」などの、純粋なデータ出力には不要な定型・挨拶文が含まれている件数です。"
    },
    {
      label: "構造エラー",
      value: analysis?.structuralIssues.length || 0,
      icon: <Settings2 className="w-5 h-5" />,
      color: "text-purple-500",
      description: "指定された形式（JSON/TOML等）としてパースできない、またはIDの不一致などの不整合がある件数です。"
    },
  ];

  return (
    <div className="min-h-screen bg-background pb-20 overflow-x-hidden">
      {/* Header */}
      <nav className="sticky top-0 z-40 w-full border-b border-border-main glass-morphism">
        <div className="container mx-auto px-6 h-18 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-main rounded-xl flex items-center justify-center text-white shadow-lg">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight gradient-text">Inference Analyzer PRO</h1>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Competition Pre-check System</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsManualOpen(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-secondary-main hover:bg-primary-soft transition-colors text-sm font-medium"
            >
              <HelpCircle className="w-4 h-4" /> 取扱説明書
            </button>
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-green-50 text-green-700 text-xs font-bold border border-green-100">
              <Zap className="w-3 h-3" /> セキュア: クライアントサイド実行
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="container mx-auto px-6 pt-10 max-w-6xl">
        {!analysis ? (
          <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-12">
            <div className="text-center space-y-4 max-w-2xl">
              <h2 className="text-4xl font-extrabold tracking-tight">推論結果の品質を、一瞬でチェック。</h2>
              <p className="text-lg text-muted-foreground">
                コンペティション提出前に、思考プロセスの混在や禁止語句、フォーマットの不整合を自動検出します。
                データはブラウザ内でのみ処理されるため、外部に送信されることはありません。
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
              <FileDropZone
                type="inference"
                title="inference.json"
                desc="推論結果が含まれるファイル"
                hasFile={!!inferenceData}
                onFileSelect={(e) => handleFileUpload('inference', e)}
              />
              <FileDropZone
                type="public"
                title="public_150.json"
                desc="メタデータ（期待される出力型）"
                hasFile={!!publicData}
                onFileSelect={(e) => handleFileUpload('public', e)}
              />
            </div>

            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-500" /> プライバシー保護</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-500" /> 100% オフライン実行</div>
              <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-green-500" /> 高速解析</div>
            </div>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-10"
          >
            {/* Tab Switcher */}
            <div className="flex items-center p-1 bg-secondary-main rounded-2xl w-fit">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={cn(
                  "px-6 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2",
                  activeTab === 'dashboard' ? "bg-white shadow-sm text-primary-main" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <BarChart3 className="w-4 h-4" /> ダッシュボード
              </button>
              <button
                onClick={() => setActiveTab('rawData')}
                className={cn(
                  "px-6 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2",
                  activeTab === 'rawData' ? "bg-white shadow-sm text-primary-main" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <FileCode className="w-4 h-4" /> 原文表示
              </button>
            </div>

            {activeTab === 'dashboard' ? (
              <div className="space-y-10">
                {/* Stats Overview */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  {dashboardStats.map((stat, i) => (
                    <div key={i} className="premium-card p-6 space-y-2 relative group/card">
                      <div className={cn("inline-flex p-2 rounded-lg bg-secondary-main", stat.color)}>
                        {stat.icon}
                      </div>
                      <div className="flex items-center gap-1.5 cursor-help">
                        <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
                        <Info className="w-3.5 h-3.5 text-muted-foreground/50" />

                        {/* Tooltip */}
                        <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-full mb-2 w-48 p-3 bg-foreground text-background text-[10px] rounded-xl opacity-0 group-hover/card:opacity-100 transition-opacity pointer-events-none z-50 shadow-xl leading-relaxed">
                          {stat.description}
                          <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-full w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[6px] border-t-foreground"></div>
                        </div>
                      </div>
                      <p className="text-3xl font-bold">{stat.value}</p>
                    </div>
                  ))}
                </div>

                {/* Format Details */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-6">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-primary-main" /> フォーマットの詳細解析
                    </h3>
                    <div className="premium-card overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-secondary-main/50 text-muted-foreground text-xs uppercase tracking-wider">
                            <th className="px-6 py-4 font-bold">形式</th>
                            <th className="px-6 py-4 font-bold">有効率</th>
                            <th className="px-6 py-4 font-bold">平均文字数</th>
                            <th className="px-6 py-4 font-bold">TOML詳細</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-main">
                          {Object.entries(analysis.formatStats).map(([fmt, stats]) => (
                            <tr key={fmt} className="group hover:bg-secondary-main/20 transition-colors">
                              <td className="px-6 py-5">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded bg-primary-soft flex items-center justify-center text-primary-main">
                                    <FileCode className="w-4 h-4" />
                                  </div>
                                  <span className="font-bold">{fmt}</span>
                                </div>
                              </td>
                              <td className="px-6 py-5">
                                <div className="flex items-center gap-2">
                                  <div className="w-16 h-2 bg-secondary-main rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-green-500"
                                      style={{ width: `${(stats.valid / stats.total) * 100}%` }}
                                    />
                                  </div>
                                  <span className="text-sm font-medium">{stats.valid}/{stats.total}</span>
                                </div>
                              </td>
                              <td className="px-6 py-5 text-sm">{stats.avgLen.toLocaleString()} chars</td>
                              <td className="px-6 py-5">
                                {fmt === "TOML" && stats.tomlTypes ? (
                                  <div className="flex flex-col gap-1 text-[10px]">
                                    <span className="text-green-600 font-bold">標準: {stats.tomlTypes.standard}</span>
                                    <span className="text-orange-600 font-bold">ｲﾝﾗｲﾝ: {stats.tomlTypes.inline}</span>
                                  </div>
                                ) : "-"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Enhanced Checks List */}
                  <div className="space-y-6">
                    <h3 className="text-xl font-bold flex items-center gap-2 text-red-500">
                      <AlertTriangle className="w-5 h-5" /> 警告・要確認項目
                    </h3>
                    <div className="space-y-4">
                      <AlertBox
                        title="思考プロセスの混入"
                        count={analysis.thoughtInclusions.length}
                        items={analysis.thoughtInclusions}
                        priority="high"
                      />
                      <AlertBox
                        title="禁止語句の混入"
                        count={analysis.prohibitedPhrases.length}
                        items={analysis.prohibitedPhrases}
                        priority="medium"
                      />
                      <AlertBox
                        title="構造/形式エラー"
                        count={analysis.structuralIssues.length}
                        items={analysis.structuralIssues}
                        priority="low"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    <Search className="w-5 h-5 text-primary-main" /> 推論結果のリサーチ
                  </h3>
                  <div className="relative w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="タスクIDや内容で検索..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-white border border-border-main rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-main/20"
                    />
                  </div>
                </div>

                <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2 scrollbar-hide">
                  {filteredInferenceData.map((item, i) => (
                    <div key={i} className="premium-card p-6 space-y-3">
                      <div className="flex items-center justify-between border-b border-border-main/50 pb-2">
                        <span className="text-xs font-bold text-primary-main bg-primary-soft px-2 py-1 rounded">ID: {item.task_id}</span>
                        <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">Inference Output</span>
                      </div>
                      <pre className="text-xs leading-relaxed whitespace-pre-wrap font-mono p-4 bg-secondary-main/30 rounded-xl border border-border-main/20 max-h-48 overflow-y-auto">
                        {item.generation}
                      </pre>
                    </div>
                  ))}
                  {filteredInferenceData.length === 0 && (
                    <div className="text-center py-20 text-muted-foreground">
                      該当するデータが見つかりません。
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-center pt-10">
              <button
                onClick={() => { setInferenceData(null); setPublicData(null); }}
                className="px-8 py-3 rounded-full border border-border-main hover:bg-secondary-main transition-all text-sm font-bold flex items-center gap-2"
              >
                <X className="w-4 h-4" /> データをクリアして再作成
              </button>
            </div>
          </motion.div>
        )}
      </main>

      {/* Manual Modal */}
      <AnimatePresence>
        {isManualOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/40 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl p-10 max-h-[85vh] overflow-y-auto relative"
            >
              <button
                onClick={() => setIsManualOpen(false)}
                className="absolute top-6 right-6 p-2 rounded-full hover:bg-secondary-main transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="space-y-8">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-soft text-primary-main text-[10px] font-bold uppercase tracking-widest">
                    Documentation
                  </div>
                  <h3 className="text-3xl font-extrabold tracking-tight">取扱説明書</h3>
                  <p className="text-muted-foreground">Inference Analyzer PRO をご利用いただきありがとうございます。本ツールの主な機能とセキュリティについて解説します。</p>
                </div>

                <div className="space-y-6">
                  <Section title="1. データの読み込み">
                    <p className="text-sm leading-relaxed">
                      トップ画面の「ドラッグ＆ドロップ」エリアに、<code className="bg-secondary-main px-1.5 py-0.5 rounded italic">inference.json</code> と <code className="bg-secondary-main px-1.5 py-0.5 rounded italic">public_150.json</code> をそれぞれ読み込んでください。両方のファイルが揃うと、自動的に解析がスタートします。
                    </p>
                  </Section>

                  <Section title="2. セキュリティとプライバシー">
                    <p className="text-sm leading-relaxed text-blue-600 font-medium">
                      本ツールは「完全ローカル実行」方式を採用しています。読み込んだデータはブラウザのメモリ上でのみ処理され、インターネット上のいかなるサーバーにも送信されません。機密性の高い推論データの外部流出の心配はありません。
                    </p>
                  </Section>

                  <Section title="3. コンペティション向けチェック項目">
                    <ul className="space-y-3 text-sm">
                      <li className="flex gap-2">
                        <CheckCircle2 className="w-4 h-4 text-primary-main shrink-0 mt-0.5" />
                        <span><strong>思考混在:</strong> モデルの思考プロセス（タグや「思考：」など）が最終出力に残っていないか厳格にチェックします。</span>
                      </li>
                      <li className="flex gap-2">
                        <CheckCircle2 className="w-4 h-4 text-primary-main shrink-0 mt-0.5" />
                        <span><strong>定型文検知:</strong> 「承知しました」などのAI的な挨拶文の混入を可視化します。</span>
                      </li>
                      <li className="flex gap-2">
                        <CheckCircle2 className="w-4 h-4 text-primary-main shrink-0 mt-0.5" />
                        <span><strong>TOML形式:</strong> コンペで好まれる「標準形式（[[section]]）」か、インライン形式（{ }）かを判別します。</span>
                      </li>
                    </ul>
                  </Section>
                </div>

                <button
                  onClick={() => setIsManualOpen(false)}
                  className="w-full py-5 bg-primary-main text-white rounded-2xl font-bold shadow-xl hover:shadow-2xl transition-all"
                >
                  解析をはじめる
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <footer className="mt-20 py-10 border-t border-border-main text-center">
        <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest">&copy; 2026 Ortiz Intel - Secure Analysis Suite</p>
      </footer>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h4 className="text-lg font-bold flex items-center gap-2">
        <div className="w-1.5 h-1.5 rounded-full bg-primary-main" />
        {title}
      </h4>
      <div className="pl-3.5 border-l-2 border-primary-soft">
        {children}
      </div>
    </div>
  );
}

function FileDropZone({ type, title, desc, hasFile, onFileSelect }: {
  type: string;
  title: string;
  desc: string;
  hasFile: boolean;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className={cn(
      "premium-card p-10 flex flex-col items-center justify-center text-center space-y-4 cursor-pointer relative overflow-hidden group border-2 border-dashed",
      hasFile ? "border-green-300 bg-green-50/30" : "border-border-main hover:border-primary-main transition-colors"
    )}>
      {hasFile && (
        <div className="absolute top-0 right-0 p-4">
          <CheckCircle2 className="w-6 h-6 text-green-500" />
        </div>
      )}
      <div className={cn(
        "w-16 h-16 rounded-2xl flex items-center justify-center transition-all group-hover:scale-110",
        hasFile ? "bg-green-100 text-green-600" : "bg-primary-soft text-primary-main"
      )}>
        {type === 'inference' ? <FileJson className="w-8 h-8" /> : <Settings2 className="w-8 h-8" />}
      </div>
      <div>
        <h4 className="text-lg font-bold">{title}</h4>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
      <div className="px-5 py-2 rounded-full bg-white border border-border-main text-xs font-bold shadow-sm group-hover:shadow-md transition-shadow">
        ファイルを選択
      </div>
      <input type="file" className="hidden" accept=".json" onChange={onFileSelect} />
    </label>
  );
}

function AlertBox({ title, count, items, priority }: {
  title: string;
  count: number;
  items: any[];
  priority: 'high' | 'medium' | 'low';
}) {
  const [isOpen, setIsOpen] = useState(false);

  const colors = {
    high: "text-red-600 bg-red-50 border-red-100",
    medium: "text-orange-600 bg-orange-50 border-orange-100",
    low: "text-purple-600 bg-purple-50 border-purple-100",
  };

  return (
    <div className={cn("premium-card overflow-hidden", count > 0 ? "border-l-4 border-l-current" : "opacity-60", colors[priority])}>
      <button
        onClick={() => count > 0 && setIsOpen(!isOpen)}
        className="w-full p-5 flex items-center justify-between text-left focus:outline-none"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center bg-white/50 border border-current/20">
            <span className="font-bold">{count}</span>
          </div>
          <span className="font-bold">{title}</span>
        </div>
        {count > 0 && (
          <ChevronRight className={cn("w-5 h-5 transition-transform", isOpen && "rotate-90")} />
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: "auto" }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-0 space-y-2">
              <div className="h-px bg-current/20 mb-4" />
              {items.slice(0, 5).map((item, i) => (
                <div key={i} className="text-xs p-3 rounded-lg bg-white/40 border border-current/10 space-y-1">
                  <div className="font-bold flex items-center justify-between uppercase">
                    <span>ID: {item.task_id}</span>
                    <span className="opacity-60">{item.task_name}</span>
                  </div>
                  <div className="italic break-all">
                    {item.snippet || item.issue || item.phrase}
                  </div>
                </div>
              ))}
              {items.length > 5 && (
                <p className="text-[10px] text-center font-bold opacity-60 pt-2">他 {items.length - 5} 件省略</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
