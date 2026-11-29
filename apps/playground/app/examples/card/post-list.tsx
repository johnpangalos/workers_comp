import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workers-comp/ui";

const posts = [
  {
    title: "The winds of 2025",
    date: "Jan 3, 2026",
    description: "A look back, and a look ahead.",
    draft: false,
    action: "View",
  },
  {
    title: "Obligatory AI post",
    date: "Nov 12, 2025",
    description: "Everyone else wrote one.",
    draft: true,
    action: "Publish",
  },
];

// Cards as a blog's admin lists its posts: the title, its date, a draft badge, and actions.
export default function PostList() {
  return (
    <ul className="flex max-w-2xl flex-col gap-4 p-8">
      {posts.map((post) => (
        <li key={post.title}>
          <Card>
            <CardHeader>
              <CardTitle as="h2">{post.title}</CardTitle>
              <CardDescription>{post.date}</CardDescription>
            </CardHeader>
            <CardContent>{post.description}</CardContent>
            <CardFooter>
              {post.draft && <Badge color="amber">Draft</Badge>}
              <Button variant="text" size="sm">
                Edit
              </Button>
              <Button variant="filled" size="sm">
                {post.action}
              </Button>
            </CardFooter>
          </Card>
        </li>
      ))}
    </ul>
  );
}
