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

// The page the Figma comparison drives (tests/card.figma.spec.ts): each Card part on its own, as
// Figma draws them on the Card page, then the Card that holds them. Each part sits in a wrapper
// with an id the spec finds it by. The standalone wrappers hug their content; the Cards are w-96,
// as Figma draws them.
function Meta() {
  return (
    <CardMeta>
      <Badge dot={false}>open</Badge>
      <CardCode>WC-2026-0412</CardCode>
    </CardMeta>
  );
}

function Header() {
  return (
    <CardHeader>
      <Meta />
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
      <Button variant="text">Go to claim</Button>
    </CardFooter>
  );
}

function Content() {
  return <CardContent>Seen at Northgate Urgent Care the same day.</CardContent>;
}

function FullCard({ selected }: { selected?: boolean }) {
  return (
    <Card selected={selected}>
      <Header />
      <Details />
      <Content />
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
      <div id="card" className="w-96">
        <FullCard />
      </div>
      <div id="card-selected" className="w-96">
        <FullCard selected />
      </div>
      <section data-theme="dark" className="flex gap-10 bg-paper p-10">
        <Card className="w-96">
          <Header />
          <Details />
          <Content />
          <Footer />
        </Card>
        <Card className="w-96" selected>
          <Header />
          <Details />
          <Content />
          <Footer />
        </Card>
      </section>
    </div>
  );
}
