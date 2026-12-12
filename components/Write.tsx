"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BOARDS, BASE, type BoardMeta } from "@/lib/boards";
import { livePosts, rpc, shrink, toHtml, upload, ytId, type LivePost } from "@/lib/live";

const today = () => new Date().toLocaleDateString("sv-SE");
const blank = {
  id: 0, title: "", date: today(), writer: "", preacher: "", bible: "",
  youtube: "", body: "", images: [] as string[], files: [] as { name: string; url: string }[],
};
type Form = typeof blank;

const L = ({ children }: { children: React.ReactNode }) =>
  <span className="mb-2 block text-sm font-bold text-ink">{children}</span>;
const box = "h-12 w-full border border-[var(--hairline-strong)] bg-white px-4 text-[15px] outline-none focus:border-2 focus:border-orange";

export default function Write({ names }: { names: string[] }) {
  const [pw, setPw] = useState("");
  const [tryPw, setTryPw] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [meta, setMeta] = useState<BoardMeta | null>(null);
  const [f, setF] = useState<Form>(blank);
  const [doneId, setDoneId] = useState(0);
  const [mine, setMine] = useState<LivePost[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("hs_pw");
    if (saved) rpc<boolean>("hs_ok", { p_pw: saved }).then((ok) => ok && setPw(saved)).catch(() => {});
    setF((x) => ({ ...x, writer: localStorage.getItem("hs_writer") ?? "" }));
  }, []);

  const reload = useCallback(() => { livePosts().then(setMine).catch(() => {}); }, []);
  useEffect(() => { if (pw) reload(); }, [pw, reload]);

  const login = async () => {
    setBusy(true); setMsg("");
    try {
      if (await rpc<boolean>("hs_ok", { p_pw: tryPw })) { localStorage.setItem("hs_pw", tryPw); setPw(tryPw); }
      else setMsg("암호가 다릅니다.");
    } catch { setMsg("지금은 연결이 안 됩니다. 잠시 뒤 다시 해 보세요."); }
    setBusy(false);
  };

  const pick = async (e: React.ChangeEvent<HTMLInputElement>, kind: "image" | "file") => {
    const list = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!list.length) return;
    setBusy(true); setMsg(`${kind === "image" ? "사진" : "파일"} ${list.length}개 올리는 중…`);
    try {
      for (const file of list) {
        if (kind === "image") {
          const s = await shrink(file);
          const url = await upload(s.blob, s.name);
          setF((x) => ({ ...x, images: [...x.images, url] }));
        } else {
          const url = await upload(file, file.name);
          setF((x) => ({ ...x, files: [...x.files, { name: file.name, url }] }));
        }
      }
      setMsg("");
    } catch { setMsg("올리다 멈췄습니다. 파일이 너무 크면 줄여서 다시 해 보세요."); }
    setBusy(false);
  };

  const save = async () => {
    if (!meta) return;
    if (!f.title.trim()) return setMsg("제목을 적어 주세요.");
    setBusy(true); setMsg("");
    const args = {
      p_pw: pw, p_board: meta.code, p_title: f.title.trim(), p_date: f.date, p_writer: f.writer.trim(),
      p_preacher: f.preacher.trim(), p_bible: f.bible.trim(),
      p_youtube: f.youtube.split(/[\s,]+/).map(ytId).filter(Boolean),
      p_body: f.body.trim() ? toHtml(f.body.trim()) : "", p_images: f.images, p_files: f.files,
    };
    try {
      localStorage.setItem("hs_writer", f.writer.trim());
      const id = f.id
        ? (await rpc<boolean>("hs_edit", { ...args, p_id: f.id }), f.id)
        : await rpc<number>("hs_add", args);
      setDoneId(id); setF(blank); setMeta(null); reload();
    } catch { setMsg("올리지 못했습니다. 잠시 뒤 다시 해 보세요."); }
    setBusy(false);
  };

  const edit = (p: LivePost) => {
    setMeta(BOARDS.find((b) => b.code === p.board) ?? null);
    setF({
      id: p.id, title: p.title, date: p.date, writer: p.writer, preacher: p.preacher, bible: p.bible,
      youtube: p.youtube.join(" "),
      body: p.body.replace(/<br \/>/g, "\n").replace(/<\/p>\s*<p>/g, "\n\n").replace(/<\/?p>/g, "")
        .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"),
      images: p.images, files: p.files,
    });
    setDoneId(0); setMsg("");
    scrollTo({ top: 0, behavior: "smooth" });
  };

  const del = async (p: LivePost) => {
    if (!confirm(`「${p.title}」 글을 지웁니다. 되돌릴 수 없습니다.`)) return;
    setBusy(true);
    try { await rpc<boolean>("hs_del", { p_pw: pw, p_id: p.id }); reload(); }
    catch { setMsg("지우지 못했습니다."); }
    setBusy(false);
  };

  // ── 1. 암호
  if (!pw) return (
    <div className="mx-auto max-w-md px-6 pb-32 pt-44">
      <p className="eyebrow mb-5">Staff</p>
      <h1 className="h-display text-[clamp(2rem,5vw,3rem)]">글 올리기</h1>
      <p className="mt-6 text-slate">교역자에게 알려 드린 암호를 한 번만 넣으시면, 이 기기에서는 다시 묻지 않습니다.</p>
      <form className="mt-8 space-y-3" onSubmit={(e) => { e.preventDefault(); login(); }}>
        <label className="block"><L>암호</L>
          <input type="password" value={tryPw} onChange={(e) => setTryPw(e.target.value)} className={box} autoFocus /></label>
        <button disabled={busy || !tryPw} className="pill pill-ink w-full justify-center disabled:opacity-40">들어가기</button>
      </form>
      {msg && <p className="mt-4 text-sm font-bold text-orange">{msg}</p>}
    </div>
  );

  // ── 2. 다 올린 뒤
  if (doneId) return (
    <div className="mx-auto max-w-md px-6 pb-32 pt-44 text-center">
      <h1 className="h-display text-[clamp(1.8rem,4.5vw,2.6rem)]">올라갔습니다.</h1>
      <p className="mt-5 text-slate">홈페이지 게시판에 바로 보입니다.</p>
      <div className="mt-8 flex flex-col gap-3">
        <a href={`${BASE}/view/?id=${doneId}`} className="pill pill-ink justify-center">올린 글 보기</a>
        <button onClick={() => setDoneId(0)} className="pill pill-line justify-center">글 더 올리기</button>
        <Link href="/" className="text-sm text-slate underline underline-offset-4">홈으로</Link>
      </div>
    </div>
  );

  // ── 3. 어디에 올릴까
  if (!meta) return (
    <div className="mx-auto max-w-3xl px-6 pb-32 pt-44">
      <p className="eyebrow mb-5">Staff</p>
      <h1 className="h-display text-[clamp(2rem,5vw,3rem)]">어디에 올리시겠어요?</h1>
      {(["tv", "life"] as const).map((s) => (
        <section key={s} className="mt-12">
          <h2 className="mb-4 text-sm font-bold text-slate">{s === "tv" ? "한성TV · 예배와 찬양" : "한성LIFE · 소식과 사진"}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {BOARDS.filter((b) => b.section === s).map((b) => (
              <button key={b.slug} onClick={() => { setF({ ...blank, writer: f.writer }); setMeta(b); }}
                className="border border-dust bg-white p-5 text-left hover:border-ink">
                <span className="block text-lg font-bold tracking-[-0.03em]">{b.name}</span>
                <span className="mt-1 block text-sm text-slate">{b.blurb}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
      <Posted mine={mine} onEdit={edit} onDel={del} busy={busy} />
    </div>
  );

  // ── 4. 칸 채우기
  const vid = meta.kind === "video";
  return (
    <div className="mx-auto max-w-2xl px-6 pb-32 pt-44">
      <button onClick={() => { setMeta(null); setF(blank); setMsg(""); }} className="mb-6 text-sm text-slate underline underline-offset-4">← 다른 게시판</button>
      <p className="eyebrow mb-5">{meta.name}</p>
      <h1 className="h-display text-[clamp(1.9rem,4.5vw,2.8rem)]">{f.id ? "글 고치기" : "글 올리기"}</h1>

      <div className="mt-10 space-y-6">
        <label className="block"><L>제목</L>
          <input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={box}
            placeholder={vid ? "말씀 제목" : "글 제목"} /></label>

        <div className="grid gap-6 sm:grid-cols-2">
          <label className="block"><L>날짜</L>
            <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={box} /></label>
          <label className="block"><L>올린 사람</L>
            <input value={f.writer} onChange={(e) => setF({ ...f, writer: e.target.value })} className={box} list="hs-names" placeholder="이름" /></label>
        </div>

        {vid && (
          <>
            <label className="block"><L>유튜브 주소</L>
              <input value={f.youtube} onChange={(e) => setF({ ...f, youtube: e.target.value })} className={box}
                placeholder="https://youtu.be/… (여러 개면 칸 띄우기)" />
              <span className="mt-2 block text-sm text-slate">주소를 그대로 붙여 넣으시면 됩니다.</span></label>
            <div className="grid gap-6 sm:grid-cols-2">
              <label className="block"><L>설교 · 인도</L>
                <input value={f.preacher} onChange={(e) => setF({ ...f, preacher: e.target.value })} className={box} list="hs-names" /></label>
              <label className="block"><L>본문 말씀</L>
                <input value={f.bible} onChange={(e) => setF({ ...f, bible: e.target.value })} className={box} placeholder="마가복음 13:33-37" /></label>
            </div>
          </>
        )}

        <label className="block"><L>사진 {meta.kind === "photo" && <span className="font-normal text-slate">· 여러 장 한 번에 고르실 수 있습니다</span>}</L>
          <input type="file" accept="image/*" multiple onChange={(e) => pick(e, "image")} className="block w-full text-sm" /></label>
        {f.images.length > 0 && (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {f.images.map((u) => (
              <li key={u} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt="" className="aspect-square w-full object-cover" />
                <button onClick={() => setF({ ...f, images: f.images.filter((x) => x !== u) })}
                  className="absolute right-1 top-1 bg-ink px-2 py-0.5 text-xs font-bold text-white">빼기</button>
              </li>
            ))}
          </ul>
        )}

        <label className="block"><L>내용</L>
          <textarea value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} rows={8}
            className="w-full border border-[var(--hairline-strong)] bg-white p-4 text-[15px] leading-relaxed outline-none focus:border-2 focus:border-orange"
            placeholder="없으면 비워 두셔도 됩니다." /></label>

        <label className="block"><L>첨부파일 <span className="font-normal text-slate">· 주보 PDF, 순서지 등</span></L>
          <input type="file" multiple onChange={(e) => pick(e, "file")} className="block w-full text-sm" /></label>
        {f.files.length > 0 && (
          <ul className="space-y-2">
            {f.files.map((x) => (
              <li key={x.url} className="flex items-center justify-between gap-3 border border-dust bg-white px-4 py-3 text-sm">
                <span className="truncate">{x.name}</span>
                <button onClick={() => setF({ ...f, files: f.files.filter((y) => y.url !== x.url) })} className="font-bold underline">빼기</button>
              </li>
            ))}
          </ul>
        )}

        {msg && <p className="text-sm font-bold text-orange">{msg}</p>}
        <button onClick={save} disabled={busy} className="pill pill-ink w-full justify-center disabled:opacity-40">
          {busy ? "올리는 중…" : f.id ? "고친 내용 올리기" : `${meta.name}에 올리기`}
        </button>
      </div>

      <datalist id="hs-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
      <Posted mine={mine} onEdit={edit} onDel={del} busy={busy} />
    </div>
  );
}

function Posted({ mine, onEdit, onDel, busy }:
  { mine: LivePost[]; onEdit: (p: LivePost) => void; onDel: (p: LivePost) => void; busy: boolean }) {
  if (!mine.length) return null;
  return (
    <section className="mt-20 border-t-2 border-ink pt-10">
      <h2 className="h-section text-2xl">여기서 올린 글 {mine.length}건</h2>
      <p className="mt-2 text-sm text-slate">공식 게시판에서 긁어 온 글은 여기 나오지 않습니다.</p>
      <ul className="mt-6 divide-y divide-dust border-y border-dust">
        {mine.slice(0, 50).map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <span className="min-w-0">
              <span className="block truncate font-bold">{p.title}</span>
              <span className="block text-sm text-slate">{BOARDS.find((b) => b.code === p.board)?.name} · {p.date.replace(/-/g, ".")}{p.writer && ` · ${p.writer}`}</span>
            </span>
            <span className="flex shrink-0 gap-2 text-sm font-bold">
              <a href={`${BASE}/view/?id=${p.id}`} className="border border-dust px-3 py-2 hover:border-ink">보기</a>
              <button disabled={busy} onClick={() => onEdit(p)} className="border border-dust px-3 py-2 hover:border-ink disabled:opacity-40">고치기</button>
              <button disabled={busy} onClick={() => onDel(p)} className="border border-dust px-3 py-2 hover:border-ink disabled:opacity-40">지우기</button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
