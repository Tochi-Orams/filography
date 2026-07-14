import { z } from "zod";

// Define the schema for configuration rules
const RuleSchema = z
  .object({
    id: z.string(),
    description: z.string().optional(),
    actionType: z.enum([
      "checklist",
      "execute-script",
      "open-url",
      "verify-json-keys",
    ]),
    watch: z.array(z.string()),
    ignore: z.array(z.string()).optional(),
    requiresUpdateIn: z.array(z.string()).optional(),
    script: z.string().optional().default("/"),
    scriptDirectory: z.string().optional(),
    url: z.string().optional(),
    keys: z.array(z.string()).optional(),
    bilateral: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    // Checklist required values
    if (data.actionType === "checklist") {
      if (!data.requiresUpdateIn) {
        ctx.addIssue({
          code: "custom",
          message: "'requiresUpdateIn' is Required for 'checklist' tasks.",
          path: ["requiresUpdateIn"],
        });
      }
    }

    // Execute script required values
    if (data.actionType === "execute-script") {
      if (!data.script) {
        ctx.addIssue({
          code: "custom",
          message: "'script' is Required for 'execute-script' tasks.",
          path: ["script"],
        });
      }
    }

    // Open Url required values
    if (data.actionType === "open-url") {
      if (!data.url) {
        ctx.addIssue({
          code: "custom",
          message: "'url' is Required for 'open-url' tasks.",
          path: ["url"],
        });
      }
    }

    // Verify Json keys required values
    if (data.actionType === "verify-json-keys") {
      if (!data.requiresUpdateIn) {
        ctx.addIssue({
          code: "custom",
          message:
            "'requiresUpdateIn' is Required for 'verify-json-keys' tasks.",
          path: ["script"],
        });
      }
    }
  })
  .superRefine((data, ctx) => {
    // Checklist invalid fields
    if (
      data.actionType === "checklist" &&
      (!!data.script || !!data.scriptDirectory || !!data.url || !!data.keys)
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "Checklist tasks can only contain values for id, description, watch, ignore, requiresUpdateIn, and bilateral.",
      });
    }

    // Execute script invalid values
    if (
      data.actionType === "execute-script" &&
      (!!data.requiresUpdateIn ||
        !!data.ignore ||
        !!data.url ||
        !!data.bilateral ||
        !!data.keys)
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "Script execution tasks can only contain values for id, description, watch, script, and scriptDirectory.",
      });
    }

    // Open Url invalid values
    if (
      data.actionType === "open-url" &&
      (!!data.requiresUpdateIn ||
        !!data.ignore ||
        !!data.script ||
        !!data.scriptDirectory ||
        !!data.bilateral ||
        !!data.keys)
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "Script execution tasks can only contain values for id, description, watch, and url.",
      });
    }

    // Verify Json Keys invalid values
    if (
      data.actionType === "verify-json-keys" &&
      (data.watch.length > 1 ||
        ((data.requiresUpdateIn?.length ?? 0 > 1) && !!data.bilateral))
    ) {
      ctx.addIssue({
        code: "custom",
        message:
          "JSON key validation can only contain values for id, description, watch, requiresUpdateIn, and (conditionally) Bilateral.",
      });
    }
  });

// Define and export  the schema for the entire configuration file
export const FilographyConfigSchema = z.object({
  project: z.string(),
  version: z.string(),
  rules: z.array(RuleSchema),
});

// Export typescript types for the configuration
export type FilographyConfig = z.infer<typeof FilographyConfigSchema>;
export type Rule = z.infer<typeof RuleSchema>;
