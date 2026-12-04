import { Alert } from "@workers-comp/ui";

// Alerts as a blog's admin uses them: a banner above a draft, and the messages a save leaves.
// The banner is the blocking, full-width kind.
export default function PostStatus() {
  return (
    <div className="flex max-w-2xl flex-col gap-4 p-8 pb-24">
      <Alert tone="warning" title="Draft">
        This post is not published.
      </Alert>
      <Alert aria-live="polite" tone="success" title="Saved">
        Your changes are saved. Publish the post to put it on the blog.
      </Alert>
      <Alert role="alert" tone="error" title="Couldn't save">
        GitHub didn't answer. Check your connection and try again.
      </Alert>
      <Alert tone="info">Posts go live a minute or two after you publish them.</Alert>
      <Alert variant="banner" role="alert" tone="warning" title="Deadline alert">
        This claim closes in 2 days if the C-3 form isn't filed.
      </Alert>
    </div>
  );
}
