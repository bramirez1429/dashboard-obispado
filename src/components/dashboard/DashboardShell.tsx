"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Drawer } from "antd";
import LogoutButton from "@/components/auth/LogoutButton";
import { Icon, type IconName } from "@/components/panel/Icon";
import { Brand, initials, PanelUI } from "@/components/panel/PanelUI";
import styles from "./DashboardShell.module.css";

type Destination = { href: string; label: string; icon: IconName };

const home: Destination = { href: "/dashboard", label: "Inicio", icon: "home" };
const calendar: Destination = { href: "/dashboard/calendario", label: "Calendario", icon: "calendar" };
const meetings: Destination[] = [
  home,
  { href: "/dashboard/minuta", label: "Minutas", icon: "document" },
  { href: "/dashboard/discursos", label: "Discursos", icon: "book" },
];
const users: Destination = { href: "/dashboard/usuarios", label: "Usuarios", icon: "people" };
const tasks: Destination = { href: "/dashboard/tareas", label: "Tareas", icon: "task" };
const interviews: Destination = { href: "/dashboard/admin/entrevistas", label: "Entrevistas", icon: "chat" };

function sectionFor(path: string) {
  if (path.endsWith("/nueva")) return "Nueva minuta";
  if (path.endsWith("/nuevo")) return path.includes("/usuarios/") ? "Nuevo usuario" : "Nuevo discurso";
  if (path.endsWith("/posibles-discursantes")) return "Posibles discursantes";
  if (path.includes("/editar/")) return "Editar";
  if (path.includes("/pdf/")) return "PDF";
  if (path.endsWith("/antigua")) return "Minuta anterior";
}

type ShellProps = {
  children: ReactNode;
  userFullName: string;
  userCalling: string;
  isAdmin: boolean;
  isCollaborator: boolean;
  canAccessCalendar: boolean;
};

export function DashboardShell({
  children, userFullName, userCalling, isAdmin, isCollaborator, canAccessCalendar,
}: ShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [compact, setCompact] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const redirectToCalendar = isCollaborator && !pathname.startsWith(calendar.href);
  const primary = isCollaborator
    ? [calendar]
    : [...meetings, ...(canAccessCalendar ? [calendar] : []), tasks];
  const management = isCollaborator ? [] : isAdmin ? [users, interviews] : [users];
  const current = [...primary, ...management].find(
    (entry) => entry.href === pathname || (entry !== home && pathname.startsWith(entry.href + "/"))
  ) ?? primary[0];
  const section = sectionFor(pathname);

  useEffect(() => {
    if (redirectToCalendar) router.replace(calendar.href);
  }, [router, redirectToCalendar]);

  useEffect(() => {
    if (!menuOpen) return;
    const wide = window.matchMedia("(min-width: 961px)");
    const dismiss = () => { if (wide.matches) setMenuOpen(false); };
    wide.addEventListener("change", dismiss);
    return () => wide.removeEventListener("change", dismiss);
  }, [menuOpen]);

  function navigation(mobile = false) {
    const iconOnly = compact && !mobile;
    const renderLink = ({ href, icon, label }: Destination) => (
      <Link key={href} href={href} prefetch={false} title={iconOnly ? label : undefined}
        aria-label={label} aria-current={current.href === href ? "page" : undefined}
        className={styles.navItem} onClick={() => setMenuOpen(false)}>
        <Icon name={icon} size={21} />
        {!iconOnly && label}
      </Link>
    );
    return (
      <div className={`${styles.navigation} ${iconOnly ? styles.rail : ""}`}>
        <div className={styles.brandRow}>
          <Link href={primary[0].href} aria-label="Obispado" prefetch={false} onClick={() => setMenuOpen(false)}>
            <Brand compact={iconOnly} />
          </Link>
          {mobile && (
            <button className={styles.menuButton} aria-label="Cerrar menú" type="button" onClick={() => setMenuOpen(false)}>
              <Icon name="close" />
            </button>
          )}
        </div>
        <nav aria-label="Menú principal" className={styles.links}>
          {primary.map(renderLink)}
          {management.length > 0 && (
            <>
              <div className={styles.group}>{iconOnly ? null : "Administración"}</div>
              {management.map(renderLink)}
            </>
          )}
        </nav>
        <div className={styles.signOut}>
          <LogoutButton compact={iconOnly} className={styles.navItem} />
        </div>
      </div>
    );
  }

  return (
    <PanelUI>
      <div className={`${styles.shell} ${compact ? styles.compact : ""}`}>
        <aside className={`${styles.sidebar} no-print`}>{navigation()}</aside>
        <Drawer placement="left" open={menuOpen} onClose={() => setMenuOpen(false)}
          size="min(304px, 90vw)" closable={false} destroyOnHidden
          aria-label="Navegación" styles={{ body: { padding: 0 } }}>
          {navigation(true)}
        </Drawer>
        <header className={`${styles.topbar} no-print`}>
          <div className={styles.trail}>
            <button type="button" aria-label={compact ? "Expandir menú" : "Contraer menú"}
              aria-expanded={!compact} onClick={() => setCompact(!compact)}
              className={`${styles.menuButton} ${styles.desktop}`}>
              <Icon name="folded" size={21} />
            </button>
            <button type="button" aria-label="Abrir menú" aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)} className={`${styles.menuButton} ${styles.mobile}`}>
              <Icon name="menu" size={22} />
            </button>
            {section ? (
              <>
                <Link href={current.href} prefetch={false}>{current.label}</Link>
                <Icon name="next" size={14}/><strong>{section}</strong>
              </>
            ) : <strong>{current.label}</strong>}
          </div>
          <div className={styles.person} title={userFullName + " · " + userCalling}>
            <span className={styles.avatar} aria-hidden>{initials(userFullName)}</span>
            <div className={styles.identity}>
              <strong>{userFullName}</strong>
              <span>{userCalling}</span>
            </div>
          </div>
        </header>
        <div className={styles.content} id="contenido">
          {redirectToCalendar ? null : children}
        </div>
      </div>
    </PanelUI>
  );
}
