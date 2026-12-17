"use client";

import { Alert, Button, Card, Form, Input, Typography, message } from "antd";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type LoginValues = {
  identifier: string;
  password: string;
};

export default function LoginPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serviceUnavailable, setServiceUnavailable] = useState(false);

  const handleSubmit = async (values: LoginValues) => {
    setIsSubmitting(true);
    setServiceUnavailable(false);

    try {
      const result = await signIn("credentials", {
        identifier: values.identifier,
        password: values.password,
        redirect: false,
        redirectTo: "/dashboard",
      });

      if (result?.error === "CredentialsSignin" && result.code === "credentials") {
        message.error("Usuario o contraseña incorrectos");
        return;
      }

      if (!result?.ok || result.error || !result.url) {
        setServiceUnavailable(true);
        return;
      }

      router.push("/dashboard");
    } catch {
      setServiceUnavailable(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <Card className="login-card">
        <section className="login-form-panel" aria-label="Formulario de inicio de sesion">
          <div className="login-form-box">
        <Typography.Title className="login-title" level={2} style={{ marginTop: 0 }}>
          Iniciar sesión
        </Typography.Title>

        <Typography.Paragraph className="login-subtitle" type="secondary">
          Ingrese con el usuario asignado
        </Typography.Paragraph>

        <Form<LoginValues> layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            label="Usuario o teléfono"
            name="identifier"
            rules={[{ required: true, message: "Ingrese el usuario o teléfono" }]}
          >
            <Input
              autoComplete="username"
              className="login-input"
              placeholder="Ej: consejero1 o 1161941121"
            />
          </Form.Item>

          <Form.Item
            label="Contraseña"
            name="password"
            rules={[{ required: true, message: "Ingrese la contraseña" }]}
          >
            <Input.Password
              autoComplete="current-password"
              className="login-input login-password-input"
              placeholder="Ingrese su contraseña"
            />
          </Form.Item>

          {serviceUnavailable && (
            <Alert
              type="warning"
              showIcon
              title="En este momento no podemos conectarnos al sistema."
              description="Volvé a intentarlo en 15 minutos."
              style={{ marginBottom: 16 }}
            />
          )}

          <Button
            className="login-submit-button"
            type="primary"
            htmlType="submit"
            loading={isSubmitting}
            block
          >
            Ingresar
          </Button>
        </Form>
          </div>
        </section>

        <section className="login-image-panel" aria-label="Capitan Moroni" />
      </Card>
    </main>
  );
}
