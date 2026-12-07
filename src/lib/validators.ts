import { Network } from "@/types/api";

/**
 * Validation helpers and schema placeholders mirroring backend validation rules.
 * Ready to be expanded with Zod schemas.
 */

const STELLAR_CONTRACT_ID_REGEX = /^C[A-Z2-7]{55}$/;
const STELLAR_ACCOUNT_ID_REGEX = /^G[A-Z2-7]{55}$/;

export function isValidContractId(value: string): boolean {
  return STELLAR_CONTRACT_ID_REGEX.test(value.trim());
}

export function isValidAccountId(value: string): boolean {
  return STELLAR_ACCOUNT_ID_REGEX.test(value.trim());
}

export interface RegisterContractInput {
  contractId: string;
  name: string;
  network: Network;
  tags?: string[];
}

export function validateRegisterContract(
  input: RegisterContractInput
): string[] {
  const errors: string[] = [];
  if (!isValidContractId(input.contractId)) {
    errors.push("Contract ID must be a valid 56-character Stellar C... strkey.");
  }
  if (!input.name.trim()) {
    errors.push("Contract name is required.");
  }
  return errors;
}
