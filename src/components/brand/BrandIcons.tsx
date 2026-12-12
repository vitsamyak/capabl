import * as React from "react";
import {
  siC,
  siCodeforces,
  siCplusplus,
  siDocker,
  siGithub,
  siGo,
  siGoogle,
  siGooglegemini,
  siJavascript,
  siNextdotjs,
  siOpenjdk,
  siPostgresql,
  siPrisma,
  siPython,
  siReact,
  siRust,
  siTypescript,
  type SimpleIcon,
} from "simple-icons";
import { cn } from "@/lib/utils";

export type BrandIconName =
  | "github"
  | "google"
  | "c"
  | "cpp"
  | "java"
  | "javascript"
  | "typescript"
  | "python"
  | "go"
  | "rust"
  | "postgresql"
  | "prisma"
  | "docker"
  | "nextjs"
  | "react"
  | "gemini"
  | "codeforces";

const BRAND_ICON_MAP: Record<BrandIconName, SimpleIcon> = {
  github: siGithub,
  google: siGoogle,
  c: siC,
  cpp: siCplusplus,
  java: siOpenjdk,
  javascript: siJavascript,
  typescript: siTypescript,
  python: siPython,
  go: siGo,
  rust: siRust,
  postgresql: siPostgresql,
  prisma: siPrisma,
  docker: siDocker,
  nextjs: siNextdotjs,
  react: siReact,
  gemini: siGooglegemini,
  codeforces: siCodeforces,
};

export interface BrandIconProps {
  name: BrandIconName;
  size?: number;
  tone?: "monochrome" | "brand" | "champagne";
  label?: string;
  decorative?: boolean;
  className?: string;
}

/**
 * Official company & technology vector icon component powered by `simple-icons`.
 * Never fabricates custom/unofficial company marks.
 */
export function BrandIcon({
  name,
  size = 16,
  tone = "monochrome",
  label,
  decorative = true,
  className,
}: BrandIconProps) {
  const icon = BRAND_ICON_MAP[name];
  const fillColor =
    tone === "brand"
      ? `#${icon.hex}`
      : tone === "champagne"
        ? "#C6B99F"
        : "currentColor";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fillColor}
      xmlns="http://www.w3.org/2000/svg"
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : (label ?? icon.title)}
      aria-hidden={decorative ? true : undefined}
      className={cn("shrink-0 select-none", className)}
    >
      <path d={icon.path} />
    </svg>
  );
}

export const SUPPORTED_BRAND_ICONS = Object.keys(BRAND_ICON_MAP) as BrandIconName[];
