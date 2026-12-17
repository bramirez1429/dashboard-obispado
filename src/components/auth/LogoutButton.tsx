"use client";

import { signOut } from "next-auth/react";
import { Icon } from "@/components/panel/Icon";

export default function LogoutButton({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <button type="button" className={className} aria-label="Cerrar sesión"
      title={compact ? "Cerrar sesión" : undefined}
      onClick={() => void signOut({ callbackUrl: "/login" })}>
      <Icon name="exit" />
      {!compact && "Cerrar sesión"}
    </button>
  );
}
