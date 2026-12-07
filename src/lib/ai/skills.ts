import { z } from "zod";
import {
  NlFilterChipSchema,
  type NlFilterChip,
  type WbsDecomposeResponse,
  WbsDecomposeResponseSchema,
} from "@/contracts/wave3-plan09-ai";
import { assertSovereignEndpointAllowed, getSovereignMode } from "./egress-guard";
import {
  computeDeterministicEmbedding,
  normalizeVietnameseText,
  sovereignAi,
} from "./providers";
import { cosineSimilarity } from "./hybrid-rag";

/**
 * 1. Bóc tách WBS 4 tầng (EPIC -> STORY -> TASK -> Subtask) — Human-in-the-Loop previewOnly = true (BR-12).
 */
export async function decomposeWbs(input: {
  prompt: string;
  maxStories?: number;
}): Promise<WbsDecomposeResponse> {
  const maxStories = Math.min(8, Math.max(1, input.maxStories ?? 3));
  const cleanTitle = input.prompt.trim().slice(0, 110);

  const fallbackWbs = (): Omit<WbsDecomposeResponse, "provider" | "fallbackUsed"> => {
    const isField = /lap dat|camera|barie|bai xe|hien truong|cong truong|thiet bi/i.test(
      normalizeVietnameseText(input.prompt)
    );
    const stories = isField
      ? [
          {
            title: "Khảo sát hiện trường & Chuẩn bị vật tư",
            estimatedHours: 12,
            tasks: [
              {
                title: "Khảo sát hạ tầng điện mạng và vị trí lắp đặt",
                type: "TASK" as const,
                priority: "HIGH" as const,
                estimatedHours: 4,
                subtasks: ["Chụp ảnh hiện trạng có GPS", "Xác nhận sơ đồ đi dây với chủ đầu tư"],
              },
              {
                title: "Kiểm kê thiết bị và cấu hình sẵn trước khi xuất kho",
                type: "TASK" as const,
                priority: "MEDIUM" as const,
                estimatedHours: 8,
                subtasks: ["Kiểm tra firmware thiết bị", "Đóng gói và ký biên bản xuất kho"],
              },
            ],
          },
          {
            title: "Thi công lắp đặt & Tích hợp hệ thống",
            estimatedHours: 20,
            tasks: [
              {
                title: "Lắp đặt phần cứng và đấu nối tủ điều khiển",
                type: "TASK" as const,
                priority: "HIGH" as const,
                estimatedHours: 12,
                subtasks: ["Cố định giá đỡ/barie", "Đấu nối nguồn và tín hiệu mạng LAN"],
              },
              {
                title: "Cấu hình phần mềm và kiểm thử nhận diện thực tế",
                type: "TASK" as const,
                priority: "HIGH" as const,
                estimatedHours: 8,
                subtasks: ["Tinh chỉnh góc camera", "Chạy thử 50 lượt ra/vào"],
              },
            ],
          },
          {
            title: "Nghiệm thu bàn giao & Đào tạo vận hành",
            estimatedHours: 8,
            tasks: [
              {
                title: "Lập biên bản nghiệm thu và bàn giao tài liệu SOP",
                type: "TASK" as const,
                priority: "MEDIUM" as const,
                estimatedHours: 8,
                subtasks: ["Hướng dẫn bảo vệ/vận hành", "Ký biên bản nghiệm thu PDF"],
              },
            ],
          },
        ]
      : [
          {
            title: "Phân tích yêu cầu & Thiết kế kỹ thuật",
            estimatedHours: 10,
            tasks: [
              {
                title: "Chốt phạm vi, hợp đồng API và lược đồ dữ liệu",
                type: "TASK" as const,
                priority: "HIGH" as const,
                estimatedHours: 6,
                subtasks: ["Viết đặc tả Zod/OpenAPI", "Review phân quyền bảo mật"],
              },
              {
                title: "Thiết kế giao diện & luồng thao tác người dùng",
                type: "TASK" as const,
                priority: "MEDIUM" as const,
                estimatedHours: 4,
                subtasks: ["Dựng wireframe các trạng thái", "Kiểm tra phím tắt và WCAG AA"],
              },
            ],
          },
          {
            title: "Phát triển Backend & Giao diện người dùng",
            estimatedHours: 20,
            tasks: [
              {
                title: "Xây dựng dịch vụ nghiệp vụ và API endpoints",
                type: "TASK" as const,
                priority: "HIGH" as const,
                estimatedHours: 12,
                subtasks: ["Cài đặt domain logic", "Viết unit tests đạt chuẩn"],
              },
              {
                title: "Xây dựng giao diện tích hợp và đồng bộ thời gian thực",
                type: "TASK" as const,
                priority: "HIGH" as const,
                estimatedHours: 8,
                subtasks: ["Dựng component theo Design Tokens", "Kiểm tra responsive Light/Dark"],
              },
            ],
          },
          {
            title: "Kiểm thử chất lượng & Triển khai vận hành",
            estimatedHours: 8,
            tasks: [
              {
                title: "Kiểm thử tích hợp, E2E và rà soát bảo mật",
                type: "TASK" as const,
                priority: "MEDIUM" as const,
                estimatedHours: 8,
                subtasks: ["Chạy bộ regression test", "Xuất báo cáo bàn giao"],
              },
            ],
          },
        ];

    const sliced = stories.slice(0, maxStories);
    const totalEstimatedHours = sliced.reduce((sum, s) => sum + s.estimatedHours, 0);

    return {
      previewOnly: true,
      epicTitle: `EPIC: ${cleanTitle}`,
      summary: `Bản nháp WBS gồm ${sliced.length} Story, tổng dự toán ${totalEstimatedHours} giờ công (chờ người dùng phê duyệt trước khi ghi CSDL).`,
      totalEstimatedHours,
      stories: sliced,
    };
  };

  const innerSchema = WbsDecomposeResponseSchema.omit({ provider: true, fallbackUsed: true });
  const result = await sovereignAi.completeJson({
    systemPrompt:
      "Bạn là trợ lý quản lý dự án KZTEK. Hãy bóc tách yêu cầu thành cây WBS JSON chuẩn gồm previewOnly=true, epicTitle, summary, totalEstimatedHours, stories[].",
    userPrompt: `Yêu cầu dự án: ${input.prompt}\nSố Story tối đa: ${maxStories}`,
    schema: innerSchema,
    fallbackData: fallbackWbs,
  });

  return {
    ...result.data,
    previewOnly: true,
    provider: result.provider,
    fallbackUsed: result.fallbackUsed,
  };
}

