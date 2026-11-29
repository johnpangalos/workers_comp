import { Button } from "@workers-comp/ui";
import { Form, useNavigation } from "react-router";
import type { Route } from "./+types/form";

// Pretend to send the invite, slowly enough to see the pending state.
export async function clientAction({ request }: Route.ClientActionArgs) {
  const email = String((await request.formData()).get("email"));
  await new Promise((resolve) => setTimeout(resolve, 1200));
  return { sent: email };
}

export default function InviteForm({ actionData: result }: Route.ComponentProps) {
  const navigation = useNavigation();
  const sending = navigation.state === "submitting";

  return (
    <div className="flex min-h-screen items-start justify-center bg-wash p-4 sm:p-12">
      <Form
        method="post"
        className="w-full max-w-sm rounded-lg bg-paper p-6 text-ink shadow-sm ring-1 ring-rule"
      >
        <h1 className="text-base font-semibold">Invite a teammate</h1>
        <label htmlFor="email" className="mt-4 block text-sm font-medium text-ink-2">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          placeholder="sam@example.com"
          className="mt-1 w-full rounded-md border border-rule bg-paper px-3 py-2 text-sm text-ink placeholder:text-ink-3 focus:border-brand focus:outline-none"
        />
        {result && <p className="mt-3 text-sm text-ink-3">Invite sent to {result.sent}.</p>}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button type="reset" variant="text">
            Clear
          </Button>
          <Button type="submit" pending={sending}>
            {sending && "Sending…"}
            {!sending && "Send invite"}
          </Button>
        </div>
      </Form>
    </div>
  );
}
