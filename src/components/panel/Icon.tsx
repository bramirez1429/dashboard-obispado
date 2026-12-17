const paths = {
  home: "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z",
  document: "M6 2.5h8l5 5V20a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 20V4A1.5 1.5 0 0 1 6 2.5Zm7 0V8h5.5M8.5 12h6.9m-6.9 4h5",
  book: "M12 6C9 4 6 4 2.5 4.5v14c3.2-.6 6.5-.3 9.5 1.5 3-1.8 6.3-2.1 9.5-1.5v-14C18 4 15 4 12 6Zm0 0v14",
  calendar: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2-2v4m10-4v4M3 10h18m-13 4h.1m3.9 0h.1m3.9 0h.1M8 17.5h.1m3.9 0h.1",
  task: "M21 12v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h10M8 11l4 4L21 5",
  people: "M3 20v-1a5 5 0 0 1 5-5h3a5 5 0 0 1 5 5v1M9.5 3a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2ZM16 3.5a3.5 3.5 0 0 1 0 6.5m1 4a5 5 0 0 1 4 5v1",
  chat: "M20.5 11.5a8.7 8.7 0 0 1-12.6 7.8L3 21l1.4-5A8.8 8.8 0 1 1 20.5 11.5ZM8 10h8m-8 4h5",
  folded: "M5 3.5h14A2 2 0 0 1 21 5.5v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2Zm4 0v17",
  menu: "M3 6h18M3 12h18M3 18h18",
  close: "m6 6 12 12M6 18 18 6",
  exit: "M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5m-1-9h12m-5-5 5 5-5 5",
  next: "m9 6 6 6-6 6",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  external: "M7 17 18 6M7 6h11v11",
  add: "M5 12h14M12 5v14",
  time: "M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0ZM12 7v5l3 2",
  done: "M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0Zm-14 0 3 3 6-6",
  user: "M4 21a8 7 0 0 1 16 0M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
  lock: "M7 10V7a5 5 0 0 1 10 0v3m-10 0h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm5 4v3",
  qr: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h2.5v3H14v4m7-7v2m-3 5h3v-2M6.5 6.5h.01m11 0h.01m-11 11h.01",
};

export type IconName = keyof typeof paths;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg aria-hidden focusable="false" width={size} height={size} viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
}
