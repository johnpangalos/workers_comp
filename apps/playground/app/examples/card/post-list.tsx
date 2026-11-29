import {
  Badge,
  Button,
  Card,
  CardCode,
  CardDate,
  CardDescription,
  CardDetail,
  CardDetails,
  CardFooter,
  CardHeader,
  CardMeta,
  CardTitle,
  type BadgeStatus,
} from "@workers-comp/ui";

const posts: {
  title: string;
  code: string;
  date: string;
  dateLabel: string;
  description: string;
  adjuster: string;
  employer: string;
  status: BadgeStatus;
  selected: boolean;
}[] = [
  {
    title: "lower.back.strain",
    code: "WC-2026-0412",
    date: "2026-10-14",
    dateLabel: "October 14, 2026",
    description: "Lifting a box off the bottom shelf. Light duty for two weeks.",
    adjuster: "R. Okafor",
    employer: "Northgate Print Supply",
    status: "open",
    selected: true,
  },
  {
    title: "shoulder.sprain.right",
    code: "WC-2026-0377",
    date: "2026-09-29",
    dateLabel: "September 29, 2026",
    description: "Rotator cuff strain from overhead shelving. Physio twice a week.",
    adjuster: "T. Lindqvist",
    employer: "Harbor Freight Lines",
    status: "on-hold",
    selected: false,
  },
  {
    title: "hand.laceration.minor",
    code: "WC-2026-0301",
    date: "2026-09-03",
    dateLabel: "September 3, 2026",
    description: "Cut on a box cutter. Closed after one visit, with no lost time.",
    adjuster: "M. Adeyemi",
    employer: "Northgate Print Supply",
    status: "closed",
    selected: false,
  },
];

// Cards as a blog's article list: each post's meta, title, date, description and details, with
// the selected post marked for assistive technology as well as drawn.
export default function PostList() {
  return (
    <ul className="grid gap-6 bg-paper p-8 pb-24 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => (
        <li key={post.code}>
          <Card selected={post.selected} aria-current={post.selected || undefined}>
            <CardHeader>
              <CardMeta>
                <Badge status={post.status}>{post.status.replace("-", ".")}</Badge>
                <CardCode>{post.code}</CardCode>
              </CardMeta>
              <CardTitle as="h2">{post.title}</CardTitle>
              <CardDate dateTime={post.date}>{post.dateLabel}</CardDate>
              <CardDescription>{post.description}</CardDescription>
            </CardHeader>
            <CardDetails>
              <CardDetail term="adjuster">{post.adjuster}</CardDetail>
              <CardDetail term="employer">{post.employer}</CardDetail>
            </CardDetails>
            <CardFooter>
              <Button variant="text">Go to claim</Button>
            </CardFooter>
          </Card>
        </li>
      ))}
    </ul>
  );
}
