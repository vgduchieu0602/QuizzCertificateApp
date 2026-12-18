import type { Actor, Bank } from "../../domain.ts";
import type { CertificateRepository } from "../ports/certificate_repository.ts";
import { requireThat } from "../../shared/domain/error.ts";
export async function catalog(repo: CertificateRepository, actor: Actor) {
  const certificates = await repo.catalog();
  const hasPublishedSaa = certificates.some(
    (b) => b.id === "SAAC03" && b.isPublished !== false && b.ids.length > 0,
  );
  return certificates.filter(
    (b) =>
      !(hasPublishedSaa && b.id === "ace") &&
      (actor.admin || (b.isPublished !== false && b.ids.length)),
  );
}
export async function editCertificate(
  repo: CertificateRepository,
  actor: Actor,
  id: string,
) {
  requireThat(actor.admin, "Chỉ quản trị viên được xem bộ đề gốc.");
  return repo.edition(id, undefined, true);
}
export async function publish(
  repo: CertificateRepository,
  actor: Actor,
  bank: Bank,
  expected: number,
) {
  requireThat(actor.admin, "Chỉ quản trị viên được sửa bộ đề.");
  if (expected && bank.isPublished === false) {
    const current = await repo.edition(bank.id);
    requireThat(
      current?.isPublished === false,
      "Không thể chuyển chứng chỉ đã phát hành về bản nháp.",
    );
  }
  await repo.publish(bank, expected);
}
