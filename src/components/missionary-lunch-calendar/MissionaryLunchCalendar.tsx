"use client";

import { supabase } from "@/lib/supabase/client";
import { FilePdfOutlined, ShareAltOutlined, TeamOutlined } from "@ant-design/icons";
import {
  Button,
  Card,
  FloatButton,
  Form,
  Input,
  Modal,
  Select,
  Spin,
  Typography,
  message,
  notification,
} from "antd";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type CalendarMode = "public" | "admin";
type LunchStatus = "available" | "occupied";
type Companionship = "chacabuco_1" | "chacabuco_2" | "both";

export type MissionaryLunch = {
  id: string | number;
  lunch_date: string;
  status: LunchStatus;
  person_name: string | null;
  lunch_time: string | null;
  companionship: Companionship | null;
  chacabuco_1_elders?: string | null;
  chacabuco_2_elders?: string | null;
  created_at: string | null;
};

type LunchFormValues = {
  person_name: string;
  lunch_time: string;
  companionship: Companionship;
};

const weekdayLabels = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

type MissionariesFormValues = {
  companionship_count: 1 | 2;
  companionship_1_name: string;
  companionship_2_name: string;
  chacabuco_1_elders: string;
  chacabuco_2_elders: string;
};

const MONTHS_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const DEFAULT_SETTINGS: MissionariesFormValues = {
  companionship_count: 2,
  companionship_1_name: "Chacabuco 1",
  companionship_2_name: "Chacabuco 2",
  chacabuco_1_elders: "Élder Romero y Élder Vaklerio",
  chacabuco_2_elders: "Élder Castro y Élder Vance",
};

function groupLabel(name: string, elders?: string | null) {
  return elders ? `${name} - ${elders}` : name;
}

const lunchTimeOptions = [
  { label: "12:00", value: "12:00" },
  { label: "12:30", value: "12:30" },
  { label: "13:00", value: "13:00" },
  { label: "13:30", value: "13:30" },
  { label: "14:00", value: "14:00" },
];

function toDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMonthRange(date: Date, monthsToInclude = 1) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + monthsToInclude, 0);
  return { start: toDateKey(start), end: toDateKey(end) };
}

function getCalendarDays(date: Date) {
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const mondayBasedStart = (firstDay.getDay() + 6) % 7;
  const days: Array<Date | null> = Array.from({ length: mondayBasedStart }, () => null);

  for (let day = 1; day <= lastDay.getDate(); day += 1) {
    days.push(new Date(date.getFullYear(), date.getMonth(), day));
  }

  while (days.length % 7 !== 0) {
    days.push(null);
  }

  return days;
}

