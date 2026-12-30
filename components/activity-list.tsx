"use client";

import Link from "next/link";
import { useState } from "react";
import type { Activity } from "@/lib/activity";
import { useApi } from "@/lib/api";
import { shortDate } from "@/lib/format";
import type { Page } from "@/lib/types";
import { Pager, Wait } from "./ui";

export function ActivityList({ items }: { items: Activity[] }) {
  return (
    <ul className="-my-1 divide-y divide-line">
      {items.map((a) => (
        <li key={a.id}>
          <Link href={a.href} className="grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-2.5 hover:text-accent sm:grid-cols-[4.5rem_minmax(0,1fr)_auto]">
            <span className="text-sm text-muted max-sm:order-last max-sm:col-span-2">{shortDate(a.at)}</span>
            <span className="truncate">{a.title}</span>
            <span className="text-sm font-medium tabular-nums">{a.result}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Список с сервера по 20 записей. */
export function History<T>({ path, row, empty }: { path: string; row: (item: T) => Activity; empty: string }) {
  const [page, setPage] = useState(1);
  const list = useApi<Page<T>>(`${path}?page=${page}`);
  if (!list.data) return <Wait of={list} />;
  if (list.data.total === 0) return <p className="text-muted">{empty}</p>;
  return (
    <>
      <ActivityList items={list.data.items.map(row)} />
      <Pager page={page - 1} total={list.data.total} onPage={(p) => setPage(p + 1)} />
    </>
  );
}
