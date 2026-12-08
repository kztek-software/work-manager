import { z } from "zod";

export const CUSTOM_FIELD_TYPES = [
  "TEXT",
  "NUMBER",
  "DATE",
  "SELECT",
  "MULTI_SELECT",
  "BOOLEAN",
  "USER",
] as const;

export type CustomFieldType = (typeof CUSTOM_FIELD_TYPES)[number];

export interface CustomFieldDefLike {
  key: string;
  label: string;
  fieldType: string;
  optionsJson?: unknown;
  isRequired: boolean;
  isArchived: boolean;
}

function extractSelectOptions(optionsJson: unknown): string[] {
  if (!Array.isArray(optionsJson)) return [];
  return optionsJson
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "value" in item && typeof (item as { value: unknown }).value === "string") {
        return (item as { value: string }).value;
      }
      return null;
    })
    .filter((v): v is string => Boolean(v));
}

/**
 * Trình biên dịch Zod động từ danh sách `CustomFieldDefinition` của dự án.
 * - Các trường đang hoạt động (`isArchived = false`) được kiểm định đúng kiểu và `isRequired`.
 * - Các trường đã lưu trữ (`isArchived = true`) vẫn được bảo toàn giá trị lịch sử trong `Task.customFields` (EC-12).
 */
export function buildDynamicCustomFieldsSchema(definitions: CustomFieldDefLike[]) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const def of definitions) {
    if (def.isArchived) {
      // EC-12: Giữ lại giá trị lịch sử, không ép validate required nữa
      shape[def.key] = z.unknown().optional();
      continue;
    }

    let fieldSchema: z.ZodTypeAny;
    switch (def.fieldType) {
      case "NUMBER":
        fieldSchema = z.number({ message: `Trường "${def.label}" phải là số` });
        break;
      case "BOOLEAN":
        fieldSchema = z.boolean({ message: `Trường "${def.label}" phải là đúng/sai` });
        break;
      case "DATE":
        fieldSchema = z.string().refine((val) => !Number.isNaN(new Date(val).getTime()), {
          message: `Trường "${def.label}" không đúng định dạng ngày`,
        });
        break;
      case "SELECT": {
        const opts = extractSelectOptions(def.optionsJson);
        fieldSchema =
          opts.length > 0
            ? z.string().refine((v) => opts.includes(v), {
                message: `Giá trị của "${def.label}" không nằm trong danh sách cho phép`,
              })
            : z.string().min(1);
        break;
      }
      case "MULTI_SELECT": {
        const opts = extractSelectOptions(def.optionsJson);
        fieldSchema =
          opts.length > 0
            ? z.array(z.string()).refine((arr) => arr.every((v) => opts.includes(v)), {
                message: `Có giá trị trong "${def.label}" không nằm trong danh sách cho phép`,
              })
            : z.array(z.string());
        break;
      }
      case "USER":
      case "TEXT":
      default:
        fieldSchema = z.string().max(2000);
        break;
    }

    shape[def.key] = def.isRequired ? fieldSchema : fieldSchema.nullable().optional();
  }

  return z.object(shape).passthrough();
}

export function validateTaskCustomFields(
  definitions: CustomFieldDefLike[],
  values: Record<string, unknown>
): { ok: true; data: Record<string, unknown> } | { ok: false; errors: string[] } {
  const schema = buildDynamicCustomFieldsSchema(definitions);
  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((issue) => `${issue.path.join(".") || "customFields"}: ${issue.message}`),
    };
  }
  return { ok: true, data: parsed.data as Record<string, unknown> };
}
