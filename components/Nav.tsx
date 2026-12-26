"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import { MENU } from "@/lib/boards";
import { MINISTRIES } from "@/lib/ministries";
import { ArrowUpRight } from "./Icons";

const TOP: [string, string][] = [["교회안내", "/about/"], ["부서", "/ministries/"], ["한성TV", "/tv/"], ["한성LIFE", "/life/"], ["생방송", "/live/"], ["H-빌리지", "https://hansung-h-village.netlify.app/"]];

// 대메뉴에 마우스를 올리면 펼쳐지는 소메뉴. 전체 메뉴(MENU)와 부서 목록을 그대로 쓴다.
const SUB: Record<string, [string, string][]> = {
  "/about/": MENU[0].items,
  "/ministries/": MINISTRIES.map((m) => [m.name, `/ministries/#${m.id}`] as [string, string]),
  "/tv/": MENU[1].items,
  "/life/": MENU[2].items,
};

export default function Nav() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  useEffect(() => {
    let last = 0;
    const onScroll = () => { const y = window.scrollY; setHidden(y > 240 && y > last); last = y; };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 px-3 pt-3 transition-transform duration-500 sm:px-6 sm:pt-5 ${hidden && !open ? "-translate-y-[130%]" : ""}`}>
        <nav aria-label="주요 메뉴" className="mx-auto flex h-16 max-w-[1280px] items-center justify-between border border-ink bg-canvas/95 pl-5 pr-2 backdrop-blur-md sm:pl-7">
          <Link href="/" aria-label="한성교회 홈"><Logo className="h-8 sm:h-10" /></Link>
          <ul className="hidden items-center gap-1 lg:flex">
            {TOP.map(([t, h]) => {
              const sub = SUB[h];
              return (
                <li key={h} className="group relative flex h-16 items-center">
                  {h.startsWith("http") ? (
                    <a href={h} target="_blank" rel="noopener" className="inline-flex items-center gap-1 px-4 py-2 text-[12px] font-bold uppercase tracking-[0.14em] transition-colors hover:bg-orange-light">{t}<ArrowUpRight size={12} /></a>
                  ) : (
                    <Link href={h} className={`px-4 py-2 text-[12px] font-bold uppercase tracking-[0.14em] transition-colors hover:bg-orange-light ${path?.startsWith(h) ? "bg-orange-light" : ""}`}>{t}</Link>
                  )}
                  {sub && (
                    <div className="invisible absolute left-0 top-full z-10 w-56 border border-ink bg-canvas opacity-0 transition-opacity duration-150 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                      <ul>
                        {sub.map(([st, sh]) => (
                          <li key={sh}>
                            <Link href={sh} className="block border-b border-ink/10 px-4 py-2.5 text-[13px] font-bold tracking-[-0.01em] last:border-b-0 hover:bg-orange-light">{st}</Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="flex items-center gap-2">
            <Link href="/newcomer/" className="pill pill-orange hidden !py-2.5 text-sm sm:inline-flex">새가족 등록</Link>
            <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="menu-overlay" className="pill pill-ink whitespace-nowrap !py-2.5 text-sm">
              <span style={{ fontFamily: "var(--font-display)" }}>{open ? "CLOSE" : "MENU"}</span>
              <span className="relative block h-3 w-4" aria-hidden="true">
                <span className={`absolute left-0 h-[1.5px] w-4 bg-current transition-all duration-300 ${open ? "top-1.5 rotate-45" : "top-0.5"}`} />
                <span className={`absolute left-0 h-[1.5px] w-4 bg-current transition-all duration-300 ${open ? "top-1.5 -rotate-45" : "top-2.5"}`} />
              </span>
            </button>
          </div>
        </nav>
      </header>

      <div id="menu-overlay" role="dialog" aria-modal="true" aria-label="전체 메뉴" hidden={!open}
        className="fixed inset-0 z-40 overflow-y-auto bg-ink text-canvas">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-6 pb-16 pt-32 sm:px-8 md:grid-cols-2 xl:grid-cols-4">
          {MENU.map((g, gi) => (
            <div key={g.title} className="animate-[fadeUp_.6s_both]" style={{ animationDelay: `${gi * 70}ms` }}>
              <p className="eyebrow mb-5 text-canvas/50">{g.en}</p>
              <p className="mb-6 text-4xl font-bold tracking-[-0.04em] sm:text-5xl">{g.title}</p>
              <ul className="space-y-1">
                {g.items.map(([t, h]) => (
                  <li key={h}>
                    {h.startsWith("http") ? (
                      <a href={h} target="_blank" rel="noopener" className="group flex items-center justify-between border-b border-white/10 py-3 text-lg text-canvas/80 transition-colors hover:text-orange-light">
                        {t}<ArrowUpRight className="opacity-60 transition-opacity group-hover:opacity-100" />
                      </a>
                    ) : (
                      <Link href={h} className="group flex items-center justify-between border-b border-white/10 py-3 text-lg text-canvas/80 transition-colors hover:text-orange-light">
                        {t}<ArrowUpRight className="opacity-0 transition-opacity group-hover:opacity-100" />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
