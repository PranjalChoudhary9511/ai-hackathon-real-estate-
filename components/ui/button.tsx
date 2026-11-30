import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import * as React from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background,color,border,box-shadow,transform] duration-150 ease-[cubic-bezier(.2,0,0,1)] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra focus-visible:ring-offset-2 active:scale-[0.98] cursor-pointer",
  {
    variants: {
      variant: {
        primary: "bg-ink text-white hover:bg-ink-2",
        accent: "bg-terra text-white hover:bg-terra-600",
        outline: "border border-ink/15 bg-white text-ink hover:border-ink hover:bg-sand",
        ghost: "text-ink hover:bg-sand",
        light: "bg-white text-ink hover:bg-sand",
        glass: "bg-white/15 text-white backdrop-blur-md border border-white/25 hover:bg-white/25",
        link: "text-ink underline-offset-4 hover:underline px-0",
        success: "bg-cubbon text-white hover:bg-cubbon/90",
        danger: "bg-danger text-white hover:bg-danger/90",
      },
      size: {
        sm: "h-9 px-3.5 text-sm rounded-[8px]",
        md: "h-11 px-5 text-[15px] rounded-[8px]",
        lg: "h-13 px-7 text-base rounded-[10px]",
        icon: "h-10 w-10 rounded-full",
        pill: "h-9 px-4 text-sm rounded-full",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>;

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, ...props }, ref) => (
  <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
));
Button.displayName = "Button";

export function ButtonLink({
  href,
  className,
  variant,
  size,
  children,
  ...rest
}: React.ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>) {
  return (
    <Link href={href} className={cn(buttonVariants({ variant, size }), className)} {...rest}>
      {children}
    </Link>
  );
}
