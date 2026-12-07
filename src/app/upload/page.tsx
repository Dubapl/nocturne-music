import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { UploadForm } from "@/components/upload/upload-form";
import { db } from "@/db";
import { tracks } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { listTracksByIds } from "@/lib/services/tracks";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Upload" };

export default async function UploadPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Fupload");

  const rows = await db
    .select({ id: tracks.id })
    .from(tracks)
    .where(eq(tracks.uploadedBy, user.id))
    .orderBy(desc(tracks.createdAt))
    .limit(20);

  const uploads = await listTracksByIds(rows.map((row) => row.id), user.id);

  return <UploadForm uploads={uploads} userName={user.name} />;
}
