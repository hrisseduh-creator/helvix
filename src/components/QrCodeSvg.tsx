import { useMemo } from "react";
import { encode } from "uqr";

interface QrCodeSvgProps {
  value: string;
  size?: number;
  className?: string;
  label?: string;
}

/**
 * Render crisp vector SVG QR Code cleanly in both Server and Client Components.
 */
export function QrCodeSvg({
  value,
  size = 96,
  className = "",
  label = "QR Code Tracking Helvix",
}: QrCodeSvgProps) {
  const { totalSize, pathData } = useMemo(() => {
    const encoded = encode(value, { ecc: "M", border: 1 });
    const parts: string[] = [];
    for (let y = 0; y < encoded.size; y += 1) {
      const row = encoded.data[y];
      if (!row) continue;
      for (let x = 0; x < encoded.size; x += 1) {
        if (row[x]) {
          parts.push(`M${x},${y}h1v1h-1z`);
        }
      }
    }
    return {
      totalSize: encoded.size,
      pathData: parts.join(""),
    };
  }, [value]);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={`0 0 ${totalSize} ${totalSize}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label}
      className={className}
    >
      <rect width={totalSize} height={totalSize} fill="#ffffff" />
      <path d={pathData} fill="#0f172a" />
    </svg>
  );
}
