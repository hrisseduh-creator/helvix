import Image from "next/image";
import { HELVIX_BRAND } from "@/lib/constants";

interface HelvixLogoProps {
  size?: number;
  className?: string;
}

export function HelvixLogo({ size = 36, className = "" }: HelvixLogoProps) {
  return (
    <Image
      src="/logo-helvix.png"
      alt={`Logo ${HELVIX_BRAND.name}`}
      width={size}
      height={size}
      priority
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
