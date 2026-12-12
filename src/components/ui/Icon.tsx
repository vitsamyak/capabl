import type { LucideIcon, LucideProps } from "lucide-react";
import { CAPABL_ICON_TOKENS } from "@/lib/design/tokens";
import { cn } from "@/lib/utils";

export type IconSize = keyof typeof CAPABL_ICON_TOKENS.sizes;

export interface AppIconProps extends Omit<LucideProps, "size"> {
  icon: LucideIcon;
  size?: IconSize | number;
}

/**
 * Standardized Lucide icon wrapper enforcing CAPABL's uniform strokeWidth (1.6)
 * and consistent sizing scale across all workspace and marketing views.
 */
export function AppIcon({
  icon: IconComponent,
  size = "sm",
  strokeWidth = CAPABL_ICON_TOKENS.strokeWidth,
  className,
  ...props
}: AppIconProps) {
  const px = typeof size === "number" ? size : CAPABL_ICON_TOKENS.sizes[size];

  return (
    <IconComponent
      size={px}
      strokeWidth={strokeWidth}
      className={cn("shrink-0", className)}
      {...props}
    />
  );
}