/**
 * 2. Tóm tắt chuỗi bình luận dài thành quyết định và đầu việc tồn đọng.
 */
export async function summarizeComments(
  comments: Array<{ author: string; body: string; createdAt?: string }>
) {
  const fallback = () => {
    const decisions: string[] = [];
    const actionItems: Array<{ title: string; owner: string | null }> = [];

    for (const c of comments) {
      const norm = normalizeVietnameseText(c.body);
      if (/(chot|quyet dinh|thong nhat|dong y|approve|ok lam theo)/.test(norm)) {
        decisions.push(`${c.author}: ${c.body.slice(0, 140)}`);
      }
      if (/(can lam|xu ly|fix|kiem tra|gui lai|todo|ban giao|bo sung)/.test(norm)) {
        const mention = /@([A-Za-zÀ-ỹ0-9_.-]+)/.exec(c.body);
        actionItems.push({
          title: c.body.slice(0, 140),
          owner: mention ? mention[1] : c.author,
        });
      }
    }

    if (decisions.length === 0 && comments.length > 0) {
      decisions.push(`Ghi nhận trao đổi mới nhất từ ${comments[comments.length - 1].author}.`);
    }

    const participants = Array.from(new Set(comments.map((c) => c.author))).slice(0, 5);
    return {
      summary: `Tóm tắt ${comments.length} bình luận từ ${participants.join(", ")}. Có ${decisions.length} điểm thống nhất và ${actionItems.length} đầu việc cần theo dõi.`,
      decisions: decisions.slice(0, 6),
      actionItems: actionItems.slice(0, 8),
      commentCount: comments.length,
    };
  };

  const schema = z.object({
    summary: z.string(),
    decisions: z.array(z.string()),
    actionItems: z.array(z.object({ title: z.string(), owner: z.string().nullable() })),
    commentCount: z.number().int().min(0),
  });

  const result = await sovereignAi.completeJson({
    systemPrompt:
      "Tóm tắt chuỗi bình luận dự án thành JSON: summary, decisions[], actionItems[{title, owner}], commentCount.",
    userPrompt: comments.map((c) => `[${c.author}]: ${c.body}`).join("\n"),
    schema,
    fallbackData: fallback,
  });

  return {
    ...result.data,
    commentCount: comments.length,
    provider: result.provider,
    fallbackUsed: result.fallbackUsed,
  };
}

