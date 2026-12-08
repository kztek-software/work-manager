export const DEPENDENCY_TYPES = [
  "FINISH_TO_START",
  "START_TO_START",
  "FINISH_TO_FINISH",
  "RELATES_TO",
] as const;

export type DependencyType = (typeof DEPENDENCY_TYPES)[number];

export interface DagTaskNode {
  id: string;
  code: string; // Mã hiển thị chuẩn: `${projectKey}-${task.number}` (VD: "KZ-10")
  status: string;
  startedAt?: Date | string | null;
  dueDate?: Date | string | null;
  estimatedHours?: number | null;
}

export interface DagEdge {
  blockerTaskId: string;
  blockedTaskId: string;
  type: DependencyType;
  lagDays?: number;
}

export type CycleCheckResult =
  | { hasCycle: false }
  | {
      hasCycle: true;
      cycleTaskIds: string[];
      cycleCodes: string[]; // VD: ["KZ-10", "KZ-12", "KZ-15", "KZ-10"]
    };

export interface BlockedStateResult {
  isBlocked: boolean;
  activeBlockerIds: string[];
  activeBlockerCodes: string[];
}

export interface CriticalPathNodeMetric {
  taskId: string;
  code: string;
  durationDays: number;
  earliestStart: number; // ES (ngày tương đối tính từ mốc 0 dự án)
  earliestFinish: number; // EF = ES + durationDays
  latestStart: number; // LS = LF - durationDays
  latestFinish: number; // LF
  totalFloat: number; // LS - ES (=== 0 và thuộc chuỗi dự án => isCritical)
  isCritical: boolean;
}

export interface CriticalPathResult {
  projectDurationDays: number;
  criticalTaskIds: string[];
  criticalCodes: string[];
  metricsByTaskId: Record<string, CriticalPathNodeMetric>;
}

const MS_PER_DAY = 86_400_000;

export function isSchedulingDependencyType(type: DependencyType | string): boolean {
  return (
    type === "FINISH_TO_START" ||
    type === "START_TO_START" ||
    type === "FINISH_TO_FINISH"
  );
}

/**
 * Phát hiện chu trình phụ thuộc trực tiếp hoặc bắc cầu (A -> B -> C -> A)
 * bằng thuật toán Duyệt Chiều Sâu Có Hướng không đệ quy O(V + E) (< 15ms cho hàng nghìn đỉnh).
 */
export function detectDependencyCycle(
  nodes: readonly DagTaskNode[],
  existingEdges: readonly DagEdge[],
  proposedEdge: DagEdge
): CycleCheckResult {
  const codeById = new Map<string, string>();
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    codeById.set(n.id, n.code || n.id);
  }

  const u = proposedEdge.blockerTaskId;
  const v = proposedEdge.blockedTaskId;

  // 1. Kiểm tra tự phụ thuộc chính mình O(1)
  if (u === v) {
    const selfCode = codeById.get(u) ?? u;
    return {
      hasCycle: true,
      cycleTaskIds: [u, u],
      cycleCodes: [selfCode, selfCode],
    };
  }

  // 2. Cạnh tham khảo thông tin RELATES_TO không tạo cung chặn tiến độ trên DAG
  if (!isSchedulingDependencyType(proposedEdge.type)) {
    return { hasCycle: false };
  }

  // 3. Dựng danh sách kề cho các cạnh phụ thuộc tiến độ hiện hữu
  const adj = new Map<string, string[]>();
  for (let i = 0; i < existingEdges.length; i++) {
    const edge = existingEdges[i];
    if (!isSchedulingDependencyType(edge.type)) continue;
    let list = adj.get(edge.blockerTaskId);
    if (!list) {
      list = [];
      adj.set(edge.blockerTaskId, list);
    }
    list.push(edge.blockedTaskId);
  }

  // 4. Directed Reachability DFS không đệ quy từ v tìm đường tới u
  //    Chu trình xuất hiện khi và chỉ khi đã tồn tại đường đi có hướng v -> ... -> u.
  const visited = new Set<string>([v]);
  const parent = new Map<string, string>();
  const stack: string[] = [v];

  while (stack.length > 0) {
    const curr = stack.pop()!;
    const neighbors = adj.get(curr);
    if (!neighbors) continue;

    for (let i = neighbors.length - 1; i >= 0; i--) {
      const nxt = neighbors[i];
      if (nxt === u) {
        // Truy vết đường đi v -> ... -> curr -> u, sau đó khép vòng bằng cung đề xuất u -> v
        const reversePath: string[] = [u];
        let step: string | undefined = curr;
        while (step !== undefined) {
          reversePath.push(step);
          if (step === v) break;
          step = parent.get(step);
        }
        const cycleTaskIds = reversePath.reverse();
        cycleTaskIds.push(v);

        return {
          hasCycle: true,
          cycleTaskIds,
          cycleCodes: cycleTaskIds.map((id) => codeById.get(id) ?? id),
        };
      }

      if (!visited.has(nxt)) {
        visited.add(nxt);
        parent.set(nxt, curr);
        stack.push(nxt);
      }
    }
  }

  return { hasCycle: false };
}

