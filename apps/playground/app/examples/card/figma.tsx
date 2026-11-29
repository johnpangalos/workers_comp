import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workers-comp/ui";

// The page the Figma comparison drives (tests/card.figma.spec.ts): each Card part on its own, as
// Figma draws them on the Card page, then the Card that holds them. Figma draws the Card 384px
// wide (spacing/96) and the Card fills its container, so it sits in a w-96 column. Each part sits
// in a block wrapper with an id the spec finds it by, so it hugs its content as in Figma.
function Footer() {
  return (
    <CardFooter>
      <Button variant="text" size="sm">
        Button
      </Button>
      <Button variant="filled" size="sm">
        Button
      </Button>
    </CardFooter>
  );
}

function Header() {
  return (
    <CardHeader>
      <CardTitle>Report an injury</CardTitle>
      <CardDescription>Tell us what happened and when it happened.</CardDescription>
    </CardHeader>
  );
}

export default function Figma() {
  return (
    <div className="flex w-fit flex-col items-start gap-8 bg-white p-8">
      <div id="title">
        <CardTitle>Report an injury</CardTitle>
      </div>
      <div id="description">
        <CardDescription>Tell us what happened and when it happened.</CardDescription>
      </div>
      <div id="content">
        <CardContent>We review new claims within two working days.</CardContent>
      </div>
      <div id="header">
        <Header />
      </div>
      <div id="footer">
        <Footer />
      </div>
      <div id="card" className="w-96">
        <Card>
          <Header />
          <CardContent>We review new claims within two working days.</CardContent>
          <Footer />
        </Card>
      </div>
    </div>
  );
}
