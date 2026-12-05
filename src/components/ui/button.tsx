import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-md border border-transparent text-sm font-medium whitespace-nowrap transition-colors duration-150 outline-none select-none focus-visible:border-[#C6B99F] focus-visible:ring-2 focus-visible:ring-[#C6B99F]/30 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-[#C6B99F] text-[#0B0B0B] hover:bg-[#D5C9B2]",
        secondary:
          "border-[#292929] bg-[#171717] text-[#F5F3EE] hover:border-[#3D3D3D] hover:bg-[#1D1D1D]",
        outline:
          "border-[#292929] bg-transparent text-[#F5F3EE] hover:border-[#3D3D3D] hover:bg-[#1D1D1D]",
        ghost:
          "bg-transparent text-[#999999] hover:text-[#F5F3EE]",
        destructive:
          "border-[#C77D75]/35 bg-[#C77D75]/10 text-[#C77D75] hover:bg-[#C77D75]/20",
        link: "text-[#C6B99F] underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 gap-2 px-4",
        sm: "h-8 gap-1.5 px-3 text-xs",
        lg: "h-10 gap-2 px-5 text-sm",
        icon: "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
