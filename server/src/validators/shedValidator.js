const { z } = require("zod");

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const idParamSchema = z.object({
  id: z.string().regex(objectIdRegex, "Invalid shed ID format"),
});

const createShedSchema = {
  body: z.object({
    shedCode: z
      .string({ required_error: "Shed code is required" })
      .trim()
      .min(2, "Shed code must be at least 2 characters")
      .max(20, "Shed code cannot exceed 20 characters"),
    name: z
      .string({ required_error: "Shed name is required" })
      .trim()
      .min(2, "Shed name must be at least 2 characters")
      .max(80, "Shed name cannot exceed 80 characters"),
    capacity: z.coerce
      .number({ invalid_type_error: "Capacity must be a valid number" })
      .int("Capacity must be a whole number")
      .min(1, "Capacity must be at least 1 bird")
      .max(500000, "Capacity cannot exceed 5,00,000 birds"),
    status: z.enum(["active", "maintenance"]).optional().default("active"),
    notes: z.string().trim().max(500).optional().default(""),
  }),
};

const updateShedSchema = {
  params: idParamSchema,
  body: z
    .object({
      shedCode: z.string().trim().min(2).max(20).optional(),
      name: z.string().trim().min(2).max(80).optional(),
      capacity: z.coerce.number().int().min(1).max(500000).optional(),
      status: z.enum(["active", "maintenance"]).optional(),
      notes: z.string().trim().max(500).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "Provide at least one field to update",
    }),
};

const shedIdParamSchema = {
  params: idParamSchema,
};

module.exports = {
  createShedSchema,
  updateShedSchema,
  shedIdParamSchema,
};
