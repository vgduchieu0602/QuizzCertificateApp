import type { Identity, Actor, Member } from "../../domain.ts";
import type { UserRepository } from "../ports/user_repository.ts";
import { requireThat } from "../../shared/domain/error.ts";
export async function setPageSize(
  repo: UserRepository,
  actor: Actor,
  size: number,
) {
  requireThat(actor.admin, "Chỉ quản trị viên được thay đổi phân trang.");
  requireThat(
    Number.isInteger(size) && size >= 1 && size <= 100,
    "Mỗi trang hiển thị từ 1 đến 100 mục.",
  );
  await repo.setPageSize(size);
}
export async function getProfile(
  repo: UserRepository,
  identity: Identity,
): Promise<Actor> {
  const member = await repo.find(identity.email);
  requireThat(
    member?.active,
    "Tài khoản chưa được cấp quyền. Hãy liên hệ quản trị viên.",
  );
  return { ...identity, admin: member.admin };
}
export async function members(
  repo: UserRepository,
  actor: Actor,
  change?: Member,
) {
  requireThat(actor.admin, "Chỉ quản trị viên được quản lý thành viên.");
  if (change) {
    requireThat(
      actor.email !== change.email,
      "Không thể thay đổi quyền của chính mình.",
    );
    await repo.save(change);
  }
  return repo.list();
}
