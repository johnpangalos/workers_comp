import {
  Badge,
  Button,
  Card,
  CardCode,
  CardContent,
  CardDate,
  CardDescription,
  CardDetail,
  CardDetails,
  CardFooter,
  CardHeader,
  CardMeta,
  CardTitle,
} from "@workers-comp/ui";
import type { ReactNode } from "react";

// The page the Figma comparison drives (tests/card.figma.spec.ts): each Card part on its own, as
// Figma draws them on the Card page, then the frames "Card light" and "Card dark", each holding an
// unselected and a selected Card with the Theme mode set. Each part sits in a wrapper with an id the
// spec finds it by. The standalone wrappers hug their content; the Cards are w-96 (spacing/96), as
// Figma draws them.
// The Badge's label is its own text in the standalone CardMeta, where the Badge is measured as a
// component (its label's position included); inside a Card, where Figma's export gives the label a
// text entry of its own, it is wrapped in a span the spec finds it by, as the Badge pages do.
function Meta({ wrapLabel = false }: { wrapLabel?: boolean }) {
  let label: ReactNode = "open";
  if (wrapLabel) label = <span>open</span>;
  return (
    <CardMeta>
      <Badge status="open">{label}</Badge>
      <CardCode>WC-2026-0412</CardCode>
    </CardMeta>
  );
}

function Header() {
  return (
    <CardHeader>
      <Meta wrapLabel />
      <CardTitle>lower.back.strain</CardTitle>
      <CardDate dateTime="2026-10-14">October 14, 2026</CardDate>
      <CardDescription>Lifting a box off the bottom shelf. Light duty for two weeks.</CardDescription>
    </CardHeader>
  );
}

function Details() {
  return (
    <CardDetails>
      <CardDetail term="adjuster">R. Okafor</CardDetail>
      <CardDetail term="employer">Northgate Print Supply</CardDetail>
    </CardDetails>
  );
}

function Footer() {
  return (
    <CardFooter>
      <Button variant="text">
        <span>Go to claim</span>
      </Button>
    </CardFooter>
  );
}

function Content() {
  return <CardContent>Seen at Northgate Urgent Care the same day.</CardContent>;
}

function FullCard({ selected }: { selected?: boolean }) {
  return (
    <Card className="w-96" selected={selected}>
      <Header />
      <Details />
      <Footer />
    </Card>
  );
}

export default function Figma() {
  return (
    <div className="flex w-fit flex-col items-start gap-8 bg-paper p-8">
      <div id="meta">
        <Meta />
      </div>
      <div id="title">
        <CardTitle>lower.back.strain</CardTitle>
      </div>
      <div id="date">
        <CardDate dateTime="2026-10-14">October 14, 2026</CardDate>
      </div>
      <div id="description">
        <CardDescription>Lifting a box off the bottom shelf. Light duty for two weeks.</CardDescription>
      </div>
      <div id="header">
        <Header />
      </div>
      <div id="code">
        <CardCode>WC-2026-0412</CardCode>
      </div>
      <div id="detail">
        <CardDetail term="adjuster">R. Okafor</CardDetail>
      </div>
      <div id="details">
        <Details />
      </div>
      <div id="content">
        <Content />
      </div>
      <div id="footer">
        <Footer />
      </div>
      <section id="light" data-theme="light" className="flex items-start gap-10 bg-paper p-10">
        <FullCard />
        <FullCard selected />
      </section>
      <section id="dark" data-theme="dark" className="flex items-start gap-10 bg-paper p-10">
        <FullCard />
        <FullCard selected />
      </section>
    </div>
  );
}
