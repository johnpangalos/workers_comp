import { Chip } from "@workers-comp/ui";
import type { ComponentProps } from "react";

// A router-style link: takes `to`, renders an anchor, as an app's router link does.
function RouterLink({ to, children, ...props }: ComponentProps<"a"> & { to: string }) {
  return (
    <a {...props} href={to}>
      {children}
    </a>
  );
}

// The Chip's styles sit in @layer components, so anything in className wins without !important.
// Also the cases the Chip has to survive: disabled, a long label, and `as` a router link.
export default function Overrides() {
  return (
    <div className="flex min-h-screen items-start justify-center bg-gray-50 p-12">
      <div className="flex w-32 flex-col items-start gap-4">
        <Chip href="#chip">Default</Chip>
        <Chip href="#chip" className="rounded-none">
          Square
        </Chip>
        <Chip href="#chip" current className="rounded-none">
          Current square
        </Chip>
        <Chip href="#chip" disabled>
          Disabled
        </Chip>
        <Chip href="#chip" current disabled>
          Disabled current
        </Chip>
        <Chip href="#chip">Thursday leftovers from the big Sunday roast</Chip>
        <Chip as={RouterLink} to="#router" current>
          Router
        </Chip>
      </div>
    </div>
  );
}
