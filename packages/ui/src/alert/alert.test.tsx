import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Alert, type AlertTone, type AlertVariant } from "./alert";

// These tests cover structure and the classes the rendered elements carry. What those classes
// look like is checked in a real browser (the playground's Figma spec).

const tones: AlertTone[] = ["info", "success", "warning", "error"];
const variants: AlertVariant[] = ["inline", "banner"];

// The classes an Alert of this variant and tone renders with, and no className.
function ownClasses(variant: AlertVariant, tone: AlertTone) {
  const { container, unmount } = render(
    <Alert variant={variant} tone={tone} title="Own">
      Text
    </Alert>,
  );
  const classes = container.firstElementChild!.getAttribute("class")!;
  unmount();
  return classes;
}

// The part of the structure a test asks about, found by its slot.
function slot(container: HTMLElement, name: string) {
  return container.querySelector(`[data-slot="${name}"]`);
}

describe("Alert, both variants", () => {
  it.each(variants)("variant=%s is a plain div with no role, and carries its variant and tone", (variant) => {
    const { container } = render(
      <Alert variant={variant} title="Draft">
        This post is not published
      </Alert>,
    );
    const alert = container.firstElementChild!;
    expect(alert.tagName).toBe("DIV");
    expect(alert).not.toHaveAttribute("role");
    expect(alert).toHaveAttribute("data-variant", variant);
    expect(alert).toHaveAttribute("data-tone", "info");
  });

  it("defaults to the inline variant and the info tone", () => {
    const { container } = render(<Alert title="Draft">Text</Alert>);
    const alert = container.firstElementChild!;
    expect(alert).toHaveAttribute("data-variant", "inline");
    expect(alert).toHaveAttribute("data-tone", "info");
  });

  it.each(variants.flatMap((variant) => tones.map((tone) => [variant, tone] as const)))(
    "variant=%s tone=%s sets data-tone on the root",
    (variant, tone) => {
      const { container } = render(
        <Alert variant={variant} tone={tone} title="Title">
          Text
        </Alert>,
      );
      expect(container.firstElementChild).toHaveAttribute("data-tone", tone);
    },
  );

  it.each(tones)(
    "inline tone=%s: the band is followed by a body holding the title and description",
    (tone) => {
      const { container } = render(
        <Alert tone={tone} title="Title">
          Text
        </Alert>,
      );
      const [band, body] = [...container.firstElementChild!.children];
      expect(band).toHaveAttribute("data-slot", "band");
      expect(body).toHaveAttribute("data-slot", "body");
      expect(slot(container, "title")!.parentElement).toBe(body);
      expect(slot(container, "description")!.parentElement).toBe(body);
    },
  );

  it.each(tones)("banner tone=%s: a box holds the title and description", (tone) => {
    const { container } = render(
      <Alert variant="banner" tone={tone} title="Title">
        Text
      </Alert>,
    );
    const [box] = [...container.firstElementChild!.children];
    expect(box).toHaveAttribute("data-slot", "box");
    expect(slot(container, "title")!.parentElement).toBe(box);
    expect(slot(container, "description")!.parentElement).toBe(box);
  });

  it.each(variants)("variant=%s has no arbitrary values in any class", (variant) => {
    const { container } = render(
      <Alert variant={variant} title="Title" tone="error">
        Text
      </Alert>,
    );
    const names = [...container.querySelectorAll("*")].flatMap((element) => [...element.classList]);
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((name) => /(?<!data)-\[/.test(name))).toEqual([]);
  });

  it.each(variants)(
    "variant=%s renders the 0 title and description, and omits null, false and empty",
    (variant) => {
      const { container } = render(
        <Alert variant={variant} title={0}>
          {0}
        </Alert>,
      );
      expect(slot(container, "title")).toHaveTextContent("0");
      expect(slot(container, "description")).toHaveTextContent("0");

      for (const empty of [null, false, ""] as const) {
        const { container: none, unmount } = render(
          <Alert variant={variant} title={empty}>
            {empty}
          </Alert>,
        );
        expect(slot(none, "title")).toBeNull();
        expect(slot(none, "description")).toBeNull();
        unmount();
      }
    },
  );

  it.each(variants)("variant=%s passes a role and other props through to the root", (variant) => {
    render(
      <Alert variant={variant} role="alert" id="failed" tone="error" title="Couldn't save">
        Try again.
      </Alert>,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveAttribute("id", "failed");
    expect(alert).toHaveTextContent("Couldn't save");
  });

  it.each(variants)("variant=%s holds rich content in the description", (variant) => {
    render(
      <Alert variant={variant} title="Failed">
        Try again or <a href="/help">get help</a>.
      </Alert>,
    );
    expect(
      screen.getByRole("link", { name: "get help" }).closest('[data-slot="description"]'),
    ).not.toBeNull();
  });

  it.each(variants)("variant=%s appends className after its own classes", (variant) => {
    const own = ownClasses(variant, "info");
    const { container } = render(
      <Alert variant={variant} className="mb-4" title="Own">
        Text
      </Alert>,
    );
    expect(container.firstElementChild!.getAttribute("class")).toBe(`${own} mb-4`);
  });

  it.each(variants)(
    "variant=%s carries no stray class entries when className is missing or empty",
    (variant) => {
      for (const className of [undefined, ""]) {
        const { container, unmount } = render(
          <Alert variant={variant} className={className} title="Own">
            Text
          </Alert>,
        );
        const classes = container.firstElementChild!.getAttribute("class")!;
        expect(classes).not.toMatch(/\bundefined\b|\bfalse\b|^\s|\s$|\s\s/);
        unmount();
      }
    },
  );

  it.each(variants)(
    "variant=%s: a consumer's data-tone and data-variant don't override the component's",
    (variant) => {
      const { container } = render(
        <Alert variant={variant} tone="warning" data-tone="error" data-variant="inline" title="Own">
          Text
        </Alert>,
      );
      const alert = container.firstElementChild!;
      expect(alert).toHaveAttribute("data-tone", "warning");
      expect(alert).toHaveAttribute("data-variant", variant);
    },
  );

  it.each(variants)("variant=%s with a title and no description renders only the title", (variant) => {
    const { container } = render(<Alert variant={variant} title="Only a title" />);
    expect(slot(container, "description")).toBeNull();
    expect(slot(container, "title")).toHaveTextContent("Only a title");
  });

  it.each(variants)("variant=%s with a description and no title renders only the description", (variant) => {
    const { container } = render(<Alert variant={variant}>Only text</Alert>);
    expect(slot(container, "title")).toBeNull();
    expect(slot(container, "description")).toHaveTextContent("Only text");
  });

  it.each(variants)("variant=%s with neither renders its frame with no title or description", (variant) => {
    const { container } = render(<Alert variant={variant} />);
    const alert = container.firstElementChild!;
    expect(alert).toHaveAttribute("data-variant", variant);
    expect(slot(container, "title")).toBeNull();
    expect(slot(container, "description")).toBeNull();
  });

  it("an unknown tone at runtime renders without tone classes and doesn't throw", () => {
    const { container } = render(
      <Alert tone={"nope" as AlertTone} title="Title">
        Text
      </Alert>,
    );
    expect(container.firstElementChild).toHaveAttribute("data-tone", "nope");
    expect(screen.getByText("Text")).toBeInTheDocument();
  });
});

describe("Alert, inline", () => {
  it("renders the band, then the body with the title and description", () => {
    const { container } = render(<Alert title="Draft">This post is not published</Alert>);
    const alert = container.firstElementChild!;
    const [band, body] = [...alert.children];
    expect(band).toHaveAttribute("data-slot", "band");
    expect(band).toHaveAttribute("aria-hidden", "true");
    expect(band!.textContent).toBe("");
    expect(body).toHaveAttribute("data-slot", "body");
    const [title, description] = [...body!.children];
    expect(title).toHaveAttribute("data-slot", "title");
    expect(title!.tagName).toBe("P");
    expect(title).toHaveTextContent("Draft");
    expect(description).toHaveAttribute("data-slot", "description");
    expect(description).toHaveTextContent("This post is not published");
  });

  it("gives the root the 2px ink frame and paper fill, and the title the Footnote type", () => {
    const { container } = render(<Alert title="Title">Text</Alert>);
    expect(container.firstElementChild).toHaveClass(
      "flex",
      "w-full",
      "flex-row",
      "border-2",
      "border-ink",
      "bg-paper",
      "font-serif",
    );
    // The title is the body's own text: the body carries its type and colour, and the
    // description overrides them.
    expect(slot(container, "body")).toHaveClass("text-lg", "font-bold", "text-ink");
    expect(slot(container, "description")).toHaveClass("text-base", "font-normal", "text-ink-2");
    expect(slot(container, "body")).toHaveClass(
      "flex",
      "min-w-0",
      "flex-1",
      "flex-col",
      "gap-0.5",
      "pt-3",
      "px-4",
      "pb-3.5",
    );
  });

  it("gives the band its 14px width, 2px ink right edge and tone fill", () => {
    const { container } = render(<Alert title="Title">Text</Alert>);
    expect(slot(container, "band")).toHaveClass(
      "w-3.5",
      "shrink-0",
      "self-stretch",
      "border-r-2",
      "border-ink",
      "data-[tone=info]:bg-hazard",
      "data-[tone=warning]:bg-hazard-warn",
      "data-[tone=error]:bg-error",
      "data-[tone=success]:bg-success",
    );
  });

  it.each(tones)(
    "tone=%s: the root and band take the tone's edge and fill, and the title takes its colour",
    (tone) => {
      const { container } = render(
        <Alert tone={tone} title="Title">
          Text
        </Alert>,
      );
      const alert = container.firstElementChild!;
      const band = slot(container, "band")!;
      // The tone's classes are all on the element and apply by its data-tone, so check the error's.
      expect(alert).toHaveClass("data-[tone=error]:border-error");
      expect(band).toHaveClass("data-[tone=error]:border-error", "data-[tone=error]:bg-error");
      expect(slot(container, "body")).toHaveClass("data-[tone=error]:text-error");
    },
  );

  it.each(tones)("tone=%s sets data-tone on the inline body and description", (tone) => {
    const { container } = render(
      <Alert tone={tone} title="Title">
        Text
      </Alert>,
    );
    expect(slot(container, "body")).toHaveAttribute("data-tone", tone);
    expect(slot(container, "description")).toHaveAttribute("data-tone", tone);
  });

  it.each(["info", "warning", "error"] as const)(
    "tone=%s draws the band's 6px stripes in hazard-ink",
    (tone) => {
      const { container } = render(
        <Alert tone={tone} title="Title">
          Text
        </Alert>,
      );
      expect(slot(container, "band")).toHaveClass(
        `data-[tone=${tone}]:stripes-hazard-ink`,
        `data-[tone=${tone}]:stripe-1.5`,
      );
    },
  );

  it("success draws no stripes, a solid band only", () => {
    const { container } = render(
      <Alert tone="success" title="Title">
        Text
      </Alert>,
    );
    expect(slot(container, "band")!.className).not.toMatch(/data-\[tone=success\]:stripe/);
  });
});

describe("Alert, banner", () => {
  it("renders the box, with the title above the description and no band", () => {
    const { container } = render(
      <Alert variant="banner" title="Deadline alert">
        Closes in 2 days.
      </Alert>,
    );
    const alert = container.firstElementChild!;
    expect(slot(container, "band")).toBeNull();
    const [box] = [...alert.children];
    expect(box).toHaveAttribute("data-slot", "box");
    const [title, description] = [...box!.children];
    expect(title).toHaveAttribute("data-slot", "title");
    expect(title!.tagName).toBe("P");
    expect(title).toHaveTextContent("Deadline alert");
    expect(description).toHaveAttribute("data-slot", "description");
    expect(description).toHaveTextContent("Closes in 2 days.");
  });

  it("gives the root the 36px vertical padding, centres the box, and keeps the font", () => {
    const { container } = render(
      <Alert variant="banner" title="Title">
        Text
      </Alert>,
    );
    expect(container.firstElementChild).toHaveClass(
      "flex",
      "w-full",
      "flex-row",
      "justify-center",
      "px-4",
      "py-9",
      "font-serif",
    );
    expect(slot(container, "box")).toHaveClass(
      "flex",
      "w-full",
      "max-w-md",
      "flex-col",
      "items-center",
      "gap-0.5",
      "border-8",
      "border-black",
      "bg-white",
      "px-5",
      "py-2.5",
    );
  });

  it("gives the title the 30px uppercase type and the description the 16px centred type", () => {
    const { container } = render(
      <Alert variant="banner" title="Title">
        Text
      </Alert>,
    );
    expect(slot(container, "title")).toHaveClass("text-3xl", "font-medium", "text-black", "uppercase");
    expect(slot(container, "description")).toHaveClass(
      "w-full",
      "text-center",
      "text-base",
      "font-normal",
      "text-stone-700",
    );
  });

  it.each(tones)("tone=%s takes its solid fill on the root, not a band", (tone) => {
    const fill = {
      info: "bg-yellow-400",
      success: "bg-green-700",
      warning: "bg-orange-500",
      error: "bg-red-600",
    }[tone];
    const { container } = render(
      <Alert variant="banner" tone={tone} title="Title">
        Text
      </Alert>,
    );
    expect(container.firstElementChild).toHaveClass(`data-[tone=${tone}]:${fill}`);
  });

  it.each(["info", "warning", "error"] as const)("tone=%s draws the root's 30px gray stripes", (tone) => {
    const { container } = render(
      <Alert variant="banner" tone={tone} title="Title">
        Text
      </Alert>,
    );
    expect(container.firstElementChild).toHaveClass(
      `data-[tone=${tone}]:stripes-gray-700`,
      `data-[tone=${tone}]:stripe-7.5`,
    );
  });

  it("success draws no stripes on the banner, a solid fill only", () => {
    const { container } = render(
      <Alert variant="banner" tone="success" title="Title">
        Text
      </Alert>,
    );
    expect(container.firstElementChild!.className).not.toMatch(/data-\[tone=success\]:stripe/);
  });

  it("a banner with no title or no description still renders its box", () => {
    const { container: noTitle } = render(<Alert variant="banner">Only text</Alert>);
    expect(noTitle.querySelector('[data-slot="box"]')).not.toBeNull();
    expect(slot(noTitle, "title")).toBeNull();
    const { container: noText } = render(<Alert variant="banner" title="Only a title" />);
    expect(noText.querySelector('[data-slot="box"]')).not.toBeNull();
    expect(slot(noText, "description")).toBeNull();
  });

  it("tone=error with variant=banner takes the error's solid fill and stripes, not the inline ones", () => {
    const { container } = render(
      <Alert variant="banner" tone="error" title="Title">
        Text
      </Alert>,
    );
    expect(container.firstElementChild).toHaveClass("data-[tone=error]:bg-red-600");
    expect(slot(container, "band")).toBeNull();
  });

  it("a consumer's className is appended to the banner root after its own classes", () => {
    const own = ownClasses("banner", "info");
    const { container } = render(
      <Alert variant="banner" className="mb-4" title="Own">
        Text
      </Alert>,
    );
    expect(container.firstElementChild!.getAttribute("class")).toBe(`${own} mb-4`);
  });
});
