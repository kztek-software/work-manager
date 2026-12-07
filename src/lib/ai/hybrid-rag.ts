import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import {
  FieldPolicyGuard,
  type PolicyUserContext,
} from "@/lib/security/field-policy-guard";
import {
  computeDeterministicEmbedding,
  normalizeVietnameseText,
  sovereignAi,
} from "./providers";
import type { RagHit } from "@/contracts/wave3-plan09-ai";

export interface RagChunkRecord {
  id: string;
  projectId: string | null;
  sourceType: string;
  sourceId: string;
  title: string;
  content: string;
  visibilityScope: string;
  isInternalOnly: boolean;
  embeddingJson: number[] | null;
  keywordRank?: number;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

export function chunkDocument(text: string, maxChars = 800, overlap = 120): string[] {
  const clean = text.trim();
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const chunks: string[] = [];
  let start = 0;
  while (start < clean.length) {
    const end = Math.min(clean.length, start + maxChars);
    chunks.push(clean.slice(start, end).trim());
    if (end >= clean.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks.filter(Boolean);
}

/**
 * Kiểm tra quyền truy cập chunk tương đương 100% mệnh đề SQL RBAC của FieldPolicyGuard (EC-05 & BR-16).
 */
export function isChunkPermittedForUser(
  chunk: Pick<RagChunkRecord, "projectId" | "visibilityScope" | "sourceType" | "isInternalOnly">,
  user: PolicyUserContext | null | undefined,
  opts: { portalPublicOnly?: boolean; projectId?: string } = {}
): boolean {
  const clause = FieldPolicyGuard.buildAiWhereClause(user, opts);

  if (clause.sql === "1 = 0") return false;

  if (clause.isPortalPublicOnly) {
    return chunk.visibilityScope === "PUBLIC_KB" && chunk.isInternalOnly === false;
  }

  const isAdmin = (user?.role || "").toUpperCase() === "ADMIN";
  if (opts.projectId) {
    const inTargetProject = chunk.projectId === opts.projectId;
    const isPublicKb = chunk.visibilityScope === "PUBLIC_KB";
    if (!inTargetProject && !isPublicKb) return false;
    if (!clause.allowInternalTickets && chunk.sourceType === "TICKET" && chunk.isInternalOnly) {
      return false;
    }
    return true;
  }

  if (isAdmin) return true;

  if (chunk.visibilityScope === "PUBLIC_KB" && chunk.isInternalOnly === false) {
    return true;
  }

  if (chunk.projectId && clause.allowedProjectIds.includes(chunk.projectId)) {
    if (chunk.sourceType === "TICKET" && chunk.isInternalOnly) {
      return false;
    }
    return true;
  }

  return false;
}

/**
 * Xếp hạng Hybrid RAG kết hợp Reciprocal Rank Fusion (RRF): từ khóa không dấu + Cosine Similarity.
 * Luôn chạy lớp tiền lọc FieldPolicyGuard trước khi chấm điểm (EC-05).
 */
export function rankChunksWithRbacGuard(
  chunks: RagChunkRecord[],
  query: string,
  queryVec: number[],
  user: PolicyUserContext | null | undefined,
  opts: { portalPublicOnly?: boolean; projectId?: string; topK?: number } = {}
): RagHit[] {
  const topK = opts.topK ?? 5;
  const queryTerms = normalizeVietnameseText(query).split(" ").filter(Boolean);

  // 1. Tiền lọc RBAC tuyệt đối trước khi tính điểm
  const permitted = chunks.filter((c) => isChunkPermittedForUser(c, user, opts));
  if (permitted.length === 0) return [];

  // 2. Tính điểm Keyword (tsvector rank hoặc term overlap) và Vector Cosine
  const scored = permitted.map((chunk) => {
    const haystack = normalizeVietnameseText(`${chunk.title} ${chunk.content}`);
    let overlapHits = 0;
    for (const term of queryTerms) {
      if (haystack.includes(term)) overlapHits += 1;
    }
    const localKwScore = queryTerms.length > 0 ? overlapHits / queryTerms.length : 0;
    const kwScore = Math.max(chunk.keywordRank ?? 0, localKwScore);

    const emb =
      Array.isArray(chunk.embeddingJson) && chunk.embeddingJson.length === queryVec.length
        ? chunk.embeddingJson
        : computeDeterministicEmbedding(`${chunk.title} ${chunk.content}`, queryVec.length);
    const vecScore = Math.max(0, cosineSimilarity(queryVec, emb));

    return { chunk, kwScore, vecScore };
  });

  // 3. Reciprocal Rank Fusion (RRF, k = 60) + trọng số chất lượng
  const byKw = [...scored].sort((a, b) => b.kwScore - a.kwScore);
  const byVec = [...scored].sort((a, b) => b.vecScore - a.vecScore);
  const kwRankMap = new Map(byKw.map((item, idx) => [item.chunk.id, idx + 1]));
  const vecRankMap = new Map(byVec.map((item, idx) => [item.chunk.id, idx + 1]));

  const k = 60;
  return scored
    .map((item) => {
      const rKw = kwRankMap.get(item.chunk.id) ?? scored.length;
      const rVec = vecRankMap.get(item.chunk.id) ?? scored.length;
      const rrf = 1 / (k + rKw) + 1 / (k + rVec);
      const relevance = item.kwScore * 0.55 + item.vecScore * 0.45;
      const finalScore = Number((relevance * 0.85 + rrf * 10 * 0.15).toFixed(4));

      return {
        chunkId: item.chunk.id,
        sourceType: item.chunk.sourceType,
        sourceId: item.chunk.sourceId,
        projectId: item.chunk.projectId,
        title: item.chunk.title,
        excerpt: item.chunk.content.slice(0, 260),
        visibilityScope: item.chunk.visibilityScope,
        score: finalScore,
      };
    })
    .filter((h) => h.score > 0.05)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

export async function indexDocumentChunk(input: {
  projectId: string | null;
  sourceType: "TASK" | "PROJECT_DOC" | "PUBLIC_KB" | "TICKET";
  sourceId: string;
  title: string;
  content: string;
  visibilityScope: "PROJECT" | "PUBLIC_KB" | "ORG";
  isInternalOnly?: boolean;
}): Promise<number> {
  const pieces = chunkDocument(input.content);
  let count = 0;

  for (let i = 0; i < pieces.length; i++) {
    const piece = pieces[i];
    const chunkHash = crypto
      .createHash("sha256")
      .update(`${input.sourceType}:${input.sourceId}:${i}:${input.title}:${piece}`)
      .digest("hex");

    const embedding = await sovereignAi.embedText(`${input.title}\n${piece}`);
    const id = `chk_${crypto.createHash("md5").update(`${input.sourceType}:${input.sourceId}:${i}`).digest("hex")}`;

    await prisma.$executeRawUnsafe(
      `INSERT INTO "AiDocumentChunk" (
        "id", "projectId", "sourceType", "sourceId", "chunkIndex",
        "title", "content", "visibilityScope", "isInternalOnly",
        "embeddingJson", "embeddingModel", "chunkHash", "searchVector", "updatedAt"
      ) VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9,
        $10::jsonb, $11, $12,
        pg_catalog.to_tsvector('simple', public.kz_immutable_unaccent($6 || ' ' || $7)),
        NOW()
      )
      ON CONFLICT ("sourceType", "sourceId", "chunkIndex") DO UPDATE SET
        "title" = EXCLUDED."title",
        "content" = EXCLUDED."content",
        "visibilityScope" = EXCLUDED."visibilityScope",
        "isInternalOnly" = EXCLUDED."isInternalOnly",
        "embeddingJson" = EXCLUDED."embeddingJson",
        "chunkHash" = EXCLUDED."chunkHash",
        "searchVector" = EXCLUDED."searchVector",
        "updatedAt" = NOW()`,
      id,
      input.projectId,
      input.sourceType,
      input.sourceId,
      i,
      input.title,
      piece,
      input.visibilityScope,
      Boolean(input.isInternalOnly),
      JSON.stringify(embedding),
      process.env.OLLAMA_EMBED_MODEL || "bge-m3-local",
      chunkHash
    );
    count += 1;
  }

  return count;
}

export async function queryHybridRag(input: {
  query: string;
  user: PolicyUserContext | null | undefined;
  projectId?: string;
  portalPublicOnly?: boolean;
  topK?: number;
}): Promise<{
  query: string;
  answer: string;
  citations: RagHit[];
  provider: string;
  fallbackUsed: boolean;
}> {
  const clause = FieldPolicyGuard.buildAiWhereClause(input.user, {
    portalPublicOnly: input.portalPublicOnly,
    projectId: input.projectId,
  });

  if (clause.sql === "1 = 0") {
    return {
      query: input.query,
      answer: "Không tìm thấy tài liệu nào trong phạm vi quyền truy cập của bạn.",
      citations: [],
      provider: "local-heuristic",
      fallbackUsed: false,
    };
  }

  const queryVec = await sovereignAi.embedText(input.query);
  const queryParamIdx = clause.params.length + 1;
  const rows = await prisma.$queryRawUnsafe<
    Array<{
      id: string;
      projectId: string | null;
      sourceType: string;
      sourceId: string;
      title: string;
      content: string;
      visibilityScope: string;
      isInternalOnly: boolean;
      embeddingJson: number[] | null;
      kwRank: number;
    }>
  >(
    `SELECT
      "id", "projectId", "sourceType", "sourceId", "title", "content",
      "visibilityScope", "isInternalOnly", "embeddingJson",
      COALESCE(
        ts_rank_cd(
          "searchVector",
          plainto_tsquery('simple', public.kz_immutable_unaccent($${queryParamIdx}))
        ),
        0
      )::double precision AS "kwRank"
     FROM "AiDocumentChunk"
     WHERE ${clause.sql}
     ORDER BY "kwRank" DESC, "updatedAt" DESC
     LIMIT 60`,
    ...clause.params,
    input.query
  );

  const normalizedRows: RagChunkRecord[] = rows.map((r) => ({
    ...r,
    embeddingJson: Array.isArray(r.embeddingJson) ? r.embeddingJson : null,
    keywordRank: Number(r.kwRank || 0),
  }));

  const citations = rankChunksWithRbacGuard(
    normalizedRows,
    input.query,
    queryVec,
    input.user,
    {
      portalPublicOnly: input.portalPublicOnly,
      projectId: input.projectId,
      topK: input.topK ?? 5,
    }
  );

  if (citations.length === 0) {
    return {
      query: input.query,
      answer: "Không tìm thấy tài liệu phù hợp trong phạm vi quyền truy cập hiện tại.",
      citations: [],
      provider: "local-heuristic",
      fallbackUsed: false,
    };
  }

  const topSummary = citations
    .slice(0, 3)
    .map((c, idx) => `${idx + 1}. **${c.title}**: ${c.excerpt}`)
    .join("\n");

  return {
    query: input.query,
    answer: `Tổng hợp từ ${citations.length} nguồn tri thức được phép truy cập:\n${topSummary}`,
    citations,
    provider: sovereignAi.getStatus().activeProvider,
    fallbackUsed: false,
  };
}