function getTaskNodeFromLookup(
  lookup: ReadonlyMap<string, DagTaskNode> | Record<string, DagTaskNode>,
  taskId: string
): DagTaskNode | undefined {
  if (lookup instanceof Map) {
    return lookup.get(taskId);
  }
  return (lookup as Record<string, DagTaskNode>)[taskId];
}

/**
 * Xác định trạng thái bị chặn tiến độ (`BR-03`) của một đầu việc dựa trên các cạnh đi vào.
 * Công việc ở trạng thái DONE hoặc CANCELLED không còn gây chặn các việc đứng sau.
 */
export function computeBlockedState(
  taskId: string,
  edges: readonly DagEdge[],
  tasksById: ReadonlyMap<string, DagTaskNode> | Record<string, DagTaskNode>
): BlockedStateResult {
  const seenBlockers = new Set<string>();
  const activeBlockerIds: string[] = [];
  const activeBlockerCodes: string[] = [];

  for (let i = 0; i < edges.length; i++) {
    const edge = edges[i];
    if (edge.blockedTaskId !== taskId) continue;
    if (edge.type === "RELATES_TO") continue;

    const blocker = getTaskNodeFromLookup(tasksById, edge.blockerTaskId);
    if (!blocker) continue;

    let blocksTarget = false;
    if (edge.type === "FINISH_TO_START" || edge.type === "FINISH_TO_FINISH") {
      blocksTarget = blocker.status !== "DONE" && blocker.status !== "CANCELLED";
    } else if (edge.type === "START_TO_START") {
      blocksTarget = blocker.status === "BACKLOG" || blocker.status === "TODO";
    }

    if (blocksTarget && !seenBlockers.has(blocker.id)) {
      seenBlockers.add(blocker.id);
      activeBlockerIds.push(blocker.id);
      activeBlockerCodes.push(blocker.code || blocker.id);
    }
  }

  return {
    isBlocked: activeBlockerIds.length > 0,
    activeBlockerIds,
    activeBlockerCodes,
  };
}

function computeTaskDurationDays(node: DagTaskNode): number {
  if (node.startedAt && node.dueDate) {
    const startMs =
      node.startedAt instanceof Date
        ? node.startedAt.getTime()
        : new Date(node.startedAt).getTime();
    const dueMs =
      node.dueDate instanceof Date
        ? node.dueDate.getTime()
        : new Date(node.dueDate).getTime();

    if (!Number.isNaN(startMs) && !Number.isNaN(dueMs) && dueMs >= startMs) {
      return Math.max(1, Math.ceil((dueMs - startMs) / MS_PER_DAY));
    }
  }

  if (typeof node.estimatedHours === "number" && node.estimatedHours > 0) {
    return Math.max(1, Math.ceil(node.estimatedHours / 8));
  }

  return 1;
}

