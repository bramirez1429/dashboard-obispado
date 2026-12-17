import Link from "next/link";
import type { ReactNode } from "react";
import type { TableColumnsType } from "antd";
import { Icon } from "./Icon";
import styles from "./PanelUI.module.css";

export function PageHeading({
  title, hint, back, children,
}: {
  title: string;
  hint?: string;
  back?: string;
  children?: ReactNode;
}) {
  return (
    <div className={styles.heading}>
      <div className={styles.headingText}>
        {back && (
          <Link aria-label="Volver" href={back} prefetch={false}>
            <Icon name="arrow" />
          </Link>
        )}
        <div>
          <h1>{title}</h1>
          {hint && <p>{hint}</p>}
        </div>
      </div>
      {children && <div className={styles.actions}>{children}</div>}
    </div>
  );
}

// Las mismas celdas conservan sus controles y llevan su rótulo al pasar a vista móvil.
export function labelCells<T extends object>(columns: TableColumnsType<T>, heading: string): TableColumnsType<T> {
  return columns.map((column) => ({
    ...column,
    onCell: (record, index) => ({
      ...column.onCell?.(record, index),
      className: column.key === heading ? "panel-row-heading" : "panel-row-field",
      "data-caption": typeof column.title === "string" ? column.title : "",
    }),
  }));
}
