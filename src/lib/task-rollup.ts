export type HierarchyLevel = 1 | 2 | 3;

export interface RollupChildTask {
  id: string;
  status: string;
  storyPoints?: number | null;
  estimatedHours?: number | null;
  progressPercent?: number | null;
}

export interface RollupSubtaskItem {
  id?: string;
  done: boolean;
  estimatedHours?: number | null;
}

export interface RollupNodeState {
  id: string;
  status: string;
  storyPoints?: number | null;
  estimatedHours?: number | null;
  progressPercent?: number | null;
}

export interface ComputedRollupMetrics {
  progressPercent: number;
  storyPoints: number | null;
  estimatedHours: number | null;
}

export interface RollupPersistenceClient {
  task: {
    findMany(args: {
      where: Record<string, unknown>;
      select?: Record<string, unknown>;
      include?: Record<string, unknown>;
    }): Promise<any[]>;
    findFirst(args: {
      where: Record<string, unknown>;
      select?: Record<string, unknown>;
    }): Promise<any | null>;
    update(args: {
      where: { id: string };
      data: Record<string, unknown>;
    }): Promise<any>;
  };
}

/**
 * Chuẩn hóa nhãn cho PostgreSQL `ltree` — chỉ cho phép ký tự `[A-Za-z0-9_-]`.
 */
export function sanitizeLtreeLabel(rawId: string): string {
  const cleaned = rawId.trim().replace(/[^A-Za-z0-9_-]/g, "_");
  return cleaned || "node";
}

export function isValidHierarchyLevel(level: unknown): level is HierarchyLevel {
  return level === 1 || level === 2 || level === 3;
}

export function inferHierarchyLevelFromType(type?: string | null): HierarchyLevel {
  const upper = (type ?? "TASK").toUpperCase();
  if (upper === "EPIC") return 1;
  if (upper === "STORY") return 2;
  return 3;
}

export function buildChildHierarchyPath(
  parentPath: string | null | undefined,
  taskId: string
): string {
  const selfLabel = sanitizeLtreeLabel(taskId);
  const cleanParent = (parentPath ?? "").trim();
  return cleanParent ? `${cleanParent}.${selfLabel}` : selfLabel;
}

/**
 * Trích xuất danh sách nhãn tổ tiên từ dưới lên trên (con gần nhất -> Story -> Epic gốc).
 */
export function extractAncestorIdsFromPath(
  hierarchyPath: string | null | undefined,
  selfTaskId: string
): string[] {
  if (!hierarchyPath) return [];
  const segments = hierarchyPath.split(".").filter(Boolean);
  if (segments.length === 0) return [];
  const selfLabel = sanitizeLtreeLabel(selfTaskId);
  const withoutSelf =
    segments[segments.length - 1] === selfLabel ? segments.slice(0, -1) : segments;
  return withoutSelf.slice().reverse();
}

export type HierarchyValidationResult =
  | {
      ok: true;
      hierarchyLevel: HierarchyLevel;
      hierarchyPath: string;
    }
  | {
      ok: false;
      status: 400 | 422;
      code:
        | "INVALID_HIERARCHY_LEVEL"
        | "HIERARCHY_CYCLE_DETECTED"
        | "MAX_HIERARCHY_DEPTH_EXCEEDED";
      error: string;
    };

/**
 * Kiểm tra tính hợp lệ khi đặt hoặc đổi cha WBS (`parentId` & `hierarchyLevel`):
 * - Ràng buộc `hierarchyLevel` thuộc `1..3` (1 = EPIC, 2 = STORY, 3 = TASK/BUG; tầng 4 là Subtask).
 * - Chặn tự làm cha chính mình và chặn chu trình cây (`parent` nằm trong cây con của `taskId`).
 * - Chặn vượt quá độ sâu 3 tầng trên bảng `Task` (bao gồm cả độ sâu cây con hiện có của nút đang di chuyển).
 */
