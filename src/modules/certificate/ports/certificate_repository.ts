import type { Bank, Edition, Outline } from "../../domain.ts";
export interface CertificateRepository {
  catalog(): Promise<Outline[]>;
  edition(
    id: string,
    version?: number,
    editing?: boolean,
  ): Promise<Edition | undefined>;
  publish(bank: Bank, expected: number): Promise<void>;
}
