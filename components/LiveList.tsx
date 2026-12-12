"use client";
import { useEffect, useState } from "react";
import BoardList, { type Item } from "./BoardList";
import { bookOf } from "@/lib/bible";
import { livePosts, type LivePost } from "@/lib/live";
import { BASE } from "@/lib/boards";

export const liveItem = (p: LivePost, boardName: string): Item => ({
  seq: -p.id,
  title: p.title,
  who: p.preacher || p.writer,
  date: p.date.replace(/-/g, "."),
  bible: p.bible,
  cover: p.youtube[0] ? `https://i.ytimg.com/vi/${p.youtube[0]}/hqdefault.jpg` : (p.images[0] ?? null),
  href: `${BASE}/view/?id=${p.id}`,
  video: !!p.youtube[0],
  book: bookOf(p.bible, p.title),
  board: boardName,
  yt: p.youtube[0],
});

/** 긁어 온 글 목록 위에, 홈페이지에서 올린 글을 얹는다. */
export default function LiveList({ code, name, items, kind, filters = false }:
  { code: string; name: string; items: Item[]; kind: "video" | "photo" | "text"; filters?: boolean }) {
  const [live, setLive] = useState<Item[]>([]);
  useEffect(() => {
    livePosts(code).then((ps) => setLive(ps.map((p) => liveItem(p, name)))).catch(() => {});
  }, [code, name]);
  return <BoardList items={[...live, ...items]} kind={kind} filters={filters} />;
}
