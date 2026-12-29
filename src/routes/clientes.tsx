import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { appDataQueryOptions } from "@/lib/data";
import { ClientsManager } from "@/components/managers";
import { PageHeader } from "@/components/fornova-ui";
import { DataError, DataNotFound } from "@/components/route-error";

export const Route = createFileRoute("/clientes")({
  loader: ({ context }) => context.queryClient.ensureQueryData(appDataQueryOptions()),
  component: ClientsPage,
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  head: () => ({ meta: [
    { title: "Clientes — FORNOVA 3D" }, { name: "description", content: "Clientes compartidos del sistema FORNOVA." },
    { property: "og:title", content: "Clientes — FORNOVA 3D" }, { property: "og:description", content: "Gestioná los clientes vinculados a presupuestos." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
});
function ClientsPage() { const { data } = useSuspenseQuery(appDataQueryOptions()); return <><PageHeader eyebrow="Relaciones" title="Clientes" description="Fichas reutilizables para presupuestos. El nombre del producto se mantiene separado en cada trabajo." /><ClientsManager clients={data.clients} /></>; }
