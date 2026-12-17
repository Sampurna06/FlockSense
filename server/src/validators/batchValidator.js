const { z } = require("zod");

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const idParamSchema = z.object({
  id: z.string().regex(objectIdRegex, "Invalid batch ID format"),
});

const createBatchSchema = {
  body: z.object({
    batchCode: z
      .string({ required_error: "Batch code is required" })
      .trim()
      .min(2, "Batch code must be at least 2 characters")
      .max(30, "Batch code cannot exceed 30 characters"),
    shedId: z
      .string({ required_error: "Shed selection is required" })
      .regex(objectIdRegex, "Invalid shed ID format"),
    breed: z
      .string()
      .trim()
      .min(2, "Breed name must be at least 2 characters")
      .max(60)
      .optional()
      .default("Cobb 500"),
    placementDate: z.coerce.date({
      invalid_type_error: "Placement date must be a valid date",
    }),
    initialBirdCount: z.coerce
      .number({ invalid_type_error: "Initial bird count must be a number" })
      .int("Initial bird count must be a whole number")
      .min(1, "Initial bird count must be at least 1 bird")
      .max(500000, "Initial bird count cannot exceed 5,00,000"),
    targetHarvestDays: z.coerce
      .number()
      .int()
      .min(21, "Target harvest days must be at least 21")
      .max(70, "Target harvest days cannot exceed 70")
      .optional()
      .default(40),
    notes: z.string().trim().max(500).optional().default(""),
  }),
};

const updateBatchSchema = {
  params: idParamSchema,
  body: z
    .object({
      breed: z.string().trim().min(2).max(60).optional(),
      targetHarvestDays: z.coerce.number().int().min(21).max(70).optional(),
      status: z.enum(["active", "harvested"]).optional(),
      harvestDate: z.coerce.date().nullable().optional(),
      notes: z.string().trim().max(500).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "Provide at least one field to update",
    }),
};

const listBatchesQuerySchema = {
  query: z.object({
    shedId: z.string().regex(objectIdRegex, "Invalid shed ID filter").optional(),
    status: z.enum(["active", "harvested"]).optional(),
  }),
};

const batchIdParamSchema = {
  params: idParamSchema,
};

module.exports = {
  createBatchSchema,
  updateBatchSchema,
  listBatchesQuerySchema,
  batchIdParamSchema,
};
