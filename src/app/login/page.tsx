"use client";

import { Alert, Button, Form, Input, message } from "antd";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Brand, PanelUI } from "@/components/panel/PanelUI";
import { Icon } from "@/components/panel/Icon";
import styles from "./Login.module.css";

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
    <PanelUI>
      <main className={styles.login}>
        <div className={styles.scene} aria-hidden />
        <div className={styles.content}>
          <section className={styles.formBox} aria-labelledby="login-title">
            <Brand />
            <h1 id="login-title">Iniciar sesión</h1>
            <p>Ingresá con tu usuario o teléfono.</p>
            <Form<LoginValues> layout="vertical" onFinish={handleSubmit}
              requiredMark={false} scrollToFirstError={{ focus: true }}>
              <Form.Item label="Usuario o teléfono" name="identifier"
                rules={[{ required: true, whitespace: true, message: "Ingresá tu usuario o teléfono" }]}>
                <Input size="large" autoComplete="username" autoCapitalize="none" spellCheck={false}
                  placeholder="Tu usuario o teléfono" prefix={<Icon name="user" />} />
              </Form.Item>
              <Form.Item label="Contraseña" name="password"
                rules={[{ required: true, message: "Ingresá tu contraseña" }]}>
                <Input.Password size="large" autoComplete="current-password"
                  placeholder="Tu contraseña" prefix={<Icon name="lock" />} />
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
              <Button type="primary" htmlType="submit" size="large" block
                icon={<Icon name="arrow" />} iconPlacement="end" loading={isSubmitting}>
                Ingresar
              </Button>
            </Form>
          </section>
        </div>
      </main>
    </PanelUI>
  );
}
