const { z } = require("zod");

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const idParamSchema = z.object({
  id: z.string().regex(objectIdRegex, "Invalid daily record ID format"),
});

const createDailyRecordSchema = {
  body: z.object({
    batchId: z
      .string({ required_error: "Batch selection is required" })
      .regex(objectIdRegex, "Invalid batch ID format"),
    date: z.coerce.date({
      invalid_type_error: "Record date must be a valid date",
    }),
    mortalityCount: z.coerce
      .number({ invalid_type_error: "Mortality count must be a number" })
      .int("Mortality count must be a whole number")
      .min(0, "Mortality count cannot be negative")
      .max(500000, "Mortality count is unreasonably large")
      .default(0),
    feedConsumedKg: z.coerce
      .number({ invalid_type_error: "Feed consumed (kg) must be a number" })
      .min(0, "Feed consumed cannot be negative")
      .max(100000, "Feed consumed cannot exceed 1,00,000 kg"),
    waterConsumedLiters: z.coerce
      .number({ invalid_type_error: "Water consumed (L) must be a number" })
      .min(0, "Water consumed cannot be negative")
      .max(300000, "Water consumed cannot exceed 3,00,000 liters"),
    avgWeightGrams: z.coerce
      .number({ invalid_type_error: "Average bird weight (g) must be a number" })
      .min(10, "Average bird weight must be at least 10 grams")
      .max(10000, "Average bird weight cannot exceed 10,000 grams"),
    notes: z.string().trim().max(500).optional().default(""),
  }),
};

const updateDailyRecordSchema = {
  params: idParamSchema,
  body: z
    .object({
      mortalityCount: z.coerce.number().int().min(0).max(500000).optional(),
      feedConsumedKg: z.coerce.number().min(0).max(100000).optional(),
      waterConsumedLiters: z.coerce.number().min(0).max(300000).optional(),
      avgWeightGrams: z.coerce.number().min(10).max(10000).optional(),
      notes: z.string().trim().max(500).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "Provide at least one field to update",
    }),
};

const listDailyRecordsQuerySchema = {
  query: z.object({
    batchId: z.string().regex(objectIdRegex, "Invalid batch ID filter").optional(),
    shedId: z.string().regex(objectIdRegex, "Invalid shed ID filter").optional(),
    limit: z.coerce.number().int().min(1).max(200).optional(),
  }),
};

const dailyRecordIdParamSchema = {
  params: idParamSchema,
};

module.exports = {
  createDailyRecordSchema,
  updateDailyRecordSchema,
  listDailyRecordsQuerySchema,
  dailyRecordIdParamSchema,
};
