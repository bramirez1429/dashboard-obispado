"use client";

import { PageHeading } from "@/components/panel/PageHeading";

import {
  Button,
  Card,
  Form,
  Input,
  Select,
  message,
} from "antd";
import { useState } from "react";

type CreateUserFormValues = {
  name: string;
  lastname?: string;
  callings?: string;
  username?: string;
  phone?: string;
  password: string;
  role: string;
};

type CreateUserResponse = {
  success: boolean;
  error?: string;
};

const AddUserPage = () => {
  const [form] = Form.useForm<CreateUserFormValues>();
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (values: CreateUserFormValues) => {
    setIsSaving(true);

    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...values, active: true }),
      });

      const result = (await response.json()) as CreateUserResponse;

      if (!response.ok || !result.success) {
        message.error(result.error || "No se pudo crear el usuario");
        return;
      }

      message.success("Usuario creado correctamente");
      form.resetFields();
    } catch {
      message.error("No se pudo crear el usuario");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="page-stack panel-form-page">
      <PageHeading title="Nuevo usuario" back="/dashboard/usuarios" />
      <Card className="form-card">
        <Form
          scrollToFirstError={{ focus: true }}
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            role: "Leader",
          }}
        >
          <section className="panel-form-section" aria-labelledby="datos">
            <h2 id="datos">Datos personales</h2>
            <Form.Item label="Nombre" name="name" rules={[{ required: true, message: "Ingresá el nombre" }]}>
              <Input placeholder="Nombre" autoComplete="off" />
            </Form.Item>
            <Form.Item label="Apellido" name="lastname">
              <Input placeholder="Apellido" autoComplete="off" />
            </Form.Item>
            <Form.Item label="Llamamiento" name="callings" className="panel-wide">
              <Input placeholder="Ej. Consejero o secretario" />
            </Form.Item>
          </section>
          <section className="panel-form-section" aria-labelledby="acceso">
            <h2 id="acceso">Acceso al panel</h2>
            <Form.Item label="Usuario" name="username">
              <Input placeholder="Ej. consejero1" autoCapitalize="none" autoComplete="off" />
            </Form.Item>
            <Form.Item label="Teléfono" name="phone">
              <Input type="tel" placeholder="Ej. 11 1234 5678" autoComplete="off" />
            </Form.Item>
            <Form.Item label="Contraseña" name="password" extra="Usá 6 caracteres o más."
              rules={[
                { required: true, message: "Ingresá una contraseña" },
                { min: 6, message: "La contraseña debe tener al menos 6 caracteres" },
              ]}>
              <Input.Password autoComplete="new-password" />
            </Form.Item>
            <Form.Item label="Rol" name="role" rules={[{ required: true, message: "Seleccioná un rol" }]}>
              <Select options={[
                { label: "Administrador", value: "Admin" },
                { label: "Gestión", value: "Bishopric" },
                { label: "Colaborador", value: "Leader" },
                { label: "Lectura", value: "Viewer" },
              ]} />
            </Form.Item>
          </section>
          <div className="panel-form-actions">
            <Button href="/dashboard/usuarios" disabled={isSaving}>Cancelar</Button>
            <Button type="primary" htmlType="submit" loading={isSaving}>Guardar usuario</Button>
          </div>
        </Form>
      </Card>
    </main>
  );
};

export default AddUserPage;
