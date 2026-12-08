import { z } from "zod";

/**
 * Stellar StrKey validation patterns matching backend rules.
 * - Soroban Contract ID: `C` followed by 55 uppercase alphanumeric characters
 * - Stellar Account ID: `G` followed by 55 uppercase alphanumeric characters
 */
export const CONTRACT_ID_REGEX = /^C[A-Z0-9]{55}$/;
export const ACCOUNT_ID_REGEX = /^G[A-Z0-9]{55}$/;
export const TX_HASH_REGEX = /^[a-fA-F0-9]{64}$/;

export function isValidContractId(value: string): boolean {
  return CONTRACT_ID_REGEX.test(value.trim());
}

export function isValidAccountId(value: string): boolean {
  return ACCOUNT_ID_REGEX.test(value.trim());
}

export function isValidStellarAddress(value: string): boolean {
  const trimmed = value.trim();
  return CONTRACT_ID_REGEX.test(trimmed) || ACCOUNT_ID_REGEX.test(trimmed);
}

// ---------------------------------------------------------------------------
// Primitive Zod Schemas
// ---------------------------------------------------------------------------

export const contractIdSchema = z
  .string()
  .trim()
  .regex(
    CONTRACT_ID_REGEX,
    "Contract ID must be a valid 56-character Stellar C... StrKey."
  );

export const accountIdSchema = z
  .string()
  .trim()
  .regex(
    ACCOUNT_ID_REGEX,
    "Account ID must be a valid 56-character Stellar G... StrKey."
  );

export const stellarAddressSchema = z
  .string()
  .trim()
  .refine(
    isValidStellarAddress,
    "Must be a valid Stellar C... contract or G... account StrKey."
  );

export const txHashSchema = z
  .string()
  .trim()
  .regex(TX_HASH_REGEX, "Transaction hash must be a 64-character hex string.");

export const networkSchema = z.enum(["TESTNET", "MAINNET"]);

export const severitySchema = z.enum([
  "INFO",
  "LOW",
  "MEDIUM",
  "HIGH",
  "CRITICAL",
]);

export const channelTypeSchema = z.enum([
  "DISCORD",
  "SLACK",
  "TELEGRAM",
  "PAGERDUTY",
  "WEBHOOK",
]);

export const ruleTypeSchema = z.enum([
  "LARGE_VALUE_TRANSFER",
  "RAPID_DRAIN",
  "EMERGENCY_PAUSE",
  "FAILED_TX_BURST",
  "UNAUTHORIZED_ADMIN",
  "CONTRACT_UPGRADE",
  "EVENT_PATTERN",
  "CUSTOM_THRESHOLD",
]);

export const apiKeyScopeSchema = z.enum([
  "*",
  "read:telemetry",
  "read:contracts",
  "write:contracts",
  "read:rules",
  "write:rules",
  "read:alerts",
  "write:alerts",
  "read:events",
  "read:defender",
  "write:defender",
  "read:channels",
  "write:channels",
  "read:quarantine",
  "write:quarantine",
  "admin:keys",
]);

// ---------------------------------------------------------------------------
// Domain Form & Payload Schemas
// ---------------------------------------------------------------------------

export const registerContractSchema = z.object({
  contractId: contractIdSchema,
  name: z
    .string()
    .trim()
    .min(2, "Contract name must be at least 2 characters.")
    .max(80, "Contract name must be 80 characters or fewer."),
  description: z.string().trim().max(280).optional(),
  network: networkSchema,
  tags: z.array(z.string().trim().min(1).max(32)).max(10).optional(),
});

export const responseActionPolicySchema = z.object({
  enabled: z.boolean(),
  mode: z.enum(["DRY_RUN", "ACTIVE"]),
  actionType: z.enum([
    "PAUSE_CONTRACT",
    "CUSTOM_INVOCATION",
    "WEBHOOK_TRIGGER",
  ]),
  targetContractId: contractIdSchema.optional(),
  functionName: z.string().trim().min(1).max(64).optional(),
  maxResourceFee: z.string().trim().regex(/^\d+$/).optional(),
  simulationOnly: z.boolean().optional(),
  args: z.array(z.unknown()).optional(),
  minSeverity: severitySchema,
  cooldownSeconds: z.number().int().min(0).max(86_400),
  maxRetries: z.number().int().min(0).max(10).optional(),
  gasLimit: z.number().int().positive().optional(),
  requireQuorum: z.boolean().optional(),
});

export const createRuleSchema = z.object({
  contractId: contractIdSchema,
  name: z
    .string()
    .trim()
    .min(2, "Rule name must be at least 2 characters.")
    .max(100, "Rule name must be 100 characters or fewer."),
  type: ruleTypeSchema,
  severity: severitySchema,
  enabled: z.boolean().default(true),
  windowSeconds: z.number().int().positive().max(86_400).optional(),
  threshold: z.union([z.string().trim().min(1), z.number().nonnegative()]).optional(),
  config: z.record(z.string(), z.unknown()).default({}),
  channelIds: z.array(z.string().min(1)).optional(),
  actionPolicy: responseActionPolicySchema.optional(),
});

export const createChannelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Channel name must be at least 2 characters.")
    .max(80, "Channel name must be 80 characters or fewer."),
  type: channelTypeSchema,
  enabled: z.boolean().default(true),
  minSeverity: severitySchema.optional(),
  config: z.record(z.string(), z.unknown()),
});

export const createApiKeySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "API key label must be at least 2 characters.")
    .max(80, "API key label must be 80 characters or fewer."),
  scopes: z
    .array(apiKeyScopeSchema)
    .min(1, "Select at least one permission scope."),
  expiresAt: z.string().datetime().optional().nullable(),
});

export const dryRunSimulationSchema = z.object({
  contractId: contractIdSchema,
  functionName: z
    .string()
    .trim()
    .min(1, "Function name is required.")
    .max(64),
  network: networkSchema,
  args: z.array(z.unknown()).default([]),
});

export type RegisterContractInput = z.infer<typeof registerContractSchema>;
export type CreateRuleInput = z.infer<typeof createRuleSchema>;
export type CreateChannelInput = z.infer<typeof createChannelSchema>;
export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
export type DryRunSimulationInput = z.infer<typeof dryRunSimulationSchema>;

export function validateRegisterContract(
  input: RegisterContractInput
): string[] {
  const result = registerContractSchema.safeParse(input);
  if (result.success) return [];
  return result.error.issues.map((issue) => issue.message);
}
