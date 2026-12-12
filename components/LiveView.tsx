"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Download } from "./Icons";
import { BOARDS, href } from "@/lib/boards";
import { SB_URL, SB_KEY, type LivePost } from "@/lib/live";

export default function LiveView() {
  const [p, setP] = useState<LivePost | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    const id = new URLSearchParams(location.search).get("id");
    if (!id) return setErr("주소에 글 번호가 없습니다.");
    fetch(`${SB_URL}/rest/v1/hs_post?id=eq.${encodeURIComponent(id)}&select=*`, {
      headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` }, cache: "no-store",
    })
      .then((r) => r.json())
      .then((rows: LivePost[]) => (rows[0] ? setP(rows[0]) : setErr("글을 찾지 못했습니다. 지워졌을 수 있습니다.")))
      .catch(() => setErr("글을 불러오지 못했습니다. 잠시 뒤 다시 열어 보세요."));
  }, []);

  if (err) return <div className="mx-auto max-w-3xl px-6 pb-32 pt-44"><p className="border border-dust bg-white p-10 text-center text-slate">{err}</p><p className="mt-8 text-center"><Link href="/" className="pill pill-ink">홈으로</Link></p></div>;
  if (!p) return <div className="mx-auto max-w-3xl px-6 pb-32 pt-44"><p className="text-center text-slate">불러오는 중…</p></div>;

  const m = BOARDS.find((b) => b.code === p.board);
  return (
    <article className="pb-32">
      <header className="mx-auto max-w-5xl px-6 pb-12 pt-36 sm:px-8 sm:pt-44">
        <nav aria-label="현재 위치" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-slate">
          <Link href="/" className="hover:text-orange">홈</Link><span className="text-dust">/</span>
          {m && <><Link href={`/${m.section}/`} className="hover:text-orange">{m.section === "tv" ? "한성TV" : "한성LIFE"}</Link><span className="text-dust">/</span>
            <Link href={href(m)} className="hover:text-orange">{m.name}</Link></>}
        </nav>
        {m && <p className="eyebrow mb-5">{m.name}</p>}
        <h1 className="h-display text-[clamp(2.1rem,4.6vw,4rem)]">{p.title}</h1>
        <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-[15px] text-slate">
          {p.bible && <div className="flex gap-2"><dt className="font-bold text-ink">본문</dt><dd>{p.bible}</dd></div>}
          {p.preacher && <div className="flex gap-2"><dt className="font-bold text-ink">설교</dt><dd>{p.preacher}</dd></div>}
          <div className="flex gap-2"><dt className="font-bold text-ink">날짜</dt><dd style={{ fontFamily: "var(--font-display)" }}>{p.date.replace(/-/g, ".")}</dd></div>
        </dl>
      </header>

      {p.youtube.map((id, i) => (
        <div key={id} className="mx-auto mb-10 max-w-6xl px-3 sm:px-6">
          <div className="aspect-video overflow-hidden bg-ink">
            <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1${i === 0 ? "&autoplay=1" : ""}`} title={p.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />
          </div>
        </div>
      ))}

      <div className="mx-auto max-w-3xl px-6 sm:px-8">
        {p.body && <div className="prose-post" dangerouslySetInnerHTML={{ __html: p.body }} />}
        {p.images.length > 0 && (
          <div className="mt-10 space-y-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.images.map((u) => <img key={u} src={u} alt="" loading="lazy" className="w-full" />)}
          </div>
        )}
        {p.files.length > 0 && (
          <div className="mt-12 border border-dust bg-white p-6">
            <p className="eyebrow mb-4">첨부파일</p>
            <ul className="space-y-2">
              {p.files.map((f) => (
                <li key={f.url}><a href={f.url} download={f.name} target="_blank" rel="noopener" className="flex items-center justify-between gap-4 rounded-full bg-canvas px-5 py-3 hover:bg-ghost"><span className="truncate">{f.name}</span><Download /></a></li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-dust pt-10">
          {m ? <Link href={href(m)} className="pill pill-ink">{m.name} 목록</Link> : <Link href="/" className="pill pill-ink">홈으로</Link>}
          {p.writer && <span className="text-sm text-slate">올린 사람 · {p.writer}</span>}
        </div>
      </div>
    </article>
  );
}
