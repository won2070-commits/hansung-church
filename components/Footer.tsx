import Link from "next/link";
import Logo from "./Logo";
import { MENU } from "@/lib/boards";
import { site, asset } from "@/lib/data";
import { ArrowUpRight } from "./Icons";

export default function Footer() {
  const c = site().contact;
  return (
    <footer className="bg-ink pb-36 pt-24 text-canvas sm:pb-28">
      <div className="mx-auto max-w-[1280px] px-6 sm:px-8">
        <div className="flex flex-col justify-between gap-10 border-b border-white/15 pb-16 lg:flex-row lg:items-end">
          <p className="h-display max-w-4xl text-[clamp(2.4rem,5.5vw,5rem)]">언제든, 여기서<br />당신을 기다릴게요.</p>
          <div className="flex flex-wrap gap-3">
            <Link href="/newcomer/" className="pill bg-orange-light text-ink hover:bg-white">새가족 등록 <ArrowUpRight /></Link>
            <a href={`tel:${c.tel}`} className="pill pill-line">{c.tel}</a>
          </div>
        </div>
        <div className="grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-4">
          {MENU.map((g) => (
            <div key={g.title}>
              <p className="eyebrow mb-5 text-canvas/45">{g.title}</p>
              <ul className="space-y-2.5 text-[15px] text-canvas/80">
                {g.items.slice(0, 8).map(([t, h]) => <li key={h}><Link className="hover:text-orange-light" href={h}>{t}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="mb-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-[auto_1fr_1fr_1fr] lg:items-stretch">
          <p className="eyebrow self-center text-canvas/50 sm:col-span-2 lg:col-span-1 lg:pr-6">함께하는 곳</p>
          <div className="flex items-center gap-5 border border-white/20 p-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("brand/cafe-boaz-white.svg")} alt="cafeBoaz 보아즈" className="h-12 w-auto" />
            <span><span className="block font-bold">카페 보아즈</span><span className="block text-sm text-canvas/55">한성교회 카페</span></span>
          </div>
          <div className="flex items-center gap-5 border border-white/20 p-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("brand/jacobs-ladder-white.svg")} alt="Jacob's Ladder 제이콥스 래더" className="h-14 w-auto" />
            <span><span className="block font-bold">제이콥스 래더</span><span className="block text-sm text-canvas/55">출판사 · 『들리는 설교, 끌리는 설교』</span></span>
          </div>
          <a href="https://www.happymaker.academy/" target="_blank" rel="noopener" className="flex items-center gap-5 border border-white/20 p-5 hover:border-orange-light hover:text-orange-light">
            <span aria-hidden="true" className="flex h-14 shrink-0 items-center text-3xl font-extrabold tracking-[-0.05em]" style={{ fontFamily: "var(--font-display)" }}>H.LAB</span>
            <span><span className="block font-bold">행축연구소</span><span className="block text-sm text-canvas/55">홈페이지 바로가기 ↗</span></span>
          </a>
        </div>
        <a href={`tel:${c.tel}`} className="group mb-12 flex flex-wrap items-center justify-between gap-4 border border-white/25 p-6 transition-colors hover:border-orange-light hover:bg-orange-light hover:text-ink">
          <span><span className="block text-[11px] font-bold uppercase tracking-[0.18em] opacity-60">Need care?</span><span className="mt-1 block text-xl font-bold tracking-[-0.03em]">도움이나 기도가 필요하신가요? 언제든 연락 주세요.</span></span>
          <span className="text-lg font-bold" style={{ fontFamily: "var(--font-display)" }}>{c.tel} ↗</span>
        </a>
        <div className="flex flex-col gap-6 border-t border-white/15 pt-10 text-sm text-canvas/55 lg:flex-row lg:items-center lg:justify-between">
          <Logo light className="h-12 self-start lg:self-center" />
          <address className="not-italic leading-7">
            {c.denomination} 한성교회 · (우 {c.zip}) {c.address}<br />
            대표전화 {c.tel} · 팩스 {c.fax} · <a className="hover:text-canvas" href={`mailto:${c.email}`}>{c.email}</a>
          </address>
          <div className="flex gap-2">
            {Object.entries({ YouTube: c.sns.youtube, Instagram: c.sns.instagram, Facebook: c.sns.facebook }).map(([k, v]) => (
              <a key={k} href={v} target="_blank" rel="noopener" className="rounded-full border border-white/25 px-4 py-2 text-canvas/80 hover:border-orange-light hover:text-orange-light">{k}</a>
            ))}
          </div>
        </div>
        <p className="mt-8 text-xs text-canvas/35">© {new Date().getFullYear()} HANSUNG PRESBYTERIAN CHURCH. <Link className="underline" href="/privacy/">개인정보처리방침</Link> · <Link className="underline" href="/write/">글 올리기</Link></p>
      </div>
    </footer>
  );
}
