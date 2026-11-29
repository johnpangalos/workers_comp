import { Button } from "@workers-comp/ui";

const variants = ["filled", "outlined", "text", "destructive"] as const;

// The page the Figma comparison drives (tests/button.figma.spec.ts): one enabled and one
// disabled Button per variant, on the theme's paper with the Figma label, so each can be put in
// a Figma state and measured against figma/button.json (and, in dark mode, button-dark.json).
export default function Figma() {
  return (
    <div className="flex w-fit flex-col gap-8 bg-paper p-8">
      {variants.map((variant) => (
        <div key={variant} className="flex items-start gap-8">
          <div>
            <Button variant={variant}>Button</Button>
          </div>
          <div>
            <Button variant={variant} disabled>
              Button
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
