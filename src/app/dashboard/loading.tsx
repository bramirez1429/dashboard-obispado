"use client";

import { Card, Skeleton } from "antd";

export default function DashboardLoading() {
  return (
    <div className="page-stack" role="status" aria-label="Cargando contenido">
      <Skeleton.Input active size="large" style={{ width: 190, maxWidth: "100%" }} />
      <Card>
        <Skeleton active title={{ width: "44%" }} paragraph={{ rows: 3, width: ["75%", "52%", "30%"] }} />
      </Card>
      <Card>
        <Skeleton active avatar paragraph={{ rows: 2 }} />
      </Card>
    </div>
  );
}