export function validateHierarchyPlacement(params: {
  taskId?: string | null;
  requestedLevel?: number | null;
  taskType?: string | null;
  parentTask?: {
    id: string;
    hierarchyLevel: number;
    hierarchyPath: string;
  } | null;
  currentMaxSubtreeDepthOffset?: number; // 0 nếu không có con, 1 nếu có con trực tiếp, 2 nếu có cháu
}): HierarchyValidationResult {
  const {
    taskId,
    requestedLevel,
    taskType,
    parentTask,
    currentMaxSubtreeDepthOffset = 0,
  } = params;

  if (
    requestedLevel !== undefined &&
    requestedLevel !== null &&
    !isValidHierarchyLevel(requestedLevel)
  ) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_HIERARCHY_LEVEL",
      error: "Cấp phân rã WBS (hierarchyLevel) phải nằm trong khoảng 1..3 (1=EPIC, 2=STORY, 3=TASK)",
    };
  }

  // Trường hợp nút gốc (parentId === null)
  if (!parentTask) {
    const resolvedLevel: HierarchyLevel =
      requestedLevel !== undefined && requestedLevel !== null
        ? (requestedLevel as HierarchyLevel)
        : inferHierarchyLevelFromType(taskType);

    if (resolvedLevel + currentMaxSubtreeDepthOffset > 3) {
      return {
        ok: false,
        status: 422,
        code: "MAX_HIERARCHY_DEPTH_EXCEEDED",
        error: "Độ sâu cây công việc vượt quá giới hạn tối đa 3 tầng Task (Epic -> Story -> Task)",
      };
    }

    return {
      ok: true,
      hierarchyLevel: resolvedLevel,
      hierarchyPath: taskId ? buildChildHierarchyPath(null, taskId) : "",
    };
  }

  // Kiểm tra tự tham chiếu hoặc chu trình cây
  if (taskId) {
    if (parentTask.id === taskId) {
      return {
        ok: false,
        status: 422,
        code: "HIERARCHY_CYCLE_DETECTED",
        error: "Công việc không thể chọn chính mình làm công việc cha",
      };
    }

    const selfLabel = sanitizeLtreeLabel(taskId);
    const parentSegments = (parentTask.hierarchyPath || "")
      .split(".")
      .filter(Boolean);
    if (parentSegments.includes(selfLabel)) {
      return {
        ok: false,
        status: 422,
        code: "HIERARCHY_CYCLE_DETECTED",
        error: "Không thể chuyển công việc vào bên dưới chính nhánh con của nó (phát hiện chu trình WBS)",
      };
    }

    if (parentSegments.length >= 3) {
      return {
        ok: false,
        status: 422,
        code: "MAX_HIERARCHY_DEPTH_EXCEEDED",
        error: "Độ sâu cây WBS không được vượt quá 3 tầng trên bảng Task (tầng 4 sử dụng Subtask)",
      };
    }
  }

  if (parentTask.hierarchyLevel >= 3) {
    return {
      ok: false,
      status: 422,
      code: "MAX_HIERARCHY_DEPTH_EXCEEDED",
      error: "Không thể gắn thêm Task con dưới đầu việc cấp 3 (hãy sử dụng Subtask cho tầng 4)",
    };
  }

  const minChildLevel = Math.min(3, parentTask.hierarchyLevel + 1) as HierarchyLevel;
  const inferred = inferHierarchyLevelFromType(taskType);
  const resolvedLevel: HierarchyLevel =
    requestedLevel !== undefined && requestedLevel !== null
      ? (requestedLevel as HierarchyLevel)
      : (Math.max(minChildLevel, inferred) as HierarchyLevel);

  if (resolvedLevel <= parentTask.hierarchyLevel || resolvedLevel > 3) {
    return {
      ok: false,
      status: 422,
      code: "MAX_HIERARCHY_DEPTH_EXCEEDED",
      error: `Cấp công việc con (${resolvedLevel}) phải lớn hơn cấp công việc cha (${parentTask.hierarchyLevel}) và không vượt quá 3`,
    };
  }

  const parentDepth = (parentTask.hierarchyPath || "").split(".").filter(Boolean).length || 1;
  if (parentDepth + 1 + currentMaxSubtreeDepthOffset > 3) {
    return {
      ok: false,
      status: 422,
      code: "MAX_HIERARCHY_DEPTH_EXCEEDED",
      error: "Di chuyển nhánh này sẽ làm cây con vượt quá giới hạn 3 tầng WBS",
    };
  }

  const parentEffectivePath =
    parentTask.hierarchyPath?.trim() || sanitizeLtreeLabel(parentTask.id);

  return {
    ok: true,
    hierarchyLevel: resolvedLevel,
    hierarchyPath: taskId
      ? buildChildHierarchyPath(parentEffectivePath, taskId)
      : parentEffectivePath,
  };
}

