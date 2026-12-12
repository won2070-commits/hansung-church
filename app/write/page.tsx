import Write from "@/components/Write";
import { site } from "@/lib/data";

export const metadata = { title: "글 올리기", robots: { index: false, follow: false } };

export default function Page() {
  const names = site().pastors.flatMap((g) => g.members.map((m) => m.name.replace(/\s*(원로목사|담임목사|목사|전도사|강도사|간사|선교사|교수)$/, "")));
  return <Write names={names} />;
}
