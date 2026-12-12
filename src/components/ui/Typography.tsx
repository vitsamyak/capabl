import * as React from "react";
import { CAPABL_TYPOGRAPHY } from "@/lib/design/tokens";
import { cn } from "@/lib/utils";

type HeadingElement = "h1" | "h2" | "h3" | "h4" | "h5" | "p" | "span" | "div";

export function DisplayHeading({
  as: Tag = "h1",
  size = "lg",
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  as?: HeadingElement;
  size?: "xl" | "lg";
}) {
  return (
    <Tag
      className={cn(
        size === "xl"
          ? CAPABL_TYPOGRAPHY.displayXl
          : CAPABL_TYPOGRAPHY.displayHero,
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export const DisplayTitle = DisplayHeading;

export function PageHeading({
  as: Tag = "h1",
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: HeadingElement }) {
  return (
    <Tag className={cn(CAPABL_TYPOGRAPHY.pageTitle, className)} {...props}>
      {children}
    </Tag>
  );
}

export const PageTitle = PageHeading;

export function SectionTitle({
  as: Tag = "h2",
  level = 2,
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  as?: HeadingElement;
  level?: 2 | 3 | 4;
}) {
  const tokenClass =
    level === 4
      ? CAPABL_TYPOGRAPHY.cardTitle
      : level === 3
        ? CAPABL_TYPOGRAPHY.subsectionTitle
        : CAPABL_TYPOGRAPHY.sectionTitle;

  return (
    <Tag className={cn(tokenClass, className)} {...props}>
      {children}
    </Tag>
  );
}

export function EditorialText({
  as: Tag = "span",
  tone = "champagne",
  italic = false,
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  as?: "span" | "em" | "p" | "blockquote";
  tone?: "champagne" | "ivory" | "muted";
  italic?: boolean;
}) {
  const toneClass =
    tone === "ivory"
      ? "text-[#F5F3EE]"
      : tone === "muted"
        ? "text-[#8E8C86]"
        : "text-[#C6B99F]";

  return (
    <Tag
      className={cn(
        "font-editorial font-medium leading-[1.2]",
        italic
          ? "italic tracking-normal pr-[0.04em]"
          : "not-italic tracking-[-0.005em]",
        toneClass,
        className
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function BodyText({
  variant = "ui",
  as: Tag = "p",
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  variant?: "large" | "prose" | "ui" | "sm";
  as?: "p" | "div" | "span";
}) {
  const variantClass =
    variant === "large"
      ? CAPABL_TYPOGRAPHY.bodyLarge
      : variant === "prose"
        ? CAPABL_TYPOGRAPHY.bodyProse
        : variant === "sm"
          ? CAPABL_TYPOGRAPHY.bodySmall
          : CAPABL_TYPOGRAPHY.bodyUi;

  return (
    <Tag className={cn(variantClass, className)} {...props}>
      {children}
    </Tag>
  );
}

export function EyebrowLabel({
  tone = "champagne",
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement> & {
  tone?: "champagne" | "muted";
}) {
  return (
    <p
      className={cn(
        tone === "champagne"
          ? CAPABL_TYPOGRAPHY.eyebrow
          : CAPABL_TYPOGRAPHY.eyebrowMuted,
        className
      )}
      {...props}
    >
      {children}
    </p>
  );
}

export const Eyebrow = EyebrowLabel;

export function MetricValue({
  size = "lg",
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { size?: "lg" | "md" }) {
  return (
    <span
      className={cn(
        size === "lg"
          ? CAPABL_TYPOGRAPHY.metricLarge
          : CAPABL_TYPOGRAPHY.metricMedium,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function TechnicalText({
  variant = "inline",
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  variant?: "inline" | "block" | "label" | "caption";
}) {
  if (variant === "block") {
    return (
      <pre
        className={cn(
          CAPABL_TYPOGRAPHY.codeBlock,
          "overflow-x-auto rounded-lg border border-[#292929] bg-[#0B0B0B] p-3.5",
          className
        )}
        {...props}
      >
        {children}
      </pre>
    );
  }
  if (variant === "label" || variant === "caption") {
    return (
      <span
        className={cn(CAPABL_TYPOGRAPHY.caption, className)}
        {...props}
      >
        {children}
      </span>
    );
  }
  return (
    <code
      className={cn(
        CAPABL_TYPOGRAPHY.codeInline,
        "rounded border border-[#292929] bg-[#111111] px-1.5 py-0.5",
        className
      )}
      {...props}
    >
      {children}
    </code>
  );
}

export function CodeText({
  inline = true,
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLElement> & { inline?: boolean }) {
  return (
    <TechnicalText
      variant={inline ? "inline" : "block"}
      className={className}
      {...props}
    >
      {children}
    </TechnicalText>
  );
}