function formatSelectedDate(date: Date) {
  return new Intl.DateTimeFormat("es-AR", {
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

function formatDateKey(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return formatSelectedDate(new Date(year, month - 1, day));
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isMobileView() {
  return window.innerWidth <= 768;
}

type MissionaryLunchCalendarProps = {
  mode: CalendarMode;
  initialLunches?: MissionaryLunch[];
  initialYear?: number;
  initialMonth?: number;
  canViewNextMonth?: boolean;
  nextMonthLabel?: string;
};

export default function MissionaryLunchCalendar({
  mode,
  initialLunches,
  initialYear,
  initialMonth,
  canViewNextMonth = false,
  nextMonthLabel = "Mes siguiente",
}: MissionaryLunchCalendarProps) {
  const isAdminMode = mode === "admin";
  const publicBaseYear = initialYear ?? new Date().getFullYear();
  const publicBaseMonth = initialMonth ?? new Date().getMonth();
  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(publicBaseYear, publicBaseMonth, 1),
  );
  const [isViewingNextPublicMonth, setIsViewingNextPublicMonth] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [occupiedLunch, setOccupiedLunch] = useState<MissionaryLunch | null>(null);
  const [lunches, setLunches] = useState<MissionaryLunch[]>(() => initialLunches ?? []);
  const [mounted, setMounted] = useState(false);
  const [isLoading, setIsLoading] = useState(() => !(mode === "public" && initialLunches !== undefined));
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMissionariesModalOpen, setIsMissionariesModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingMissionaries, setIsSavingMissionaries] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [settings, setSettings] = useState<MissionariesFormValues>(DEFAULT_SETTINGS);
  const [settingsReady, setSettingsReady] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [form] = Form.useForm<LunchFormValues>();
  const [missionariesForm] = Form.useForm<MissionariesFormValues>();
  const configuredCount = Form.useWatch("companionship_count", missionariesForm) ?? settings.companionship_count;
  const selectedLunchDetailRef = useRef<HTMLDivElement | null>(null);

  const calendarDays = useMemo(() => getCalendarDays(currentMonth), [currentMonth]);
  const calendarTitle = `${MONTHS_ES[currentMonth.getMonth()]} ${currentMonth.getFullYear()}`;
  const lunchesByDate = useMemo(() => {
    return new Map(lunches.map((lunch) => [lunch.lunch_date, lunch]));
  }, [lunches]);
  const companionshipOptions = useMemo(() => {
    const options = [
      { value: "chacabuco_1", label: groupLabel(settings.companionship_1_name, settings.chacabuco_1_elders) },
    ];
    if (settings.companionship_count === 2) {
      options.push(
        { value: "chacabuco_2", label: groupLabel(settings.companionship_2_name, settings.chacabuco_2_elders) },
        { value: "both", label: "Ambos compañerismos" },
      );
    } else if (isAdminMode && occupiedLunch?.companionship && occupiedLunch.companionship !== "chacabuco_1") {
      options.push({
        value: occupiedLunch.companionship,
        label: occupiedLunch.companionship === "both"
          ? "Ambos compañerismos (reserva existente)"
          : `${settings.companionship_2_name} (reserva existente)`,
      });
    }
    return options;
  }, [settings, occupiedLunch, isAdminMode]);

  const getCompanionshipShortLabel = (companionship?: Companionship | null) => {
    if (companionship === "chacabuco_1") return settings.companionship_1_name;
    if (companionship === "chacabuco_2") return settings.companionship_2_name;
    if (companionship === "both") return "Ambos compañerismos";
    return "";
  };

  const getCalendarCompanionshipLabel = (lunch: MissionaryLunch) => {
    const first = groupLabel(settings.companionship_1_name, lunch.chacabuco_1_elders);
    const second = groupLabel(settings.companionship_2_name, lunch.chacabuco_2_elders);
    if (lunch.companionship === "both") return `${first} / ${second}`;
    if (lunch.companionship === "chacabuco_1") return first;
    if (lunch.companionship === "chacabuco_2") return second;
    return "";
  };

  const loadSettings = useCallback(async () => {
    setSettingsLoading(true);
    try {
      const response = await fetch("/api/missionary-lunches", { cache: "no-store" });
      const result = (await response.json()) as { settings?: MissionariesFormValues };
      if (!response.ok || !result.settings) throw new Error("Configuración no disponible");
      setSettings(result.settings);
      setSettingsReady(true);
      return result.settings;
    } catch {
      setSettingsReady(false);
      message.error("No se pudieron cargar los compañerismos. Intentá nuevamente.");
      return null;
    } finally {
      setSettingsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const loadLunchesByMonth = async (targetMonth: Date) => {
    const startDate = new Date(targetMonth.getFullYear(), targetMonth.getMonth(), 1)
      .toISOString()
      .slice(0, 10);
    const endDate = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0)
      .toISOString()
      .slice(0, 10);

    setIsLoading(true);

    const { data, error } = await supabase
      .from("Missionary_lunches")
      .select(
        "id,lunch_date,status,person_name,lunch_time,companionship,chacabuco_1_elders,chacabuco_2_elders,created_at",
      )
      .gte("lunch_date", startDate)
      .lte("lunch_date", endDate)
      .order("lunch_date", { ascending: true });

    if (error) {
      console.log("Error cargando mes:", error);
      setIsLoading(false);
      return [];
    }

    const loadedLunches = (data ?? []) as MissionaryLunch[];
    setLunches(loadedLunches);
    setIsLoading(false);
    return loadedLunches;
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setMounted(true);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  const loadLunches = useCallback(async () => {
    setIsLoading(true);
    const range = getMonthRange(currentMonth);
    const { data, error } = await supabase
      .from("Missionary_lunches")
      .select("id,lunch_date,status,person_name,lunch_time,companionship,chacabuco_1_elders,chacabuco_2_elders,created_at")
      .gte("lunch_date", range.start)
      .lte("lunch_date", range.end)
      .eq("status", "occupied")
      .order("lunch_date", { ascending: true });

    if (error) {
      message.error("No se pudieron cargar los almuerzos.");
      setLunches([]);
      setIsLoading(false);
      return [];
    }

    const loadedLunches = (data ?? []) as MissionaryLunch[];
    setLunches(loadedLunches);
    setIsLoading(false);
    return loadedLunches;
  }, [currentMonth]);

  useEffect(() => {
    if (mode === "public" && initialLunches !== undefined) {
      setIsLoading(false);
      return;
    }

    const timeoutId = window.setTimeout(() => {
      void loadLunches();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [initialLunches, loadLunches, mode]);

  const handlePublicNextMonth = async () => {
    const nextMonth = new Date(publicBaseYear, publicBaseMonth + 1, 1);

    setSelectedDate(null);
    setOccupiedLunch(null);
    setCurrentMonth(nextMonth);
    setIsViewingNextPublicMonth(true);

    await loadLunchesByMonth(nextMonth);
  };

  const handlePublicCurrentMonth = async () => {
    const currentPublicMonth = new Date(publicBaseYear, publicBaseMonth, 1);

    setSelectedDate(null);
    setOccupiedLunch(null);
    setCurrentMonth(currentPublicMonth);
    setIsViewingNextPublicMonth(false);
    setLunches(initialLunches || []);
    setIsLoading(false);
  };

  const handleMonthChange = (offset: number) => {
    setCurrentMonth((month) => new Date(month.getFullYear(), month.getMonth() + offset, 1));
    setSelectedDate(null);
    setOccupiedLunch(null);
    setIsModalOpen(false);
    form.resetFields();
  };

  const handleCloseLunchModal = () => {
    setIsModalOpen(false);
    setSelectedDate(null);
    setOccupiedLunch(null);
    form.resetFields();
  };

  const handleOpenCreateLunchModal = async (date: Date) => {
    const currentSettings = await loadSettings();
    if (!currentSettings) return;
    setSelectedDate(date);
    setOccupiedLunch(null);
    form.resetFields();
    if (currentSettings.companionship_count === 1) {
      form.setFieldValue("companionship", "chacabuco_1");
    }
    setIsModalOpen(true);
  };

  const handleEditLunch = async () => {
    if (!isAdminMode || !occupiedLunch) {
      return;
    }

    if (!(await loadSettings())) return;
    const [year, month, day] = occupiedLunch.lunch_date.split("-").map(Number);
    setSelectedDate(new Date(year, month - 1, day));
    form.setFieldsValue({
      person_name: occupiedLunch.person_name ?? "",
      lunch_time: occupiedLunch.lunch_time ?? "",
      companionship: occupiedLunch.companionship ?? undefined,
    });
    setIsModalOpen(true);
  };

  const handleDeleteLunch = () => {
    if (!isAdminMode || !selectedDate) {
      message.error("Seleccioná una fecha.");
      return;
    }

    const selectedDateKey = toDateKey(selectedDate);

    Modal.confirm({
      title: "¿Querés borrar este registro?",
      content: "El día seguirá disponible para que otra hermana pueda anotarse.",
      okText: "Borrar registro",
      cancelText: "Cancelar",
      okButtonProps: { danger: true },
      async onOk() {
        setIsDeleting(true);

        try {
          const response = await fetch("/api/missionary-lunches", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ lunch_date: selectedDateKey }),
            cache: "no-store",
          });
          const result = (await response.json()) as {
            success?: boolean;
            error?: string;
          };

          if (!response.ok || !result.success) {
            message.error(result.error || "No se pudo borrar el registro.");
            return;
          }

          message.success("Registro borrado correctamente.");
          handleCloseLunchModal();
          const freshLunches = await loadLunches();
          const updatedLunch = freshLunches.find((item) => item.lunch_date === selectedDateKey) ?? null;
          setOccupiedLunch(updatedLunch);
        } catch {
          message.error("No se pudo borrar el registro.");
        } finally {
          Modal.destroyAll();
          setIsDeleting(false);
        }
      },
    });
  };

  const handleDayClick = (day: Date) => {
    const dateKey = toDateKey(day);
    const lunch = lunchesByDate.get(dateKey);
    if (lunch?.status === "occupied") {
      setSelectedDate(day);
      setOccupiedLunch(lunch);
      setIsModalOpen(false);
      form.resetFields();
      requestAnimationFrame(() => {
        if (isMobileView()) {
          selectedLunchDetailRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      });
      return;
    }

    void handleOpenCreateLunchModal(day);
  };

  const handleShareCalendar = () => {
    const calendarUrl = "https://dashboard-obispado.vercel.app/almuerzos-misioneros";
    const text = `Hola hermanas, pueden anotarse para el almuerzo de los misioneros en este calendario:\n\n${calendarUrl}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;

    window.open(whatsappUrl, "_blank", "noopener,noreferrer");
  };

  const handleExportPdf = () => {
    const printWindow = window.open("", "_blank", "width=1200,height=800");

    if (!printWindow) {
      message.error("No se pudo abrir la ventana de impresión.");
      return;
    }

    const weekdays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

    const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

    const firstDay = monthStart.getDay() === 0 ? 6 : monthStart.getDay() - 1;
    const totalDays = monthEnd.getDate();

    const emptyDays = Array.from({ length: firstDay });

    const monthDays = Array.from({ length: totalDays }, (_, index) => {
      const dayNumber = index + 1;
      const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), dayNumber);
      const dateKey = date.toISOString().slice(0, 10);
      const lunch = lunches.find((item) => item.lunch_date === dateKey);

      return {
        dayNumber,
        dateKey,
        lunch,
      };
    });

    const daysHtml = [
      ...emptyDays.map(
        () => `<div class="day empty" aria-hidden="true"></div>`,
      ),
      ...monthDays.map(({ dayNumber, lunch }) => {
        const isOccupied = lunch?.status === "occupied";

        return `
          <div class="day ${isOccupied ? "occupied" : ""}">
            <div class="day-number">${dayNumber}</div>
            ${
              isOccupied
                ? `
                  <div class="lunch-info">
                    <div class="person">${escapeHtml(lunch?.person_name || "")}</div>
                    <div class="time">${escapeHtml(lunch?.lunch_time || "")}</div>
                  </div>
                `
                : ""
            }
          </div>
        `;
      }),
    ].join("");

    const weekdaysHtml = weekdays.map((day) => `<div class="weekday">${day}</div>`).join("");

    const html = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>Calendario de almuerzos misioneros</title>
    <style>
      * {
        box-sizing: border-box;
      }

      body {
        margin: 0;
        padding: 24px;
        font-family: Arial, sans-serif;
        color: #111;
        background: #fff;
      }

      h1 {
        margin: 0;
        text-align: center;
        font-size: 24px;
      }

      h2 {
        margin: 8px 0 22px;
        text-align: center;
        font-size: 19px;
        font-weight: 600;
      }

      .calendar {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 6px;
      }

      .weekday {
        padding: 8px 4px;
        text-align: center;
        font-weight: 700;
        border-bottom: 1px solid #777;
      }

      .day {
        min-height: 95px;
        border: 1px solid #bdbdbd;
        padding: 7px;
        font-size: 12px;
        background: #fff;
      }

      .day.empty {
        border: none;
      }

      .day.occupied {
        background: #fff1f1;
        border-color: #ff9b9b;
      }

      .day-number {
        font-size: 14px;
        font-weight: 700;
        margin-bottom: 8px;
      }

      .lunch-info {
        font-size: 12px;
        line-height: 1.35;
      }

      .person {
        font-weight: 700;
      }

      .time {
        margin-top: 4px;
        font-weight: 600;
      }
    </style>
  </head>
  <body>
    <h1>Calendario de almuerzos misioneros</h1>
    <h2>${escapeHtml(calendarTitle)}</h2>
    <div class="calendar">
      ${weekdaysHtml}
      ${daysHtml}
    </div>
    <script>
      window.onload = function () {
        window.focus();
        window.print();
      };
    </script>
  </body>
</html>`;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const handleOpenMissionariesModal = async () => {
    if (!isAdminMode) {
      return;
    }

    const currentSettings = await loadSettings();
    if (!currentSettings) return;
    missionariesForm.setFieldsValue(currentSettings);
    setIsMissionariesModalOpen(true);
  };

  const handleCloseMissionariesModal = () => {
    setIsMissionariesModalOpen(false);
    missionariesForm.resetFields();
  };

  const handleSaveMissionaries = async (values: MissionariesFormValues) => {
    setIsSavingMissionaries(true);

    try {
      const nextSettings: MissionariesFormValues = {
        companionship_count: values.companionship_count,
        companionship_1_name: values.companionship_1_name.trim(),
        companionship_2_name: (values.companionship_2_name ?? settings.companionship_2_name).trim(),
        chacabuco_1_elders: (values.chacabuco_1_elders ?? "").trim(),
        chacabuco_2_elders: (values.chacabuco_2_elders ?? settings.chacabuco_2_elders).trim(),
      };
      const response = await fetch("/api/missionary-lunches", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextSettings),
        cache: "no-store",
      });
      const result = (await response.json()) as {
        success?: boolean;
        error?: string;
        settings?: MissionariesFormValues;
      };

      if (!response.ok || !result.success) {
        message.error(result.error || "No se pudieron actualizar los nombres.");
        return;
      }

      setSettings(result.settings ?? nextSettings);
      setSettingsReady(true);
      message.success("Compañerismos actualizados.");
      handleCloseMissionariesModal();
    } catch {
      message.error("No se pudieron actualizar los nombres.");
    } finally {
      setIsSavingMissionaries(false);
    }
  };

  const handleSave = async (values: LunchFormValues) => {
    if (!selectedDate) {
      message.error("Seleccioná una fecha.");
      return;
    }

    if (!settingsReady) {
      message.error("No se pudieron cargar los compañerismos.");
      return;
    }
    setIsSaving(true);

    try {
      const selectedDateKey = toDateKey(selectedDate);
      const rpcName = isAdminMode ? "save_missionary_lunch" : "signup_missionary_lunch";
      const { data, error } = await supabase.rpc(rpcName, {
        p_lunch_date: selectedDateKey,
        p_person_name: values.person_name.trim(),
        p_lunch_time: values.lunch_time,
        p_companionship: values.companionship,
        p_chacabuco_1_elders: settings.chacabuco_1_elders,
        p_chacabuco_2_elders: settings.chacabuco_2_elders,
      });

      if (error) {
        console.log(`Error RPC ${rpcName}:`, {
          error,
          message: error?.message,
          details: error?.details,
          hint: error?.hint,
          code: error?.code,
          stringified: JSON.stringify(error),
        });

        const errorMessage = error?.message || "";
        const isAlreadyOccupied =
          errorMessage.toLowerCase().includes("ocupado") ||
          errorMessage.toLowerCase().includes("already");

        if (isAlreadyOccupied) {
          notification.warning({
            title: "Día no disponible",
            description: "Ese día acaba de ser reservado por otra persona. Elegí otro día disponible.",
            duration: 34,
            placement: "top",
            className: "calendar-conflict-notification",
          });
          setIsModalOpen(false);
          form.resetFields();

          const freshLunches = await loadLunches();
          const updatedLunch =
            freshLunches.find((item) => item.lunch_date === selectedDateKey) ?? null;

          setOccupiedLunch(updatedLunch);
          return;
        }

        if (errorMessage.toLowerCase().includes("compañerismo")) {
          const currentSettings = await loadSettings();
          if (currentSettings?.companionship_count === 1 && !occupiedLunch) {
            form.setFieldValue("companionship", "chacabuco_1");
          }
        }
        message.error(error?.message || "No se pudo guardar el almuerzo.");
        return;
      }

      console.log("Almuerzo guardado:", data);

      message.success(isAdminMode ? "Almuerzo guardado correctamente." : "Gracias, quedaste anotada.");
      handleCloseLunchModal();
      const loadedLunches = await loadLunches();
      setOccupiedLunch(loadedLunches.find((lunch) => lunch.lunch_date === selectedDateKey) ?? null);
    } catch (error) {
      console.log("Error inesperado guardando almuerzo:", {
        error,
        message: error instanceof Error ? error.message : null,
        stack: error instanceof Error ? error.stack : null,
        stringified: JSON.stringify(error, Object.getOwnPropertyNames(error)),
      });

      message.error("No se pudo guardar el almuerzo.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className={isAdminMode ? "page-stack" : "public-lunch-page"}>
      <FloatButton
        shape="circle"
        type="primary"
        icon={<ShareAltOutlined />}
        tooltip="Compartir calendario"
        onClick={handleShareCalendar}
        style={{
          right: 24,
          bottom: 24,
        }}
      />

      <Card className="calendar-page-card">
        <Typography.Title level={2} style={{ marginTop: 0 }}>
          {isAdminMode ? "Calendario" : "Almuerzos para los misioneros"}
        </Typography.Title>
        <Typography.Paragraph type="secondary">
          {isAdminMode
            ? "Días habilitados para almuerzos misioneros."
            : "Elegí un día disponible para anotarte."}
        </Typography.Paragraph>

        <div className="calendar-share-row">
          {isAdminMode ? (
            <Button icon={<FilePdfOutlined />} onClick={handleExportPdf}>
              Exportar PDF
            </Button>
          ) : null}
          {isAdminMode ? (
            <Button type="default" icon={<TeamOutlined />} loading={settingsLoading} onClick={handleOpenMissionariesModal}>
              Compañerismos
            </Button>
          ) : null}
        </div>

        <div className="calendar-legend">
          <div className="calendar-legend-item calendar-legend-available">
            Disponible
          </div>
          <div className="calendar-legend-item calendar-legend-occupied">
            No disponible
          </div>
        </div>

        {!isAdminMode && canViewNextMonth ? (
          <div className="calendar-public-next-row">
            <Button
              size="large"
              onClick={isViewingNextPublicMonth ? handlePublicCurrentMonth : handlePublicNextMonth}
            >
              {isViewingNextPublicMonth ? "Mes actual" : `Mes ${nextMonthLabel}`}
            </Button>
          </div>
        ) : null}

        <div className={`simple-calendar-header ${isAdminMode ? "" : "simple-calendar-header-public"}`}>
          {isAdminMode ? (
            <Button size="large" onClick={() => handleMonthChange(-1)}>
              Anterior
            </Button>
          ) : null}
          <Typography.Title level={3}>{calendarTitle}</Typography.Title>
          {isAdminMode ? (
            <Button size="large" onClick={() => handleMonthChange(1)}>
              Siguiente
            </Button>
          ) : null}
        </div>

        {isLoading ? (
          <div className="simple-calendar-loading">
            <Spin />
          </div>
        ) : (
          <div className="simple-calendar-grid">
            {weekdayLabels.map((day) => (
              <div className="simple-calendar-weekday" key={day}>
                {day}
              </div>
            ))}
            {calendarDays.map((day, index) => {
              if (!day) {
                return <div className="simple-calendar-empty" key={`empty-${index}`} />;
              }

              const dateKey = toDateKey(day);
              const lunch = lunchesByDate.get(dateKey);
              const isOccupied = lunch?.status === "occupied";
              const isSelected = selectedDate ? toDateKey(selectedDate) === dateKey : false;

              return (
                <button
                  className={`simple-calendar-day ${
                    isOccupied
                      ? "simple-calendar-day-occupied"
                      : "simple-calendar-day-available"
                  } ${isSelected ? "simple-calendar-day-selected" : ""}`}
                  type="button"
                  key={dateKey}
                  disabled={settingsLoading}
                  onClick={() => handleDayClick(day)}
                >
                  <span className="calendar-day-number">{day.getDate()}</span>
                  {isAdminMode && isOccupied && lunch?.person_name ? (
                    <span className="calendar-day-person">{lunch.person_name}</span>
                  ) : null}
                  {isAdminMode && isOccupied && lunch?.lunch_time ? (
                    <span className="calendar-day-time">{lunch.lunch_time}</span>
                  ) : null}
                  {isOccupied && lunch?.companionship ? (
                    <span className="calendar-day-companionship">
                      {getCompanionshipShortLabel(lunch.companionship)}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {occupiedLunch ? (
        <div ref={selectedLunchDetailRef} className="selected-lunch-detail">
          <Card className="calendar-selected-card">
            <Typography.Text className="occupied-day-message">
              Este día ya está ocupado.
            </Typography.Text>
            <p>
              <strong>Fecha:</strong> {formatDateKey(occupiedLunch.lunch_date)}
            </p>
            <p>
              <strong>Nombre:</strong> {occupiedLunch.person_name || "-"}
            </p>
            <p>
              <strong>Horario:</strong> {occupiedLunch.lunch_time || "-"}
            </p>
            <p>
              <strong>Compañerismo:</strong>{" "}
              {getCalendarCompanionshipLabel(occupiedLunch) || "-"}
            </p>
            {isAdminMode ? (
              <div className="calendar-selected-actions">
                <Button size="large" type="primary" onClick={handleEditLunch}>
                  Editar
                </Button>
                <Button size="large" danger loading={isDeleting} onClick={handleDeleteLunch}>
                  Borrar registro
                </Button>
              </div>
            ) : null}
          </Card>
        </div>
      ) : selectedDate ? (
        <div ref={selectedLunchDetailRef} className="selected-lunch-detail">
          <Card className="calendar-selected-card">
            <Typography.Title level={3}>Fecha seleccionada:</Typography.Title>
            <p className="calendar-selected-date">{formatSelectedDate(selectedDate)}</p>
            <p>
              <strong>Estado:</strong> Habilitado
            </p>
            <p>Este día está habilitado para almuerzo misionero.</p>
          </Card>
        </div>
      ) : null}

      {mounted ? (
        <Modal
          title="Anotarse para almuerzo"
          open={isModalOpen}
          onCancel={handleCloseLunchModal}
          footer={null}
          forceRender
          centered={false}
          width={520}
          className="lunch-signup-modal"
          style={{ top: 24 }}
          destroyOnHidden
        >
          <Form<LunchFormValues> form={form} layout="vertical" onFinish={handleSave}>
            <Form.Item label="Fecha seleccionada">
              <Input
                size="large"
                readOnly
                value={selectedDate ? formatSelectedDate(selectedDate) : ""}
              />
            </Form.Item>

          <Form.Item
            label="Nombre completo"
            name="person_name"
            rules={[{ required: true, message: "Ingresá tu nombre completo" }]}
          >
            <Input size="large" autoComplete="name" />
          </Form.Item>

          <Form.Item
            label="Horario"
            name="lunch_time"
            rules={[{ required: true, message: "Seleccioná un horario" }]}
          >
            <Select size="large" placeholder="Seleccioná un horario" options={lunchTimeOptions} />
          </Form.Item>

          <Form.Item
            label="Compañerismo"
            name="companionship"
            rules={[{ required: true, message: "Seleccioná un compañerismo" }]}
          >
            <Select
              size="large"
              placeholder="Seleccioná el compañerismo"
              disabled={!settingsReady || (settings.companionship_count === 1 && companionshipOptions.length === 1)}
              options={companionshipOptions}
            />
          </Form.Item>

            <Button type="primary" htmlType="submit" size="large" block loading={isSaving} disabled={!settingsReady}>
              Guardar
            </Button>
          </Form>
        </Modal>
      ) : null}

      {mounted ? (
        <Modal
          title="Configurar compañerismos"
          open={isMissionariesModalOpen}
          onCancel={handleCloseMissionariesModal}
          footer={null}
          forceRender
          destroyOnHidden
        >
          <Form<MissionariesFormValues>
            form={missionariesForm}
            layout="vertical"
            onFinish={handleSaveMissionaries}
          >
            <Form.Item
              label="Cantidad de compañerismos"
              name="companionship_count"
              rules={[{ required: true, message: "Seleccioná la cantidad" }]}
            >
              <Select size="large" options={[
                { value: 1, label: "Un compañerismo" },
                { value: 2, label: "Dos compañerismos" },
              ]} />
            </Form.Item>
            <Form.Item label="Nombre del compañerismo 1" name="companionship_1_name"
              rules={[{ required: true, whitespace: true, message: "Ingresá un nombre" }]}>
              <Input size="large" maxLength={80} />
            </Form.Item>
            <Form.Item label="Misioneros del compañerismo 1" name="chacabuco_1_elders">
              <Input size="large" maxLength={200} placeholder="Nombres de los misioneros" />
            </Form.Item>

            {configuredCount === 2 ? (
              <>
                <Form.Item label="Nombre del compañerismo 2" name="companionship_2_name"
                  rules={[{ required: true, whitespace: true, message: "Ingresá un nombre" }]}>
                  <Input size="large" maxLength={80} />
                </Form.Item>
                <Form.Item label="Misioneros del compañerismo 2" name="chacabuco_2_elders">
                  <Input size="large" maxLength={200} placeholder="Nombres de los misioneros" />
                </Form.Item>
              </>
            ) : null}
            <Typography.Paragraph type="secondary">
              La cantidad elegida se aplica a las nuevas reservas. Las reservas existentes se conservan.
            </Typography.Paragraph>

            <Button type="primary" htmlType="submit" size="large" block loading={isSavingMissionaries}>
              Guardar
            </Button>
          </Form>
        </Modal>
      ) : null}
    </div>
  );
}
