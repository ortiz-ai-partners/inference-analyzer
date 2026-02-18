export interface InferenceItem {
    task_id: string;
    generation: string;
    [key: string]: any;
}

export interface PublicItem {
    task_id: string;
    output_type: string;
    task_name?: string;
    [key: string]: any;
}

export interface AnalysisResult {
    total: number;
    formatStats: Record<string, FormatStat>;
    thoughtInclusions: LeakInfo[];
    prohibitedPhrases: ProhibitedInfo[];
    characterIssues: CharIssue[];
    structuralIssues: StructuralIssue[];
}

export interface FormatStat {
    total: number;
    valid: number;
    avgLen: number;
    minLen: number;
    maxLen: number;
    tomlTypes?: {
        standard: number;
        inline: number;
        other: number;
    };
}

export interface LeakInfo {
    task_id: string;
    task_name: string;
    type: string;
    snippet: string;
}

export interface ProhibitedInfo {
    task_id: string;
    task_name: string;
    phrase: string;
    snippet: string;
}

export interface CharIssue {
    task_id: string;
    task_name: string;
    char: string;
    index: number;
}

export interface StructuralIssue {
    task_id: string;
    task_name: string;
    issue: string;
}

const FORBIDDEN_PHRASES = [
    "はい、",
    "承知いたしました",
    "以下に",
    "こちらが",
    "結果です",
    "出力します",
    "どうぞ",
    "お待たせ",
];

const LEAK_PATTERNS = [
    /<thought>/i,
    /<\/thought>/i,
    /<think>/i,
    /<\/think>/i,
    /思考:/,
    /考え方:/,
    /Approach:/i,
    /解説:/,
    /分析:/,
];

export function analyzeInference(
    inferenceData: InferenceItem[],
    publicData: PublicItem[]
): AnalysisResult {
    const inferenceMap = new Map(inferenceData.map((item) => [item.task_id, item]));
    const publicMap = new Map(publicData.map((item) => [item.task_id, item]));

    const result: AnalysisResult = {
        total: publicData.length,
        formatStats: {},
        thoughtInclusions: [],
        prohibitedPhrases: [],
        characterIssues: [],
        structuralIssues: [],
    };

    for (const pub of publicData) {
        const taskId = pub.task_id;
        const fmt = pub.output_type || "Unknown";
        const inf = inferenceMap.get(taskId);

        if (!result.formatStats[fmt]) {
            result.formatStats[fmt] = {
                total: 0,
                valid: 0,
                avgLen: 0,
                minLen: Infinity,
                maxLen: -Infinity,
            };
            if (fmt === "TOML") {
                result.formatStats[fmt].tomlTypes = { standard: 0, inline: 0, other: 0 };
            }
        }

        const stats = result.formatStats[fmt];
        stats.total++;

        if (!inf) {
            result.structuralIssues.push({
                task_id: taskId,
                task_name: pub.task_name || "Unknown",
                issue: "推論結果が見つかりません",
            });
            continue;
        }

        const gen = inf.generation || "";
        const len = gen.length;

        stats.avgLen += len;
        stats.minLen = Math.min(stats.minLen, len);
        stats.maxLen = Math.max(stats.maxLen, len);

        // Validity Check
        let isValid = false;
        const trimmed = gen.trim();

        if (fmt === "JSON") {
            try {
                JSON.parse(trimmed);
                isValid = true;
            } catch (e) { }
        } else if (fmt === "YAML") {
            isValid = trimmed.includes(":") && !trimmed.startsWith("{");
        } else if (fmt === "XML") {
            isValid = trimmed.startsWith("<");
        } else if (fmt === "CSV") {
            isValid = trimmed.includes(",") && trimmed.includes("\n");
        } else if (fmt === "TOML") {
            isValid = trimmed.includes("=");
            if (stats.tomlTypes) {
                if (trimmed.includes("[[")) {
                    stats.tomlTypes.standard++;
                } else if (trimmed.includes("= {") || (trimmed.startsWith("{") && trimmed.endsWith("}"))) {
                    stats.tomlTypes.inline++;
                } else {
                    stats.tomlTypes.other++;
                }
            }
        } else {
            isValid = true; // Unknown format
        }

        if (isValid) {
            stats.valid++;
        } else {
            result.structuralIssues.push({
                task_id: taskId,
                task_name: pub.task_name || "Unknown",
                issue: `${fmt}形式の構文エラーまたは不整合`,
            });
        }

        // Leakage Check
        for (const pattern of LEAK_PATTERNS) {
            if (pattern.test(gen)) {
                result.thoughtInclusions.push({
                    task_id: taskId,
                    task_name: pub.task_name || "Unknown",
                    type: pattern.toString(),
                    snippet: gen.substring(0, 100) + "...",
                });
                break;
            }
        }

        // Prohibited Phrases Check
        for (const phrase of FORBIDDEN_PHRASES) {
            if (gen.includes(phrase)) {
                result.prohibitedPhrases.push({
                    task_id: taskId,
                    task_name: pub.task_name || "Unknown",
                    phrase,
                    snippet: gen.substring(gen.indexOf(phrase), gen.indexOf(phrase) + 50) + "...",
                });
            }
        }

        // Character Check
        for (let i = 0; i < gen.length; i++) {
            const code = gen.charCodeAt(i);
            // Control characters excluding \n (10), \r (13), \t (9)
            if (code < 32 && code !== 10 && code !== 13 && code !== 9) {
                result.characterIssues.push({
                    task_id: taskId,
                    task_name: pub.task_name || "Unknown",
                    char: `0x${code.toString(16)}`,
                    index: i
                });
            }
        }
    }

    // Finalize averages
    for (const fmt in result.formatStats) {
        const stats = result.formatStats[fmt];
        if (stats.total > 0) {
            stats.avgLen = Math.round(stats.avgLen / stats.total);
        }
        if (stats.minLen === Infinity) stats.minLen = 0;
        if (stats.maxLen === -Infinity) stats.maxLen = 0;
    }

    return result;
}