/**
 * 3. Dự báo rủi ro trễ hạn Sprint dựa trên số liệu thực (quá hạn, bị chặn DAG, tỷ lệ hoàn thành).
 */
export function calculateSprintRiskMetrics(input: {
  totalTasks: number;
  doneTasks: number;
  overdueTasks: number;
  blockedTasks: number;
  daysRemaining?: number;
}) {
  const total = Math.max(0, input.totalTasks);
  const completionRate = total > 0 ? Math.round((input.doneTasks / total) * 100) : 100;
  const overdueRatio = total > 0 ? input.overdueTasks / total : 0;
  const blockedRatio = total > 0 ? input.blockedTasks / total : 0;

  let riskScore = Math.round(
    overdueRatio * 55 + blockedRatio * 35 + ((100 - completionRate) / 100) * 25
  );
  if (input.daysRemaining !== undefined && input.daysRemaining <= 2 && completionRate < 70) {
    riskScore += 15;
  }
  riskScore = Math.min(100, Math.max(0, riskScore));

  const riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" =
    riskScore >= 75
      ? "CRITICAL"
      : riskScore >= 50
        ? "HIGH"
        : riskScore >= 25
          ? "MEDIUM"
          : "LOW";

  const reasons: string[] = [];
  const recommendations: string[] = [];

  if (input.overdueTasks > 0) {
    reasons.push(`Có ${input.overdueTasks}/${total} công việc đang quá hạn.`);
    recommendations.push("Ưu tiên giải phóng các đầu việc quá hạn hoặc điều phối lại nguồn lực.");
  }
  if (input.blockedTasks > 0) {
    reasons.push(`Có ${input.blockedTasks} đầu việc đang bị chặn bởi phụ thuộc DAG.`);
    recommendations.push("Tập trung xử lý các nút chặn trên Đường găng (Critical Path) trước.");
  }
  if (completionRate < 50 && total > 0) {
    reasons.push(`Tỷ lệ hoàn thành hiện mới đạt ${completionRate}%.`);
    recommendations.push("Cân nhắc tách nhỏ công việc lớn hoặc chuyển bớt hạng mục ưu tiên thấp sang Sprint sau.");
  }
  if (reasons.length === 0) {
    reasons.push("Tiến độ Sprint đang nằm trong ngưỡng an toàn.");
    recommendations.push("Duy trì nhịp độ hiện tại và cập nhật tiến độ hàng ngày.");
  }

  return {
    riskScore,
    riskLevel,
    metrics: {
      totalTasks: total,
      doneTasks: input.doneTasks,
      overdueTasks: input.overdueTasks,
      blockedTasks: input.blockedTasks,
      completionRate,
    },
    reasons,
    recommendations,
    provider: "local-heuristic",
    fallbackUsed: false,
  };
}

/**
 * 4. Biên dịch truy vấn ngôn ngữ tự nhiên tiếng Việt (Ctrl+K) thành mảng Filter Chips cấu trúc (>= 85%).
 */