function roundMetric(val: number): number {
  const rounded = Math.round(val * 1000) / 1000;
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Tính toán Đường Găng (Critical Path Method — Forward & Backward Pass O(V + E)).
 * Loại trừ hoàn toàn các đỉnh có `status === "CANCELLED"` theo BR-02.
 */
export function computeCriticalPath(
  nodes: readonly DagTaskNode[],
  edges: readonly DagEdge[]
): CriticalPathResult {
  const activeNodes = nodes.filter((n) => n.status !== "CANCELLED");
  if (activeNodes.length === 0) {
    return {
      projectDurationDays: 0,
      criticalTaskIds: [],
      criticalCodes: [],
      metricsByTaskId: {},
    };
  }

  const nodeById = new Map<string, DagTaskNode>();
  const durationById = new Map<string, number>();
  const inDegree = new Map<string, number>();
  const outEdges = new Map<string, DagEdge[]>();
  const inEdges = new Map<string, DagEdge[]>();

  for (let i = 0; i < activeNodes.length; i++) {
    const n = activeNodes[i];
    nodeById.set(n.id, n);
    durationById.set(n.id, computeTaskDurationDays(n));
    inDegree.set(n.id, 0);
    outEdges.set(n.id, []);
    inEdges.set(n.id, []);
  }

  for (let i = 0; i < edges.length; i++) {
    const edge = edges[i];
    if (!isSchedulingDependencyType(edge.type)) continue;
    if (!nodeById.has(edge.blockerTaskId) || !nodeById.has(edge.blockedTaskId)) continue;

    outEdges.get(edge.blockerTaskId)!.push(edge);
    inEdges.get(edge.blockedTaskId)!.push(edge);
    inDegree.set(edge.blockedTaskId, (inDegree.get(edge.blockedTaskId) ?? 0) + 1);
  }

  // Sắp xếp tô-pô Kahn O(V + E)
  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const topoOrder: string[] = [];
  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    topoOrder.push(u);
    const outgoing = outEdges.get(u)!;
    for (let i = 0; i < outgoing.length; i++) {
      const v = outgoing[i].blockedTaskId;
      const nextDeg = (inDegree.get(v) ?? 0) - 1;
      inDegree.set(v, nextDeg);
      if (nextDeg === 0) queue.push(v);
    }
  }

  if (topoOrder.length !== activeNodes.length) {
    throw new Error("DAG_CORRUPTED_CYCLE");
  }

  // Forward Pass: tính Earliest Start (ES) & Earliest Finish (EF)
  const esById = new Map<string, number>();
  const efById = new Map<string, number>();
  let projectDurationDays = 0;

  for (let i = 0; i < topoOrder.length; i++) {
    const u = topoOrder[i];
    const durU = durationById.get(u)!;
    const incoming = inEdges.get(u)!;

    let es = 0;
    for (let j = 0; j < incoming.length; j++) {
      const edge = incoming[j];
      const p = edge.blockerTaskId;
      const esP = esById.get(p) ?? 0;
      const efP = efById.get(p) ?? 0;
      const lag = edge.lagDays ?? 0;

      let candidateEs = 0;
      if (edge.type === "FINISH_TO_START") {
        candidateEs = efP + lag;
      } else if (edge.type === "START_TO_START") {
        candidateEs = esP + lag;
      } else if (edge.type === "FINISH_TO_FINISH") {
        candidateEs = efP + lag - durU;
      }
      if (candidateEs > es) {
        es = candidateEs;
      }
    }

    es = Math.max(0, roundMetric(es));
    const ef = roundMetric(es + durU);
    esById.set(u, es);
    efById.set(u, ef);
    if (ef > projectDurationDays) {
      projectDurationDays = ef;
    }
  }

  // Backward Pass: tính Latest Finish (LF), Latest Start (LS) & Total Float
  const lfById = new Map<string, number>();
  const lsById = new Map<string, number>();

  for (let i = topoOrder.length - 1; i >= 0; i--) {
    const p = topoOrder[i];
    const durP = durationById.get(p)!;
    const outgoing = outEdges.get(p)!;

    let lf = projectDurationDays;
    for (let j = 0; j < outgoing.length; j++) {
      const edge = outgoing[j];
      const u = edge.blockedTaskId;
      const lsU = lsById.get(u) ?? projectDurationDays;
      const lfU = lfById.get(u) ?? projectDurationDays;
      const lag = edge.lagDays ?? 0;

      let candidateLf = projectDurationDays;
      if (edge.type === "FINISH_TO_START") {
        candidateLf = lsU - lag;
      } else if (edge.type === "START_TO_START") {
        candidateLf = lsU - lag + durP;
      } else if (edge.type === "FINISH_TO_FINISH") {
        candidateLf = lfU - lag;
      }

      if (candidateLf < lf) {
        lf = candidateLf;
      }
    }

    lf = roundMetric(lf);
    const ls = roundMetric(lf - durP);
    lfById.set(p, lf);
    lsById.set(p, ls);
  }

  const metricsByTaskId: Record<string, CriticalPathNodeMetric> = {};
  const criticalTaskIds: string[] = [];
  const criticalCodes: string[] = [];

  for (let i = 0; i < topoOrder.length; i++) {
    const id = topoOrder[i];
    const node = nodeById.get(id)!;
    const durationDays = durationById.get(id)!;
    const earliestStart = esById.get(id)!;
    const earliestFinish = efById.get(id)!;
    const latestStart = lsById.get(id)!;
    const latestFinish = lfById.get(id)!;
    const totalFloat = roundMetric(latestStart - earliestStart);
    const isCritical = projectDurationDays > 0 && totalFloat === 0;

    metricsByTaskId[id] = {
      taskId: id,
      code: node.code || id,
      durationDays,
      earliestStart,
      earliestFinish,
      latestStart,
      latestFinish,
      totalFloat,
      isCritical,
    };

    if (isCritical) {
      criticalTaskIds.push(id);
      criticalCodes.push(node.code || id);
    }
  }

  return {
    projectDurationDays,
    criticalTaskIds,
    criticalCodes,
    metricsByTaskId,
  };
}
