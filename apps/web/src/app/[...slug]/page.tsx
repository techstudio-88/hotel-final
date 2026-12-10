import Link from "next/link";
import { Construction } from "lucide-react";
import { Shell } from "@/components/shell";
import { titleFor } from "@/lib/nav";

export default async function NotMigrated({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const path = "/" + slug.join("/");
  const title = titleFor(path) ?? slug.map((p) => p.replace(/-/g, " ")).join(" / ");
  return (
    <Shell active={path} title={title}>
      <div className="panel-card" style={{ maxWidth: 560 }}>
        <div className="empty-state">
          <div className="empty-icon"><Construction size={22} /></div>
          <b>{title}</b>
          <p>This QloApps section is not migrated yet. It will be switched on only when its real workflow works, so nothing here pretends to work.</p>
          <p style={{ marginTop: 16 }}><Link className="notice-link" href="/">Back to dashboard</Link></p>
        </div>
      </div>
    </Shell>
  );
}
