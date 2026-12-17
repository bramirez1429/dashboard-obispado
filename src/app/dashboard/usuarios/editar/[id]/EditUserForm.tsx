"use client";

import { PageHeading } from "@/components/panel/PageHeading";

import { Button, Card, Form, Input, Select, message } from "antd";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type EditUserFormValues = {
  name: string;
  username: string;
  role: string;
};

type UserResponse = {
  success: boolean;
  data?: EditUserFormValues;
  error?: string;
};

const roleOptions = [
  { label: "Administrador", value: "Admin" },
  { label: "Gestión", value: "Bishopric" },
  { label: "Colaborador", value: "Leader" },
  { label: "Lectura", value: "Viewer" },
];

export default function EditUserForm() {
  const [form] = Form.useForm<EditUserFormValues>();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const response = await fetch(`/api/users/${params.id}`, {
          cache: "no-store",
        });
        const result = (await response.json()) as UserResponse;

        if (!response.ok || !result.success || !result.data) {
          message.error(result.error || "No se pudo cargar el usuario");
          return;
        }

        form.setFieldsValue({
          name: result.data.name || "",
          username: result.data.username || "",
          role: result.data.role || "Leader",
        });
      } catch {
        message.error("No se pudo cargar el usuario");
      }
    };

    void loadUser();
  }, [form, params.id]);

  const handleSubmit = async (values: EditUserFormValues) => {
    setIsSaving(true);

    try {
      const response = await fetch(`/api/users/${params.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(values),
      });
      const result = (await response.json()) as UserResponse;

      if (!response.ok || !result.success) {
        message.error(result.error || "No se pudo guardar el usuario");
        return;
      }

      message.success("Usuario guardado correctamente");
      router.push("/dashboard/usuarios");
    } catch {
      message.error("No se pudo guardar el usuario");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="page-stack panel-form-page">
      <PageHeading title="Editar usuario" back="/dashboard/usuarios" />
      <Card className="form-card">
        <Form form={form} layout="vertical" onFinish={handleSubmit} scrollToFirstError={{ focus: true }}>
          <div className="panel-form-section">
            <Form.Item label="Nombre" name="name" rules={[{ required: true, message: "Ingresá el nombre" }]}>
              <Input />
            </Form.Item>
            <Form.Item label="Usuario" name="username" rules={[{ required: true, message: "Ingresá el usuario" }]}>
              <Input autoCapitalize="none" />
            </Form.Item>
            <Form.Item className="panel-wide" label="Rol" name="role" rules={[{ required: true, message: "Seleccioná un rol" }]}>
              <Select options={roleOptions} />
            </Form.Item>
          </div>
          <div className="panel-form-actions">
            <Button href="/dashboard/usuarios" disabled={isSaving}>Cancelar</Button>
            <Button type="primary" htmlType="submit" loading={isSaving}>Guardar cambios</Button>
          </div>
        </Form>
      </Card>
    </main>
  );
}
