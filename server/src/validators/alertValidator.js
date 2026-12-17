const { z } = require("zod");

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const alertIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, "Invalid alert ID format"),
  }),
};

const listAlertsQuerySchema = {
  query: z.object({
    status: z.enum(["active", "acknowledged", "resolved"]).optional(),
    severity: z.enum(["warning", "critical"]).optional(),
    batchId: z.string().regex(objectIdRegex, "Invalid batch ID filter").optional(),
    shedId: z.string().regex(objectIdRegex, "Invalid shed ID filter").optional(),
  }),
};

const updateAlertStatusSchema = {
  ...alertIdParamSchema,
  body: z.object({
    status: z.enum(["active", "acknowledged", "resolved"]),
  }),
};

const updatePulseConfigSchema = {
  body: z.object({
    rules: z.object({
      mortalitySpike: z.object({
        enabled: z.boolean(),
        maxDailyPercent: z.coerce.number().min(0.1).max(10),
        baselineMultiplier: z.coerce.number().min(1.2).max(10),
        minBirdsThreshold: z.coerce.number().int().min(1).max(500),
      }),
      feedDrop: z.object({
        enabled: z.boolean(),
        dropPercentThreshold: z.coerce.number().min(5).max(80),
        lookbackDays: z.coerce.number().int().min(2).max(14),
      }),
      waterFeedRatio: z
        .object({
          enabled: z.boolean(),
          minRatio: z.coerce.number().min(0.5).max(3.0),
          maxRatio: z.coerce.number().min(1.5).max(6.0),
        })
        .refine((val) => val.minRatio < val.maxRatio, {
          message: "Minimum water/feed ratio must be lower than maximum ratio",
          path: ["minRatio"],
        }),
      growthStagnation: z.object({
        enabled: z.boolean(),
        minDailyGainGrams: z.coerce.number().min(0).max(150),
        lookbackRecords: z.coerce.number().int().min(1).max(7),
      }),
    }),
  }),
};

module.exports = {
  listAlertsQuerySchema,
  updateAlertStatusSchema,
  updatePulseConfigSchema,
};
