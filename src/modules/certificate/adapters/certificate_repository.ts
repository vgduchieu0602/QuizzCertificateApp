import type { Bank, Edition } from "../../domain.ts";
import type { CertificateRepository } from "../ports/certificate_repository.ts";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Invalid, stale } from "../../shared/domain/error.ts";
import { documentOf, readDocument } from "../../../contracts/document.ts";
import { createHash, randomUUID } from "node:crypto";
export const digest = (bank: Bank) =>
  createHash("sha256")
    .update(JSON.stringify(documentOf(bank)))
    .digest("hex");
const cache = new Map<string, Edition>();
export function certificateRepository(
  db: SupabaseClient,
  actor: string,
): CertificateRepository {
  const storage = db.storage.from("certificates");
  async function head(id: string) {
    const { data, error } = await db
      .from("certificates")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data;
  }
  return {
    async catalog() {
      const { data, error } = await db
        .from("certificates")
        .select("metadata,version,ids,numbers")
        .order("id");
      if (error) throw error;
      return data.map(({ metadata, ...rest }) => ({ ...metadata, ...rest }));
    },
    async edition(id, version, editing) {
      const record = await head(id);
      if (!record) return undefined;
      const { data: row, error } = await db
        .from("certificate_versions")
        .select("path,digest,version")
        .eq("id", id)
        .eq("version", version ?? record.version)
        .maybeSingle();
      if (error) throw error;
      if (!row) return undefined;
      let result = cache.get(row.path);
      if (!result) {
        const download = await storage.download(row.path);
        if (download.error) throw download.error;
        const bank = readDocument(
          JSON.parse(await download.data.text()),
          record.registry,
        );
        if (digest(bank) !== row.digest)
          throw new Invalid("Nội dung tệp không khớp phiên bản.");
        result = { ...bank, version: row.version };
        if (cache.size >= 8) cache.delete(cache.keys().next().value!);
        cache.set(row.path, result);
      }
      return editing
        ? {
            ...result,
            highWater: Math.max(
              0,
              ...Object.values(record.registry as Record<string, number>),
            ),
          }
        : result;
    },
    async publish(source, expected) {
      const current = await head(source.id);
      if ((current?.version ?? 0) !== expected)
        throw new Invalid(expected ? stale : "Mã chứng chỉ đã tồn tại.");
      const doc = documentOf(source);
      const registry: Record<string, number> = Object.assign(
        Object.create(null),
        current?.registry,
      );
      const bank = readDocument(doc, registry);
      const { questions, ...metadata } = bank;
      const numbers: Record<number, number> = {};
      for (const q of questions) {
        registry[q.uid!] = q.n;
        numbers[q.n] = q.number!;
      }
      const path =
        bank.id +
        "/versions/v" +
        String(expected + 1).padStart(3, "0") +
        "-" +
        randomUUID() +
        ".json";
      const { error } = await storage.upload(
        path,
        JSON.stringify(doc, null, 2),
        { contentType: "application/json", upsert: false },
      );
      if (error) throw error;
      const save = await db.rpc("quiz_publish", {
        doc: {
          id: bank.id,
          path,
          metadata,
          registry,
          ids: questions.map((q) => q.n),
          numbers,
          digest: digest(bank),
        },
        expected,
        author: actor,
      });
      if (save.error?.code === "40001") {
        await storage.remove([path]);
        throw new Invalid(stale);
      }
      if (save.error) throw save.error;
    },
  };
}
