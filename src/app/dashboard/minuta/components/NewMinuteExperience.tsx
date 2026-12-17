"use client";

import { Button } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import type { ReactNode } from "react";
import { PageHeading } from "@/components/panel/PageHeading";
import styles from "./NewMinuteExperience.module.css";

export default function NewMinuteExperience({ children }: { children: ReactNode }) {
  return (
    <section className={styles.section}>
      <PageHeading title="Minutas" hint="Prepará el próximo domingo o consultá una reunión anterior.">
        <Button size="large" href="/reunion-sacramental">Ver reunión pública</Button>
        <Button size="large" type="primary" href="/dashboard/minuta/nueva" icon={<PlusOutlined />}>
          Crear minuta
        </Button>
      </PageHeading>
      {children}
    </section>
  );
}
