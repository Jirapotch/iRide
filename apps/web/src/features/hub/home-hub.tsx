"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Segmented } from "antd";
import { ArrowUpRight, Cube, GameController } from "@phosphor-icons/react";
import {
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_COOKIE_NAME,
  type Locale,
} from "@/lib/locale";
import type { Station } from "./scene";
import styles from "./hub.module.css";

export function HomeHub({ locale }: { locale: Locale }) {
  const host = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [active, setActive] = useState<Station | null>(null);
  const [sceneUnavailable, setSceneUnavailable] = useState(false);

  useEffect(() => {
    const sceneHost = host.current;
    if (!sceneHost) return;

    let dispose: (() => void) | undefined;
    let cancelled = false;
    import("./scene")
      .then(({ mountHub }) => {
        if (cancelled) return;
        dispose = mountHub(
          sceneHost,
          (section) => router.push("/" + section),
          setActive,
        );
      })
      .catch(() => {
        if (cancelled) return;
        sceneHost.replaceChildren();
        setSceneUnavailable(true);
      });

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [router]);

  const th = locale === "th";
  const stations = [
    {
      id: "knowledge",
      title: "Knowledge",
      body: th
        ? "เปิดเครื่อง แล้วเรียนรู้ข้างใน"
        : "Get under the hood. Explore the engine.",
      icon: <Cube size={24} />,
    },
    {
      id: "games",
      title: "Games",
      body: th
        ? "พักสักนิด แล้วออกไปขับ"
        : "Take a break. Hit the endless road.",
      icon: <GameController size={24} />,
    },
  ] as const;

  return (
    <main className={sceneUnavailable ? styles.hubFallback : styles.hub}>
      <header className={styles.header}>
        <h1 className={styles.title}>
          <Link href="/" className="brand">
            <span className="brand-dot" />i<span>RIDE</span>
          </Link>
        </h1>
        <Segmented
          aria-label={th ? "ภาษา" : "Language"}
          size="small"
          value={locale}
          options={["th", "en"]}
          onChange={(value) => {
            document.cookie =
              LOCALE_COOKIE_NAME +
              "=" +
              value +
              "; Path=/; Max-Age=" +
              LOCALE_COOKIE_MAX_AGE +
              "; SameSite=Lax";
            router.refresh();
          }}
        />
      </header>
      <div
        ref={host}
        className={styles.scene}
        aria-hidden="true"
        hidden={sceneUnavailable}
      />
      <nav
        className={styles.stations}
        aria-label={th ? "เลือกหมวด" : "Choose a section"}
      >
        {stations.map(({ id, title, body, icon }) => (
          <Link
            href={"/" + id}
            key={id}
            className={styles.station}
            data-active={active === id}
            onMouseEnter={() => setActive(id)}
            onMouseLeave={() => setActive(null)}
          >
            <div className={styles.stationTop} aria-hidden="true">
              {icon}
              <ArrowUpRight size={19} />
            </div>
            <h2>{title}</h2>
            <p>{body}</p>
            <span className={styles.stationLine} />
          </Link>
        ))}
      </nav>
      <footer className={styles.footer}>BUILT FOR THE LOVE OF RIDING</footer>
    </main>
  );
}
