"use client";

import { useState } from "react";
import { Modal } from "antd";
import Image from "next/image";
import Link from "next/link";
import { Icon, type IconName } from "@/components/panel/Icon";
import { initials } from "@/components/panel/PanelUI";
import { getDashboardSpeechSummary } from "@/lib/dashboard-summary";
import { normalizeSpeechStatus } from "@/lib/speeches";
import styles from "./DashboardHome.module.css";

type DashboardHomeSummary = {
  minute?: {
    status: string;
    sunday: string;
  };
  speeches?: {
    sunday: string;
    items: Array<{
      id: string;
      name: string;
      speech: string;
      time?: number | null;
      status?: "pending" | "shared";
    }>;
  };
};

const defaultDashboardSummary: Required<DashboardHomeSummary> = {
  minute: {
    status: "Minuta en preparación",
    sunday: "Sin fecha",
  },
  speeches: {
    sunday: "Sin fecha",
    items: [],
  },
};

const shortcuts: { title: string; href: string; icon: IconName }[] = [
  { title: "Nuevo discurso", href: "/dashboard/discursos/nuevo", icon: "add" },
  { title: "Ver tareas", href: "/dashboard/tareas", icon: "task" },
  { title: "Reunión pública", href: "/reunion-sacramental", icon: "external" },
];

function sundayLabel(input: string) {
  const [day, month, year] = input.split("/").map(Number);
  if (!day || !month || !year) return input;
  const date = new Date(Date.UTC(year, month - 1, day));
  const formatted = date.toLocaleDateString("es-AR", {
    weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1).replace(",", "");
}

export function DashboardHome({
  fullName,
  today,
  summary,
}: {
  fullName: string;
  today: string;
  summary?: DashboardHomeSummary;
}) {
  const [showCode, setShowCode] = useState(false);
  const minute = summary?.minute ?? defaultDashboardSummary.minute;
  const speeches = summary?.speeches ?? defaultDashboardSummary.speeches;
  const { shared, pending, total } = getDashboardSpeechSummary(speeches.items);
  const ready = minute.status === "Minuta completa";
  const name = fullName.trim().split(/\s+/)[0];

  return (
    <main className={styles.home}>
      <div className={styles.greeting}>
        <h1>{name && name !== "Usuario" ? `Hola, ${name}` : "Bienvenido"}</h1>
        <span><Icon name="calendar" size={18} />{today}</span>
      </div>

      <section className={styles.meeting} aria-labelledby="reunion">
        <div className={styles.landscape} aria-hidden />
        <div className={styles.copy}>
          <p className={styles.eyebrow}>Reunión sacramental</p>
          <h2 id="reunion">{sundayLabel(minute.sunday)}</h2>
          <p className={ready ? styles.ready : styles.pending}>
            <Icon name={ready ? "done" : "time"} size={18} />{minute.status}
          </p>
          <div className={styles.actions}>
            <Link href="/dashboard/minuta" className={styles.primary} prefetch={false}>
              <Icon name="document" size={18} />
              {ready ? "Ver minuta" : "Completar minuta"}
            </Link>
            <button type="button" aria-haspopup="dialog" onClick={() => setShowCode(true)}>
              <Icon name="qr" size={18} />Ver QR
            </button>
          </div>
        </div>
      </section>

      <div className={styles.columns}>
        <section className={styles.card} aria-labelledby="discursos">
          <div className={styles.heading}>
            <h2 id="discursos">Discursos</h2>
            <Link href="/dashboard/discursos" prefetch={false}>Ver todos <Icon name="arrow" size={17} /></Link>
          </div>
          <p className={styles.sunday}>{sundayLabel(speeches.sunday)}</p>
          {total > 0 ? (
            <>
              <div className={styles.summary}>
                <strong>{total} en total</strong>
                <span>{shared} {shared === 1 ? "compartido" : "compartidos"}</span>
                <span>{pending} {pending === 1 ? "pendiente" : "pendientes"}</span>
              </div>
              <ul className={styles.speakers}>
                {speeches.items.slice(0, 3).map((item) => {
                  const isShared = normalizeSpeechStatus(item.status) === "shared";
                  return (
                    <li key={item.id}>
                      <span className={styles.monogram} aria-hidden>{initials(item.name)}</span>
                      <div>
                        <strong>{item.name}</strong>
                        <p>{item.speech}{item.time ? ` · ${item.time} min` : ""}</p>
                      </div>
                      <span className={isShared ? styles.shared : styles.waiting}>
                        {isShared ? "Compartido" : "Pendiente"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <div className={styles.empty}>
              <Icon name="book" size={32}/>
              <p>Todavía no hay discursos asignados para este domingo.</p>
            </div>
          )}
        </section>
        <section className={styles.card} aria-labelledby="accesos">
          <h2 id="accesos">Accesos rápidos</h2>
          <div className={styles.shortcuts}>
            {shortcuts.map(({ title, href, icon }) => (
              <Link href={href} key={href} prefetch={false}>
                <span><Icon name={icon} size={20} /></span>
                {title}
                <Icon name="next" size={16} />
              </Link>
            ))}
          </div>
        </section>
      </div>
      <Modal title="Reunión sacramental" open={showCode} footer={null} centered
        onCancel={() => setShowCode(false)} width={390} destroyOnHidden>
        <div className={styles.code}>
          <Image src="/images/qr-sacramental.jpeg" alt="QR de la reunión sacramental"
            width={244} height={244} style={{ maxWidth: "100%", height: "auto" }}/>
          <p>Escaneá el código con la cámara del celular para abrir la reunión.</p>
          <Link href="/reunion-sacramental" prefetch={false}>Abrir reunión <Icon name="external" size={17}/></Link>
        </div>
      </Modal>
    </main>
  );
}
