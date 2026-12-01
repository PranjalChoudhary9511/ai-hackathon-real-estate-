import { redirect } from "next/navigation";

/** Short link to the signed-in person's profile (the page itself lives inside the dashboard). */
export default function ProfileAlias() {
  redirect("/dashboard/account");
}