function roundTwoDecimals(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function resolveChildWeight(child: RollupChildTask): number {
  if (typeof child.storyPoints === "number" && child.storyPoints > 0) {
    return child.storyPoints;
  }
  if (typeof child.estimatedHours === "number" && child.estimatedHours > 0) {
    return child.estimatedHours;
  }
  return 1;
}

/**
 * Tính toán thuần hàm tiến độ & định lượng cuộn của 1 nút WBS (`BR-01`, `BR-02`):
 * - Loại trừ hoàn toàn các công việc con có `status === "CANCELLED"`.
 * - Hỗ trợ cuộn từ tầng 4 (`Subtask`) lên `Task`, từ `Task` lên `Story`, và từ `Story` lên `Epic`.
 */
export function computeNodeRollup(
  node: RollupNodeState,
  directChildren: readonly RollupChildTask[],
  subtasks: readonly RollupSubtaskItem[] = []
): ComputedRollupMetrics {
  const activeChildren = directChildren.filter((c) => c.status !== "CANCELLED");

  // 1. Trường hợp nút không có phần tử con Task đang hoạt động (Lá hoặc mọi con đều đã CANCELLED)
  if (activeChildren.length === 0) {
    if (node.status === "CANCELLED") {
      return {
        progressPercent: 0,
        storyPoints: node.storyPoints ?? null,
        estimatedHours: node.estimatedHours ?? null,
      };
    }

    if (node.status === "DONE") {
      return {
        progressPercent: 100,
        storyPoints: node.storyPoints ?? null,
        estimatedHours: node.estimatedHours ?? null,
      };
    }

    if (subtasks.length > 0) {
      let totalSubWeight = 0;
      let doneSubWeight = 0;
      for (let i = 0; i < subtasks.length; i++) {
        const sub = subtasks[i];
        const w =
          typeof sub.estimatedHours === "number" && sub.estimatedHours > 0
            ? sub.estimatedHours
            : 1;
        totalSubWeight += w;
        if (sub.done) {
          doneSubWeight += w;
        }
      }
      const pct =
        totalSubWeight > 0
          ? Math.min(100, Math.max(0, roundTwoDecimals((doneSubWeight / totalSubWeight) * 100)))
          : 0;
      return {
        progressPercent: pct,
        storyPoints: node.storyPoints ?? null,
        estimatedHours: node.estimatedHours ?? null,
      };
    }

    return {
      progressPercent: 0,
      storyPoints: node.storyPoints ?? null,
      estimatedHours: node.estimatedHours ?? null,
    };
  }

  // 2. Trường hợp nút cha (Story / Epic) có ít nhất 1 phần tử con chưa bị CANCELLED
  let totalWeight = 0;
  let weightedCompleted = 0;
  let sumPoints = 0;
  let hasAnyPoints = false;
  let sumHours = 0;
  let hasAnyHours = false;

  for (let i = 0; i < activeChildren.length; i++) {
    const child = activeChildren[i];
    const w = resolveChildWeight(child);
    const childPct =
      child.status === "DONE"
        ? 100
        : Math.min(100, Math.max(0, Number(child.progressPercent ?? 0)));

    totalWeight += w;
    weightedCompleted += (childPct / 100) * w;

    if (typeof child.storyPoints === "number") {
      hasAnyPoints = true;
      sumPoints += child.storyPoints;
    }
    if (typeof child.estimatedHours === "number") {
      hasAnyHours = true;
      sumHours += child.estimatedHours;
    }
  }

  const progressPercent =
    node.status === "CANCELLED"
      ? 0
      : totalWeight > 0
        ? Math.min(100, Math.max(0, roundTwoDecimals((weightedCompleted / totalWeight) * 100)))
        : 0;

  const rolledStoryPoints =
    sumPoints > 0 || hasAnyPoints ? Math.round(sumPoints) : (node.storyPoints ?? null);
  const rolledEstimatedHours =
    sumHours > 0 || hasAnyHours
      ? roundTwoDecimals(sumHours)
      : (node.estimatedHours ?? null);

  return {
    progressPercent,
    storyPoints: rolledStoryPoints,
    estimatedHours: rolledEstimatedHours,
  };
}

/**
 * Thu thập đầy đủ chuỗi `parentId` từ nút xuất phát ngược lên gốc (tối đa 5 bước an toàn chống vòng lặp).
 */
export async function collectAncestorChainIds(
  tx: RollupPersistenceClient,
  projectId: string,
  seedTaskIds: readonly (string | null | undefined)[]
): Promise<string[]> {
  const orderedIds: string[] = [];
  const seen = new Set<string>();

  for (const rawId of seedTaskIds) {
    let cursorId = rawId ?? null;
    let safety = 0;
    while (cursorId && !seen.has(cursorId) && safety < 6) {
      seen.add(cursorId);
      orderedIds.push(cursorId);
      safety += 1;

      const row = await tx.task.findFirst({
        where: { id: cursorId, projectId },
        select: { parentId: true },
      });
      cursorId = row?.parentId ?? null;
    }
  }

  return orderedIds;
}

/**
 * Cập nhật dây chuyền `hierarchyPath` và `hierarchyLevel` cho toàn bộ nhánh con khi nút cha đổi vị trí trên cây.
 */
export async function cascadeDescendantHierarchyPaths(
  tx: RollupPersistenceClient,
  projectId: string,
  oldPrefix: string,
  newPrefix: string
): Promise<number> {
  if (!oldPrefix || oldPrefix === newPrefix) return 0;

  const descendants = await tx.task.findMany({
    where: {
      projectId,
      hierarchyPath: { startsWith: `${oldPrefix}.` },
    },
    select: { id: true, hierarchyPath: true },
  });

  for (const desc of descendants) {
    const suffix = String(desc.hierarchyPath).slice(oldPrefix.length);
    const updatedPath = `${newPrefix}${suffix}`;
    const updatedDepth = Math.min(3, Math.max(1, updatedPath.split(".").filter(Boolean).length));
    await tx.task.update({
      where: { id: desc.id },
      data: {
        hierarchyPath: updatedPath,
        hierarchyLevel: updatedDepth,
      },
    });
  }

  return descendants.length;
}

/**
 * Cuộn ngược `progressPercent`, `storyPoints` và `estimatedHours` từ dưới lên (`Task -> Story -> Epic`)
 * ngay bên trong giao dịch Prisma, loại trừ tuyệt đối `status === "CANCELLED"` (`BR-01`, `BR-02`).
 */
export async function recomputeAncestorsRollup(
  tx: RollupPersistenceClient,
  projectId: string,
  targetAndAncestorIds: readonly string[]
): Promise<Record<string, ComputedRollupMetrics>> {
  const uniqueIds = Array.from(new Set(targetAndAncestorIds.filter(Boolean)));
  if (uniqueIds.length === 0) return {};

  const fullChainIds = await collectAncestorChainIds(tx, projectId, uniqueIds);
  if (fullChainIds.length === 0) return {};

  const nodes = await tx.task.findMany({
    where: {
      projectId,
      id: { in: fullChainIds },
    },
    select: {
      id: true,
      status: true,
      hierarchyLevel: true,
      hierarchyPath: true,
      storyPoints: true,
      estimatedHours: true,
      progressPercent: true,
      subtasks: {
        select: {
          id: true,
          done: true,
          estimatedHours: true,
        },
      },
    },
  });

  if (nodes.length === 0) return {};

  // Sắp xếp từ dưới lên trên (độ sâu đường dẫn giảm dần -> hierarchyLevel giảm dần)
  nodes.sort((a: any, b: any) => {
    const depthA = String(a.hierarchyPath || "").split(".").filter(Boolean).length;
    const depthB = String(b.hierarchyPath || "").split(".").filter(Boolean).length;
    if (depthB !== depthA) return depthB - depthA;
    return (b.hierarchyLevel ?? 3) - (a.hierarchyLevel ?? 3);
  });

  const updatedMetrics: Record<string, ComputedRollupMetrics> = {};

  for (const node of nodes) {
    const directChildren = await tx.task.findMany({
      where: {
        projectId,
        parentId: node.id,
      },
      select: {
        id: true,
        status: true,
        storyPoints: true,
        estimatedHours: true,
        progressPercent: true,
      },
    });

    // Áp dụng ngay kết quả vừa tính của các nút con trong cùng lượt cuộn
    const hydratedChildren: RollupChildTask[] = directChildren.map((child: any) => {
      const fresh = updatedMetrics[child.id];
      if (!fresh) return child;
      return {
        ...child,
        progressPercent: fresh.progressPercent,
        storyPoints: fresh.storyPoints,
        estimatedHours: fresh.estimatedHours,
      };
    });

    const computed = computeNodeRollup(node, hydratedChildren, node.subtasks ?? []);
    updatedMetrics[node.id] = computed;

    const changed =
      computed.progressPercent !== node.progressPercent ||
      computed.storyPoints !== node.storyPoints ||
      computed.estimatedHours !== node.estimatedHours;

    if (changed) {
      await tx.task.update({
        where: { id: node.id },
        data: {
          progressPercent: computed.progressPercent,
          storyPoints: computed.storyPoints,
          estimatedHours: computed.estimatedHours,
        },
      });
    }
  }

  return updatedMetrics;
}
