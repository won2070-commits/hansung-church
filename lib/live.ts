// 교역자가 홈페이지에서 직접 올린 글.
// 공식 게시판(hansungchurch.com)을 긁어 온 글은 data/*.json 에, 여기서 올린 글은 Supabase 에 있다.
// 아래 두 값은 공개돼도 되는 값이다. 누가 무엇을 쓸 수 있는지는 Supabase 쪽 규칙(hs_ 함수)이 지킨다.
export const SB_URL = "https://clfqcuulrnmtywlrucdz.supabase.co";
export const SB_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNsZnFjdXVscm5tdHl3bHJ1Y2R6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2MjgxMTIsImV4cCI6MjExMTIwNDExMn0.OP17HCRGTIqtjiJNaBUqdbphSU_SmsTYK7tvQYefNgM";
export const SB_BUCKET = "hansung";

export type LivePost = {
  id: number; board: string; title: string; date: string; writer: string;
  preacher: string; bible: string; youtube: string[]; body: string;
  images: string[]; files: { name: string; url: string }[];
};

const head = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json" };

export async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: head, body: JSON.stringify(args) });
  if (!r.ok) throw new Error((await r.text()).slice(0, 200));
  return r.json() as Promise<T>;
}

/** 올린 글 읽기. board 를 주면 그 게시판만. */
export async function livePosts(board?: string): Promise<LivePost[]> {
  const q = new URLSearchParams({ select: "*", order: "date.desc,id.desc", limit: "300" });
  if (board) q.set("board", `eq.${board}`);
  const r = await fetch(`${SB_URL}/rest/v1/hs_post?${q}`, { headers: head, cache: "no-store" });
  if (!r.ok) return [];
  return (await r.json()) as LivePost[];
}

/** 사진·파일 올리기. 올라간 주소를 돌려준다. */
export async function upload(file: Blob, name: string): Promise<string> {
  const ext = (name.match(/\.[a-z0-9]+$/i)?.[0] ?? "").toLowerCase();
  const path = `up/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}${ext}`;
  const r = await fetch(`${SB_URL}/storage/v1/object/${SB_BUCKET}/${path}`, {
    method: "POST",
    headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "x-upsert": "true" },
    body: file,
  });
  if (!r.ok) throw new Error((await r.text()).slice(0, 200));
  return `${SB_URL}/storage/v1/object/public/${SB_BUCKET}/${path}`;
}

/** 사진은 올리기 전에 긴 변 1600px, webp 로 줄인다. */
export async function shrink(file: File, max = 1600): Promise<{ blob: Blob; name: string }> {
  if (!/^image\//.test(file.type) || /svg/.test(file.type)) return { blob: file, name: file.name };
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * s), h = Math.round(bmp.height * s);
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  cv.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const blob = await new Promise<Blob | null>((ok) => cv.toBlob(ok, "image/webp", 0.86));
  if (!blob || blob.size >= file.size) return { blob: file, name: file.name };
  return { blob, name: file.name.replace(/\.[^.]+$/, "") + ".webp" };
}

/** 유튜브 주소 아무 모양이나 → 영상 아이디 */
export function ytId(s: string): string {
  const m = s.trim().match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([\w-]{11})/) ?? s.trim().match(/^([\w-]{11})$/);
  return m ? m[1] : "";
}

/** 줄 바꿈만 살려서 안전한 본문으로 */
export function toHtml(text: string): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return text.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, "<br />")}</p>`).join("\n");
}
