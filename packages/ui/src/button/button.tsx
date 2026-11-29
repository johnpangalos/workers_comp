import type { ElementType } from "react";
import { bindClassNames } from "../class-names";
import styles from "../tailwind.module.css";
import { Button as Comp0Button, type ButtonProps as Comp0ButtonProps } from "@comp0/react";

/**
 * Mirrors the Figma "Button" component set (Workers Comp Design System, page "Button", node 1:91),
 * in the Footnote style. Prop names and values are the Figma property names and values, so
 * `variant=outlined` in Figma is `<Button variant="outlined">` here. There is one size.
 *
 * Behaviour comes from comp0's headless Button. It reports Figma's `state` property as
 * presence attributes (`data-hovered`, `data-pressed`, `data-focus-visible`,
 * `data-disabled`), and `variant` renders as `data-variant`. The classes below select on those
 * attributes. Each one is a scoped class in tailwind.module.css, so the package ships plain CSS.
 */
export type ButtonVariant = "filled" | "outlined" | "text" | "destructive";

// Names in the module resolve to their scoped class.
const cx = bindClassNames(styles);

export type ButtonProps<TElement extends ElementType = "button"> = Comp0ButtonProps<TElement> & {
  variant?: ButtonVariant;
};

/**
 * `className` is appended as is. The Button's own styles sit in `@layer components`, so a
 * consumer's Tailwind utilities or plain CSS override them.
 */
export function Button<TElement extends ElementType = "button">({
  className,
  variant = "filled",
  children,
  ...props
}: ButtonProps<TElement>) {
  return (
    <Comp0Button
      {...(props as Comp0ButtonProps<TElement>)}
      data-variant={variant}
      // Hover and press select on `not-data-disabled`, so a button that turns disabled (or
      // pending) while hovered or held never shows those states; hover also selects on
      // `not-data-pressed`, so no two colour rules match at once. Disabled colours are stacked
      // on `data-variant`, which beats the variants' plain colours on specificity.
      //
      // Pressed, Figma draws the button with no fill and no edge, and the press shape (the span
      // below) behind the label in their place. The edge's 2px go into the padding (`px-4.5`, 18px),
      // so the label stays where it was. Nothing transitions: the colours change at once, also on
      // release.
      className={[
        cx(`
          preflight group/button relative isolate inline-flex h-10 items-center justify-center gap-2
          rounded-xl border-2 px-4 font-serif text-base font-bold outline-none select-none tap-highlight-none
          touch-callout-none
          data-disabled:pointer-events-none
          data-focus-visible:outline-2 data-focus-visible:outline-offset-3 data-focus-visible:outline-brand
          data-focus-visible:outline-dotted
          not-data-disabled:data-pressed:bg-transparent
          data-variant:data-disabled:border-dashed data-variant:data-disabled:border-ink-3
          data-variant:data-disabled:bg-transparent data-variant:data-disabled:text-ink-3
          not-data-[variant=text]:not-data-disabled:data-pressed:border-0
          not-data-[variant=text]:not-data-disabled:data-pressed:px-4.5
          data-[variant=destructive]:border-error data-[variant=destructive]:bg-paper
          data-[variant=destructive]:text-error
          data-[variant=destructive]:not-data-disabled:not-data-pressed:data-hovered:bg-wash
          data-[variant=filled]:border-brand data-[variant=filled]:bg-brand
          data-[variant=filled]:text-on-brand
          data-[variant=filled]:not-data-disabled:not-data-pressed:data-hovered:border-brand-hi
          data-[variant=filled]:not-data-disabled:not-data-pressed:data-hovered:bg-brand-hi
          data-[variant=outlined]:border-ink data-[variant=outlined]:bg-paper data-[variant=outlined]:text-ink
          data-[variant=outlined]:not-data-disabled:not-data-pressed:data-hovered:bg-wash
          data-[variant=text]:border-0 data-[variant=text]:px-3 data-[variant=text]:text-brand
          data-[variant=text]:underline
          data-[variant=text]:data-disabled:border-2
          data-[variant=text]:not-data-disabled:not-data-pressed:data-hovered:bg-wash
        `),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/*
       * The press shape: Figma's "press" layer (figma/button-press.json), the size of the button
       * and drawn behind its label. While the button is held it breathes between scale 1 and 0.94
       * (`animate-breathe`, figma/button-motion.json); it only shrinks, so nothing is drawn outside
       * the button. Under reduced motion it holds at 0.96. Its corners are the button's own
       * (`rounded-inherit`), so a consumer's radius in `className` reaches it too.
       */}
      <span
        aria-hidden="true"
        className={cx(`
          absolute inset-0 -z-10 hidden animate-breathe rounded-inherit border-2
          group-data-pressed/button:group-not-data-disabled/button:block
          motion-reduce:scale-96 motion-reduce:animate-none
          group-data-[variant=destructive]/button:border-error group-data-[variant=destructive]/button:bg-wash
          group-data-[variant=filled]/button:border-brand-hi group-data-[variant=filled]/button:bg-brand-hi
          group-data-[variant=outlined]/button:border-ink group-data-[variant=outlined]/button:bg-wash
          group-data-[variant=text]/button:border-0 group-data-[variant=text]/button:bg-wash
        `)}
      />
      {children}
    </Comp0Button>
  );
}
