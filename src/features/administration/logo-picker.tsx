import { useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { CertificateLogo } from "../certificate/logo";

type Props = {
  logo?: string;
  busy: boolean;
  onChange: (logo: string) => void;
  editing?: boolean;
  onReading?: (reading: boolean) => void;
};

export function LogoPicker({
  logo = "",
  busy,
  onChange,
  editing,
  onReading,
}: Props) {
  const [preview, setPreview] = useState(logo);
  const [error, fail] = useState("");
  const [reading, setReading] = useState(false);
  function update(value: string) {
    fail("");
    setPreview(value);
    if (!editing) onChange(value);
  }
  async function select(file: File) {
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 100000
    ) {
      fail("Hãy chọn ảnh PNG, JPEG hoặc WebP tối đa 100 KB.");
      return;
    }
    setReading(true);
    onReading?.(true);
    try {
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const img = new Image();
      img.src = url;
      await img.decode();
      update(url);
    } catch {
      fail("Không đọc được ảnh. Hãy thử tệp khác.");
    } finally {
      setReading(false);
      onReading?.(false);
    }
  }
  return (
    <div className="line wrap logo-picker">
      <CertificateLogo logo={preview} />
      <div className="grow">
        <b>Ảnh chứng chỉ</b>
        <small>PNG, JPEG hoặc WebP · tối đa 100 KB</small>
        {error && (
          <small className="negative" role="alert">
            {error}
          </small>
        )}
      </div>
      <label className="button soft">
        <ImagePlus />
        {preview ? "Đổi ảnh" : "Chọn ảnh"}
        <input
          type="file"
          hidden
          disabled={busy || reading}
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            if (file) void select(file);
            e.currentTarget.value = "";
          }}
        />
      </label>
      {preview && (
        <button
          type="button"
          aria-label="Gỡ ảnh"
          title="Gỡ ảnh"
          disabled={busy || reading}
          onClick={() => update("")}
        >
          <Trash2 />
        </button>
      )}
      {editing && preview !== logo && (
        <>
          <button
            type="button"
            disabled={busy || reading}
            onClick={() => update(logo)}
          >
            Hủy
          </button>
          <button
            type="button"
            className="primary"
            disabled={busy || reading}
            onClick={() => onChange(preview)}
          >
            Lưu ảnh
          </button>
        </>
      )}
    </div>
  );
}
