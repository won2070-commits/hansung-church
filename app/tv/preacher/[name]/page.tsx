import { PreacherPage, preacherParams } from "@/components/Sections";
export const dynamicParams = false;
export const generateStaticParams = () => preacherParams();
export async function generateMetadata({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  return { title: `${decodeURIComponent(name)} 설교 영상` };
}
export default async function Page({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  return <PreacherPage name={decodeURIComponent(name)} />;
}
