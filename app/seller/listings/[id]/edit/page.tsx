import { redirect } from "next/navigation";

export default async function EditListing({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/sell/new/${id}/1`);
}
