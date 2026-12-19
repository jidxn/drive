import Image from "next/image";

import { cn } from "@/shared/lib/utils";

const WORDMARK_ASPECT = 1681 / 249;
const ICON_ASPECT = 1457 / 715;

/**
 * MAXDRIVE brand logo using the light and dark SVG assets in `/public/logo`.
 * Switches purely via CSS (`[data-theme="dark"]`) so there is zero flash on load.
 */
export function Logo({
  className,
  height = 28,
  showWordmark = true,
}: {
  className?: string;
  height?: number;
  showWordmark?: boolean;
}) {
  const aspect = showWordmark ? WORDMARK_ASPECT : ICON_ASPECT;
  const imgHeight = showWordmark ? Math.max(14, Math.round(height * 0.72)) : height;
  const width = Math.round(imgHeight * aspect);
  const lightSrc = showWordmark ? "/logo/maxdrive-logo-light.svg" : "/logo/maxdrive-icon-light.svg";
  const darkSrc = showWordmark ? "/logo/maxdrive-logo-dark.svg" : "/logo/maxdrive-icon-dark.svg";

  return (
    <span className={cn("inline-flex shrink-0 items-center select-none", className)} style={{ height }}>
      <Image
        src={lightSrc}
        alt="MAXDRIVE"
        width={width}
        height={imgHeight}
        priority
        style={{ height: imgHeight, width: "auto" }}
        className="block dark:hidden"
      />
      <Image
        src={darkSrc}
        alt="MAXDRIVE"
        width={width}
        height={imgHeight}
        priority
        style={{ height: imgHeight, width: "auto" }}
        className="hidden dark:block"
      />
    </span>
  );
}

export function LogoMark({ size = 24, className }: { size?: number; className?: string }) {
  return <Logo height={size} showWordmark={false} className={className} />;
}
