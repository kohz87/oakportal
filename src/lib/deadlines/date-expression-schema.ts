import { z } from "zod";

// The stored date-expression language (DeadlineMilestoneTemplate.dateExpression). Versioned
// JSON: the engine and the rule services both parse with this schema, never with a cast.
export type DateSource =
  | { kind: "COMPANY_FIELD"; field: "financialYearEnd" | "accountsDueDate" | "incorporationDate" }
  | { kind: "CYCLE_START" }
  | { kind: "CYCLE_END" }
  | { kind: "OBLIGATION_PERIOD_START" }
  | { kind: "OBLIGATION_PERIOD_END" }
  | { kind: "PARAMETER"; key: string }
  | { kind: "SCHEDULE_ENTRY"; key: string }
  | { kind: "MILESTONE"; key: string }
  | { kind: "CURRENT_SCHEDULE_ENTRY" };

export type IntegerOperand = number | { kind: "INTEGER_PARAMETER"; key: string };

export type OffsetUnit = "CALENDAR_DAY" | "BUSINESS_DAY";

export type OperationExpression =
  | { kind: "RELATIVE_TO_SOURCE"; source: DateSource; offset: IntegerOperand; unit: OffsetUnit }
  | { kind: "ADD"; source?: DateSource; offset: IntegerOperand; unit: OffsetUnit }
  | { kind: "ADD_CALENDAR_DAYS"; source?: DateSource; amount: IntegerOperand }
  | { kind: "ADD_BUSINESS_DAYS"; source?: DateSource; amount: IntegerOperand }
  | { kind: "ADD_MONTHS"; source?: DateSource; amount: IntegerOperand }
  | { kind: "ADD_MONTHS_MONTH_END"; source?: DateSource; amount: IntegerOperand };

export type FixedDateExpression =
  | { kind: "FIXED_DATE_IN_ASSESSMENT_YEAR"; month: number; day: number }
  | { kind: "FIXED_DATE_FROM_SOURCE_YEAR"; source: DateSource; yearOffset: number; month: number; day: number };

export type MilestoneExpression =
  | { kind: "DAY_OF_MONTH"; day: number }
  | { kind: "BUSINESS_DAY_FROM_START"; ordinal: number }
  | { kind: "BUSINESS_DAY_FROM_END"; ordinal: number }
  | OperationExpression
  | FixedDateExpression
  | { kind: "ADJUST_BUSINESS_DAY"; adjustment: "NONE" | "PREVIOUS" | "NEXT" }
  | { kind: "SOURCE"; source: DateSource }
  | { kind: "COALESCE"; candidates: MilestoneExpression[] };

const OFFSET_LIMIT = 3660;
const REFERENCE_KEY = /^[A-Za-z][A-Za-z0-9-]{0,63}$/;
const MILESTONE_KEY = /^[a-z][a-z0-9-]{0,63}$/;

const referenceKey = z.string().regex(REFERENCE_KEY);
const milestoneKey = z.string().regex(MILESTONE_KEY);
const dayNumber = z.number().int().min(1).max(31);
const monthNumber = z.number().int().min(1).max(12);
const businessDayOrdinal = z.number().int().min(1).max(31);
const unit = z.enum(["CALENDAR_DAY", "BUSINESS_DAY"]);
const adjustment = z.enum(["NONE", "PREVIOUS", "NEXT"]);

export const integerOperandSchema = z.union([
  z.number().int().min(-OFFSET_LIMIT).max(OFFSET_LIMIT),
  z.strictObject({ kind: z.literal("INTEGER_PARAMETER"), key: referenceKey }),
]);

export const dateSourceSchema: z.ZodType<DateSource> = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("COMPANY_FIELD"), field: z.enum(["financialYearEnd", "accountsDueDate", "incorporationDate"]) }),
  z.strictObject({ kind: z.literal("CYCLE_START") }),
  z.strictObject({ kind: z.literal("CYCLE_END") }),
  z.strictObject({ kind: z.literal("OBLIGATION_PERIOD_START") }),
  z.strictObject({ kind: z.literal("OBLIGATION_PERIOD_END") }),
  z.strictObject({ kind: z.literal("PARAMETER"), key: referenceKey }),
  z.strictObject({ kind: z.literal("SCHEDULE_ENTRY"), key: milestoneKey }),
  z.strictObject({ kind: z.literal("MILESTONE"), key: milestoneKey }),
  z.strictObject({ kind: z.literal("CURRENT_SCHEDULE_ENTRY") }),
]);

const optionalSource = dateSourceSchema.optional();
const amountOf = integerOperandSchema;

export const milestoneExpressionSchema: z.ZodType<MilestoneExpression> = z.lazy(() =>
  z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("DAY_OF_MONTH"), day: dayNumber }),
    z.strictObject({ kind: z.literal("BUSINESS_DAY_FROM_START"), ordinal: businessDayOrdinal }),
    z.strictObject({ kind: z.literal("BUSINESS_DAY_FROM_END"), ordinal: businessDayOrdinal }),
    z.strictObject({ kind: z.literal("RELATIVE_TO_SOURCE"), source: dateSourceSchema, offset: integerOperandSchema, unit }),
    z.strictObject({ kind: z.literal("ADD"), source: optionalSource, offset: integerOperandSchema, unit }),
    z.strictObject({ kind: z.literal("ADD_CALENDAR_DAYS"), source: optionalSource, amount: amountOf }),
    z.strictObject({ kind: z.literal("ADD_BUSINESS_DAYS"), source: optionalSource, amount: amountOf }),
    z.strictObject({ kind: z.literal("ADD_MONTHS"), source: optionalSource, amount: amountOf }),
    z.strictObject({ kind: z.literal("ADD_MONTHS_MONTH_END"), source: optionalSource, amount: amountOf }),
    z.strictObject({ kind: z.literal("FIXED_DATE_IN_ASSESSMENT_YEAR"), month: monthNumber, day: dayNumber }),
    z.strictObject({
      kind: z.literal("FIXED_DATE_FROM_SOURCE_YEAR"),
      source: dateSourceSchema,
      yearOffset: z.number().int().min(-100).max(100),
      month: monthNumber,
      day: dayNumber,
    }),
    z.strictObject({ kind: z.literal("ADJUST_BUSINESS_DAY"), adjustment }),
    z.strictObject({ kind: z.literal("SOURCE"), source: dateSourceSchema }),
    z.strictObject({ kind: z.literal("COALESCE"), candidates: z.array(milestoneExpressionSchema).min(1).max(10) }),
  ]),
);
