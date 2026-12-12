import * as React from "react";
import BlurText from "@/components/BlurText";
import {
  BodyText,
  EyebrowLabel,
  PageTitle,
  SectionTitle,
} from "@/components/ui/Typography";
import { CAPABL_TYPOGRAPHY } from "@/lib/design/tokens";
import { cn } from "@/lib/utils";

export interface SectionHeadingProps {
  eyebrow?: string;
  eyebrowTone?: "champagne" | "muted";
  title: string;
  description?: string;
  size?: "page" | "section";
  align?: "left" | "center";
  animateTitle?: boolean;
  actions?: React.ReactNode;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  eyebrowTone = "champagne",
  title,
  description,
  size = "section",
  align = "left",
  animateTitle = false,
  actions,
  className,
}: SectionHeadingProps) {
  const isCentered = align === "center";

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        isCentered
          ? "items-center text-center"
          : "md:flex-row md:items-end md:justify-between",
        className
      )}
    >
      <div className={cn("space-y-1.5", isCentered && "max-w-2xl")}>
        {eyebrow && <EyebrowLabel tone={eyebrowTone}>{eyebrow}</EyebrowLabel>}
        {animateTitle ? (
          <BlurText
            as={size === "page" ? "h1" : "h2"}
            text={title}
            effect="blur"
            animateBy="words"
            direction="top"
            trigger="view"
            delay={38}
            stepDuration={0.28}
            blur={6}
            distance={18}
            className={cn(
              size === "page"
                ? CAPABL_TYPOGRAPHY.pageTitle
                : CAPABL_TYPOGRAPHY.sectionTitle,
              isCentered && "justify-center"
            )}
          />
        ) : size === "page" ? (
          <PageTitle as="h1">{title}</PageTitle>
        ) : (
          <SectionTitle as="h2">{title}</SectionTitle>
        )}
        {description && (
          <BodyText variant={size === "page" ? "ui" : "sm"}>
            {description}
          </BodyText>
        )}
      </div>

      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