export function compileNlFilter(query: string): {
  originalQuery: string;
  chips: NlFilterChip[];
  confidence: number;
  provider: string;
  fallbackUsed: boolean;
} {
  const norm = normalizeVietnameseText(query);
  const chips: NlFilterChip[] = [];

  // 1. Độ ưu tiên (Priority)
  if (/(gap|khan cap|urgent|rat gap|uu tien cao nhat)/.test(norm)) {
    chips.push({ field: "priority", operator: "eq", value: "URGENT", label: "Ưu tiên: Khẩn cấp" });
  } else if (/(uu tien cao|\bcao\b|\bhigh\b|quan trong)/.test(norm)) {
    chips.push({ field: "priority", operator: "eq", value: "HIGH", label: "Ưu tiên: Cao" });
  } else if (/(trung binh|\bmedium\b)/.test(norm)) {
    chips.push({ field: "priority", operator: "eq", value: "MEDIUM", label: "Ưu tiên: Trung bình" });
  } else if (/(uu tien thap|\bthap\b|\blow\b)/.test(norm)) {
    chips.push({ field: "priority", operator: "eq", value: "LOW", label: "Ưu tiên: Thấp" });
  }

  // 2. Quá hạn (Overdue)
  if (/(qua han|tre han|cham tien do|overdue|muon)/.test(norm)) {
    chips.push({ field: "overdue", operator: "eq", value: "true", label: "Trạng thái hạn: Quá hạn" });
  }

  // 3. Khoảng thời gian (Due Range)
  if (/(hom nay|today)/.test(norm)) {
    chips.push({ field: "dueRange", operator: "eq", value: "TODAY", label: "Hạn: Hôm nay" });
  } else if (/(tuan nay|this week|trong tuan)/.test(norm)) {
    chips.push({ field: "dueRange", operator: "eq", value: "THIS_WEEK", label: "Hạn: Tuần này" });
  } else if (/(thang nay|this month)/.test(norm)) {
    chips.push({ field: "dueRange", operator: "eq", value: "THIS_MONTH", label: "Hạn: Tháng này" });
  }

  // 4. Trạng thái (Status)
  if (/(dang lam|dang xu ly|in progress)/.test(norm)) {
    chips.push({ field: "status", operator: "eq", value: "IN_PROGRESS", label: "Trạng thái: Đang làm" });
  } else if (/(cho review|dang review|in review|cho duyet)/.test(norm)) {
    chips.push({ field: "status", operator: "eq", value: "IN_REVIEW", label: "Trạng thái: Chờ duyệt" });
  } else if (/(hoan thanh|da xong|\bdone\b)/.test(norm)) {
    chips.push({ field: "status", operator: "eq", value: "DONE", label: "Trạng thái: Hoàn thành" });
  } else if (/(chua lam|\btodo\b|can lam)/.test(norm)) {
    chips.push({ field: "status", operator: "eq", value: "TODO", label: "Trạng thái: Cần làm" });
  }

  // 5. Loại công việc (Type)
  if (/(^|\s)(bug|loi|su co)(\s|$)/.test(norm)) {
    chips.push({ field: "type", operator: "eq", value: "BUG", label: "Loại: Lỗi (Bug)" });
  } else if (/(^|\s)(epic)(\s|$)/.test(norm)) {
    chips.push({ field: "type", operator: "eq", value: "EPIC", label: "Loại: Epic" });
  }

  // 6. Người phụ trách (Assignee): "của Nam", "giao cho Minh", "@tuan"
  const atMention = /@([A-Za-zÀ-ỹ0-9_.-]+)/.exec(query);
  const ofPattern = /(?:của|giao cho|phụ trách bởi|anh|chị)\s+([A-ZÀ-Ỹ][a-zà-ỹ]+(?:\s+[A-ZÀ-Ỹ][a-zà-ỹ]+)?)/u.exec(query);
  const rawAssignee = atMention?.[1] || ofPattern?.[1];
  if (rawAssignee) {
    const cleanName = rawAssignee.trim();
    if (!/^(Tôi|Toi)$/i.test(cleanName)) {
      chips.push({
        field: "assignee",
        operator: "contains",
        value: cleanName,
        label: `Phụ trách: ${cleanName}`,
      });
    } else {
      chips.push({
        field: "assignee",
        operator: "eq",
        value: "ME",
        label: "Phụ trách: Của tôi",
      });
    }
  } else if (/(cua toi|viec toi|my work)/.test(norm)) {
    chips.push({
      field: "assignee",
      operator: "eq",
      value: "ME",
      label: "Phụ trách: Của tôi",
    });
  }

  if (chips.length === 0) {
    chips.push({
      field: "keyword",
      operator: "contains",
      value: query.trim(),
      label: `Từ khóa: ${query.trim()}`,
    });
  }

  const validChips = chips.map((c) => NlFilterChipSchema.parse(c));
  const confidence = validChips.some((c) => c.field !== "keyword")
    ? Math.min(0.96, 0.72 + validChips.length * 0.08)
    : 0.6;

  return {
    originalQuery: query,
    chips: validChips,
    confidence: Number(confidence.toFixed(2)),
    provider: "local-heuristic",
    fallbackUsed: false,
  };
}

