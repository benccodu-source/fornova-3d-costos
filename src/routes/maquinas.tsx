import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { appDataQueryOptions } from "@/lib/data";
import { MachinesManager } from "@/components/managers";
import { PageHeader } from "@/components/fornova-ui";
import { DataError, DataNotFound } from "@/components/route-error";

export const Route = createFileRoute("/maquinas")({
  loader: ({ context }) => context.queryClient.ensureQueryData(appDataQueryOptions()),
  component: MachinesPage,
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  head: () => ({ meta: [
    { title: "Máquinas — FORNOVA 3D" }, { name: "description", content: "Configuración de impresoras, consumo, amortización y mantenimiento." },
    { property: "og:title", content: "Máquinas — FORNOVA 3D" }, { property: "og:description", content: "Costos de máquina por hora para presupuestos de impresión 3D." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
});
function MachinesPage() { const { data } = useSuspenseQuery(appDataQueryOptions()); return <><PageHeader eyebrow="Producción" title="Máquinas" description="Electricidad = W ÷ 1000 × horas × tarifa ARS/kWh. La amortización usa inversión total menos valor residual sobre la vida útil." /><MachinesManager machines={data.machines} /></>; }
