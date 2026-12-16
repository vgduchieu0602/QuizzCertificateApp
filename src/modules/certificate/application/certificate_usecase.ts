import type { Actor, Bank } from "../../domain.ts";
import type { CertificateRepository } from "../ports/certificate_repository.ts";
import { requireThat } from "../../shared/domain/error.ts";
export async function catalog(repo: CertificateRepository, actor: Actor) {
  return (await repo.catalog()).filter(
    (b) => actor.admin || (b.isPublished !== false && b.ids.length),
  );
}
export async function editCertificate(
  repo: CertificateRepository,
  actor: Actor,
  id: string,
  version?: number,
) {
  requireThat(actor.admin, "Chỉ quản trị viên được xem bộ đề gốc.");
  return repo.edition(id, version, true);
}
export async function publish(
  repo: CertificateRepository,
  actor: Actor,
  bank: Bank,
  expected: number,
) {
  requireThat(actor.admin, "Chỉ quản trị viên được sửa bộ đề.");
  await repo.publish(bank, expected);
}