/**
 * 5. Voice-to-Task (Faster-Whisper LAN qua Sovereign Egress Guard + bóc tách cấu trúc Task).
 */
export async function voiceToTask(input: {
  transcript?: string;
  audioBase64?: string;
  mimeType?: string;
}) {
  let transcript = input.transcript?.trim() || "";
  let provider = "local-heuristic";

  if (!transcript && input.audioBase64) {
    const whisperUrl = process.env.WHISPER_LOCAL_URL;
    if (whisperUrl) {
      const endpoint = `${whisperUrl.replace(/\/$/, "")}/v1/audio/transcriptions`;
      assertSovereignEndpointAllowed(endpoint, getSovereignMode(), input.audioBase64.length);
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            audio_base64: input.audioBase64,
            mime_type: input.mimeType || "audio/webm",
            language: "vi",
          }),
          signal: AbortSignal.timeout(8_000),
        });
        if (res.ok) {
          const data = (await res.json()) as { text?: string };
          if (data.text) {
            transcript = data.text.trim();
            provider = "faster-whisper-local";
          }
        }
      } catch {
        // Hạ cấp êm dịu khi Whisper chưa chạy
      }
    }
  }

  if (!transcript) {
    transcript = "Kiểm tra sự cố thiết bị hiện trường từ bản ghi âm";
  }

  const norm = normalizeVietnameseText(transcript);
  const phoneMatch = /(0\d{8,10})/.exec(transcript.replace(/[\s.-]/g, ""));
  const contactMatch = /(?:liên hệ|gọi|anh|chị)\s+([A-ZÀ-Ỹ][a-zà-ỹ]+(?:\s+[A-ZÀ-Ỹ][a-zà-ỹ]+)?)/u.exec(
    transcript
  );
  const isUrgent = /(gap|khan cap|ngay lap tuc|khong hoat dong|mat ket noi|hong)/.test(norm);
  const isBug = /(loi|hong|su co|khong mo|treo|mat ket noi|bug)/.test(norm);

  const dueDateHint = /(hom nay|ngay hom nay)/.test(norm)
    ? "TODAY"
    : /(ngay mai|sang mai)/.test(norm)
      ? "TOMORROW"
      : /(tuan nay)/.test(norm)
        ? "THIS_WEEK"
        : null;

  const title = transcript.split(/[.!?\n]/)[0].trim().slice(0, 120) || transcript.slice(0, 120);

  return {
    previewOnly: true as const,
    transcript,
    taskDraft: {
      title,
      description: `Bóc tách tự động từ giọng nói:\n> ${transcript}`,
      priority: (isUrgent ? "URGENT" : isBug ? "HIGH" : "MEDIUM") as
        | "LOW"
        | "MEDIUM"
        | "HIGH"
        | "URGENT",
      type: (isBug ? "BUG" : "TASK") as "TASK" | "BUG" | "STORY",
      contactName: contactMatch ? contactMatch[1] : null,
      contactPhone: phoneMatch ? phoneMatch[1] : null,
      dueDateHint,
      subtasks: [
        "Xác nhận thông tin hiện trường / người liên hệ",
        "Khắc phục sự cố và chụp ảnh nghiệm thu",
      ],
    },
    provider,
    fallbackUsed: provider === "local-heuristic",
  };
}

/**
 * Tính độ tương đồng văn bản kết hợp Trigram Jaccard + Cosine Embedding (dùng cho Triage >= 85% & Deflection).
 */
export function computeTextSimilarity(textA: string, textB: string): number {
  const normA = normalizeVietnameseText(textA);
  const normB = normalizeVietnameseText(textB);
  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const trigrams = (s: string): Set<string> => {
    const padded = `  ${s} `;
    const set = new Set<string>();
    for (let i = 0; i <= padded.length - 3; i++) {
      set.add(padded.slice(i, i + 3));
    }
    return set;
  };

  const setA = trigrams(normA);
  const setB = trigrams(normB);
  let intersect = 0;
  for (const t of setA) {
    if (setB.has(t)) intersect += 1;
  }
  const union = setA.size + setB.size - intersect;
  const trigramScore = union > 0 ? intersect / union : 0;

  const vecA = computeDeterministicEmbedding(normA);
  const vecB = computeDeterministicEmbedding(normB);
  const cosScore = Math.max(0, cosineSimilarity(vecA, vecB));

  return Number((trigramScore * 0.6 + cosScore * 0.4).toFixed(4));
}

