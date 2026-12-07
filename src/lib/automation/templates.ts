import type {
  AutomationAction,
  AutomationCondition,
  AutomationTriggerType,
} from "@/contracts/wave3-plan10";

export interface AutomationTemplate {
  key: string;
  name: string;
  category: "SLA" | "ASSIGNMENT" | "QUALITY" | "NOTIFICATION" | "WORKFLOW";
  description: string;
  triggerType: AutomationTriggerType;
  triggerConfig: Record<string, unknown>;
  conditions: AutomationCondition[];
  actions: AutomationAction[];
  maxHops: number;
}

/**
 * Thư viện 12 mẫu quy tắc No-Code Automation 1 chạm chuẩn nghiệp vụ KZTEK (PLAN-10).
 */
export const AUTOMATION_TEMPLATES: readonly AutomationTemplate[] = [
  {
    key: "qa_auto_assign_on_review",
    name: "Tự gán QA khi chuyển sang Chờ duyệt (IN_REVIEW)",
    category: "QUALITY",
    description:
      "Khi công việc chuyển trạng thái IN_REVIEW, tự động thông báo nhóm QA và tạo ghi chú kiểm thử.",
    triggerType: "TASK_STATUS_CHANGED",
    triggerConfig: { toStatus: "IN_REVIEW" },
    conditions: [{ field: "status", operator: "EQUALS", value: "IN_REVIEW" }],
    actions: [
      {
        type: "SEND_NOTIFICATION",
        config: {
          title: "Công việc sẵn sàng nghiệm thu QA",
          message: "Một công việc vừa chuyển sang IN_REVIEW, vui lòng kiểm tra.",
          targetRole: "QA",
        },
      },
      {
        type: "ADD_COMMENT",
        config: {
          body: "[Automation] Đã tự động chuyển hàng đợi kiểm thử QA.",
        },
      },
    ],
    maxHops: 3,
  },
  {
    key: "urgent_priority_escalation",
    name: "Báo động tức thì khi việc nâng mức KHẨN (URGENT)",
    category: "NOTIFICATION",
    description:
      "Phát thông báo khẩn và ghi nhận bình luận khi công việc được đặt ưu tiên URGENT.",
    triggerType: "TASK_PRIORITY_CHANGED",
    triggerConfig: { toPriority: "URGENT" },
    conditions: [{ field: "priority", operator: "EQUALS", value: "URGENT" }],
    actions: [
      {
        type: "SEND_NOTIFICATION",
        config: {
          title: "Cảnh báo ưu tiên KHẨN (URGENT)",
          message: "Công việc vừa được nâng lên mức URGENT, cần xử lý ngay.",
          targetRole: "OWNER",
        },
      },
      {
        type: "ADD_COMMENT",
        config: {
          body: "[Automation] Đã kích hoạt cảnh báo ưu tiên URGENT tới quản lý dự án.",
        },
      },
    ],
    maxHops: 3,
  },
  {
    key: "sla_warning_escalate_priority",
    name: "Leo thang SLA sắp quá hạn → nâng URGENT",
    category: "SLA",
    description:
      "Khi có cảnh báo SLA_WARNING cho công việc chưa hoàn thành, tự nâng ưu tiên lên URGENT và báo quản lý.",
    triggerType: "SLA_WARNING",
    triggerConfig: { thresholdPercent: 80 },
    conditions: [{ field: "status", operator: "NOT_EQUALS", value: "DONE" }],
    actions: [
      { type: "UPDATE_PRIORITY", config: { priority: "URGENT" } },
      {
        type: "SEND_NOTIFICATION",
        config: {
          title: "Cảnh báo sắp vi phạm SLA",
          message: "Hồ sơ đã đạt ngưỡng cảnh báo SLA và được tự động nâng mức URGENT.",
          targetRole: "OWNER",
        },
      },
    ],
    maxHops: 3,
  },
  {
    key: "ticket_vip_fast_track",
    name: "Ưu tiên luồng nhanh cho Ticket khách hàng VIP",
    category: "SLA",
    description:
      "Khi khách hàng VIP tạo phiếu báo lỗi, tự động đặt mức URGENT và phát Webhook Zalo/ZNS.",
    triggerType: "TICKET_CREATED",
    triggerConfig: {},
    conditions: [{ field: "customerTier", operator: "EQUALS", value: "VIP" }],
    actions: [
      { type: "UPDATE_PRIORITY", config: { priority: "URGENT" } },
      {
        type: "EMIT_WEBHOOK",
        config: { channel: "zalo-zns", event: "VIP_TICKET_FAST_TRACK" },
      },
    ],
    maxHops: 3,
  },
  {
    key: "deployment_checklist_subtasks",
    name: "Tự tạo Checklist nghiệm thu khi tạo Task triển khai",
    category: "WORKFLOW",
    description:
      "Khi tiêu đề công việc chứa từ khóa 'triển khai' hoặc 'deploy', tự thêm 2 subtask kiểm tra.",
    triggerType: "TASK_CREATED",
    triggerConfig: {},
    conditions: [{ field: "title", operator: "CONTAINS", value: "triển khai" }],
    actions: [
      {
        type: "CREATE_SUBTASK",
        config: { title: "Kiểm tra sao lưu CSDL & phương án Rollback" },
      },
      {
        type: "CREATE_SUBTASK",
        config: { title: "Xác nhận kiểm thử khói (Smoke Test) sau triển khai" },
      },
    ],
    maxHops: 3,
  },
  {
    key: "bug_triage_high_priority",
    name: "Tự gắn ưu tiên CAO cho lỗi BUG sản xuất",
    category: "QUALITY",
    description:
      "Khi tạo công việc loại BUG có chứa 'production' hoặc 'lỗi', tự đặt ưu tiên HIGH và nhắc đính kèm log.",
    triggerType: "TASK_CREATED",
    triggerConfig: {},
    conditions: [{ field: "type", operator: "EQUALS", value: "BUG" }],
    actions: [
      { type: "UPDATE_PRIORITY", config: { priority: "HIGH" } },
      {
        type: "ADD_COMMENT",
        config: {
          body: "[Automation] Vui lòng đính kèm ảnh chụp màn hình (Ctrl+Alt+B) và log hệ thống để rút ngắn thời gian xử lý.",
        },
      },
    ],
    maxHops: 3,
  },
  {
    key: "blocked_task_notify_lead",
    name: "Báo Tech Lead khi công việc bị chặn (DAG Blocked)",
    category: "WORKFLOW",
    description:
      "Khi công việc chuyển trạng thái bị chặn, gửi thông báo ngay tới người phụ trách dự án.",
    triggerType: "TASK_STATUS_CHANGED",
    triggerConfig: {},
    conditions: [{ field: "isBlocked", operator: "EQUALS", value: true }],
    actions: [
      {
        type: "SEND_NOTIFICATION",
        config: {
          title: "Phát hiện công việc bị tắc nghẽn",
          message: "Công việc đang bị chặn bởi phụ thuộc DAG, cần hỗ trợ tháo gỡ.",
          targetRole: "OWNER",
        },
      },
    ],
    maxHops: 3,
  },
  {
    key: "overdue_task_reminder",
    name: "Nhắc hạn tự động khi công việc quá hạn",
    category: "SLA",
    description:
      "Khi kích hoạt cảnh báo quá hạn trên công việc chưa xong, tự gửi nhắc nhở tới người thực hiện.",
    triggerType: "SLA_WARNING",
    triggerConfig: { overdueOnly: true },
    conditions: [{ field: "overdueHours", operator: "GT", value: 0 }],
    actions: [
      {
        type: "SEND_NOTIFICATION",
        config: {
          title: "Nhắc nhở công việc quá hạn",
          message: "Công việc đã vượt thời hạn cam kết, vui lòng cập nhật tiến độ.",
          targetRole: "ASSIGNEE",
        },
      },
    ],
    maxHops: 3,
  },
  {
    key: "reassigned_task_welcome",
    name: "Thông báo tức thì khi bàn giao kỹ sư phụ trách",
    category: "ASSIGNMENT",
    description:
      "Khi công việc được phân công hoặc đổi người thực hiện, gửi thông báo kèm hướng dẫn nhận việc.",
    triggerType: "TASK_ASSIGNED",
    triggerConfig: {},
    conditions: [{ field: "assigneeId", operator: "NOT_EQUALS", value: "" }],
    actions: [
      {
        type: "SEND_NOTIFICATION",
        config: {
          title: "Bạn vừa được phân công công việc mới",
          message: "Vui lòng kiểm tra mô tả và thời hạn hoàn thành.",
          targetRole: "ASSIGNEE",
        },
      },
    ],
    maxHops: 3,
  },
  {
    key: "done_task_qa_summary",
    name: "Ghi nhận biên bản bàn giao khi hoàn thành (DONE)",
    category: "WORKFLOW",
    description:
      "Khi công việc chuyển trạng thái DONE, tự động thêm ghi chú nghiệm thu và phát webhook đồng bộ.",
    triggerType: "TASK_STATUS_CHANGED",
    triggerConfig: { toStatus: "DONE" },
    conditions: [{ field: "status", operator: "EQUALS", value: "DONE" }],
    actions: [
      {
        type: "ADD_COMMENT",
        config: {
          body: "[Automation] Công việc đã hoàn thành (DONE) và sẵn sàng tổng hợp báo cáo tuần.",
        },
      },
      {
        type: "EMIT_WEBHOOK",
        config: { channel: "internal-audit", event: "TASK_COMPLETED" },
      },
    ],
    maxHops: 3,
  },
  {
    key: "comment_urgent_keyword_escalation",
    name: "Nâng ưu tiên khi bình luận có từ khóa 'khẩn'",
    category: "NOTIFICATION",
    description:
      "Khi có bình luận mới chứa từ khóa 'khẩn', tự nâng ưu tiên lên HIGH và gửi thông báo.",
    triggerType: "COMMENT_ADDED",
    triggerConfig: {},
    conditions: [{ field: "commentBody", operator: "CONTAINS", value: "khẩn" }],
    actions: [
      { type: "UPDATE_PRIORITY", config: { priority: "HIGH" } },
      {
        type: "SEND_NOTIFICATION",
        config: {
          title: "Bình luận có yêu cầu KHẨN",
          message: "Có phản hồi khẩn mới trên công việc, vui lòng kiểm tra ngay.",
          targetRole: "ASSIGNEE",
        },
      },
    ],
    maxHops: 3,
  },
  {
    key: "csat_low_reopen_followup",
    name: "Mở lại & tạo tác vụ khắc phục khi khách đánh giá CSAT ≤ 2",
    category: "QUALITY",
    description:
      "Khi khách hàng chấm điểm hài lòng ≤ 2 sao, tự chuyển trạng thái TODO, nâng URGENT và tạo subtask gọi lại khách.",
    triggerType: "TICKET_CREATED",
    triggerConfig: { source: "CSAT_REOPEN" },
    conditions: [{ field: "csatScore", operator: "LT", value: 3 }],
    actions: [
      { type: "UPDATE_STATUS", config: { status: "TODO" } },
      { type: "UPDATE_PRIORITY", config: { priority: "URGENT" } },
      {
        type: "CREATE_SUBTASK",
        config: { title: "Liên hệ trực tiếp khách hàng xác minh nguyên nhân CSAT thấp" },
      },
    ],
    maxHops: 3,
  },
] as const;

export function listAutomationTemplates(): readonly AutomationTemplate[] {
  return AUTOMATION_TEMPLATES;
}

export function getAutomationTemplateByKey(key: string): AutomationTemplate | undefined {
  const normalized = key.trim().toLowerCase();
  return AUTOMATION_TEMPLATES.find((tpl) => tpl.key.toLowerCase() === normalized);
}
