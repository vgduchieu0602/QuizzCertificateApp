import { GraduationCap } from "lucide-react";
import { useState } from "react";

export function CertificateLogo({ logo }: { logo?: string }) {
  const [failed, setFailed] = useState<string>();
  const src =
    logo && /^[\w.-]+$/.test(logo)
      ? "/images/certificates/" + logo
      : logo && /^data:image\/(?:png|jpeg|webp);base64,[\w+/=]+$/.test(logo)
        ? logo
        : "";
  return src && src !== failed ? (
    <img
      className="certificate-logo"
      width={62}
      height={68}
      src={src}
      alt=""
      onError={() => setFailed(src)}
    />
  ) : (
    <GraduationCap />
  );
}