/**
 * 6. AI Smart Deflection (BR-16): CHỈ quét bài viết công khai (isPublished = true & isInternalOnly = false).
 * 0% rò rỉ ghi chú nội bộ.
 */
export function scorePublicDeflectionArticles(
  articles: Array<{
    id: string;
    slug: string;
    title: string;
    summary: string | null;
    contentMarkdown: string;
    category: string;
    isPublished: boolean;
    isInternalOnly?: boolean;
  }>,
  queryTitle: string,
  queryDescription = "",
  limit = 3
) {
  const query = `${queryTitle} ${queryDescription}`.trim();
  const queryTerms = normalizeVietnameseText(query).split(" ").filter((t) => t.length >= 2);

  // Khóa cứng BR-16: loại bỏ tuyệt đối mọi bài chưa xuất bản hoặc gắn cờ nội bộ
  const publicOnly = articles.filter(
    (a) => a.isPublished === true && a.isInternalOnly !== true
  );

  const ranked = publicOnly
    .map((article) => {
      const targetText = `${article.title} ${article.summary || ""} ${article.contentMarkdown.slice(0, 400)}`;
      const sim = computeTextSimilarity(query, targetText);
      const normTarget = normalizeVietnameseText(targetText);
      const termHits = queryTerms.filter((t) => normTarget.includes(t)).length;
      const kwBoost = queryTerms.length > 0 ? (termHits / queryTerms.length) * 0.45 : 0;
      const score = Number(Math.min(1, sim * 0.7 + kwBoost).toFixed(4));

      return {
        id: article.id,
        slug: article.slug,
        title: article.title,
        summary: article.summary || article.contentMarkdown.slice(0, 180),
        category: article.category,
        score,
      };
    })
    .filter((item) => item.score >= 0.2)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return {
    suggestions: ranked,
    deflected: ranked.length > 0,
  };
}

/**
 * 7. AI Auto-Triage: Phát hiện vé trùng lặp đạt ngưỡng >= 85% (0.85) và gợi ý ưu tiên / kỹ sư rảnh tải nhất.
 */
export function detectDuplicateTicketsAndTriage(input: {
  title: string;
  description?: string;
  existingTickets: Array<{
    id: string;
    trackingCode: string;
    title: string;
    description: string;
    status: string;
  }>;
  candidates?: Array<{ id: string; name: string; activeTaskCount: number }>;
  duplicateThreshold?: number;
}) {
  const threshold = input.duplicateThreshold ?? 0.85;
  const query = `${input.title} ${input.description || ""}`.trim();

  const duplicates = input.existingTickets
    .map((t) => {
      const titleSim = computeTextSimilarity(input.title, t.title);
      const fullSim = computeTextSimilarity(query, `${t.title} ${t.description}`);
      const similarity = Number(Math.max(titleSim, fullSim).toFixed(4));
      return {
        ticketId: t.id,
        trackingCode: t.trackingCode,
        title: t.title,
        status: t.status,
        similarity,
      };
    })
    .filter((d) => d.similarity >= threshold)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 5);

  const norm = normalizeVietnameseText(query);
  const suggestedPriority: "LOW" | "MEDIUM" | "HIGH" | "URGENT" =
    /(khan cap|sap he thong|khong mo duoc barie|ngung hoat dong|urgent|mat toan bo)/.test(norm)
      ? "URGENT"
      : /(loi|khong nhan dien|cham|treo|bug|su co)/.test(norm)
        ? "HIGH"
        : /(ho tro|tu van|huong dan)/.test(norm)
          ? "LOW"
          : "MEDIUM";

  const sortedCandidates = [...(input.candidates ?? [])].sort(
    (a, b) => a.activeTaskCount - b.activeTaskCount
  );

  return {
    duplicateDetected: duplicates.length > 0,
    duplicates,
    suggestedPriority,
    suggestedAssignee: sortedCandidates[0] ?? null,
    provider: "local-heuristic",
  };
}
