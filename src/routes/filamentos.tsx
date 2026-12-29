import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { appDataQueryOptions } from "@/lib/data";
import { FilamentsManager } from "@/components/managers";
import { PageHeader } from "@/components/fornova-ui";
import { DataError, DataNotFound } from "@/components/route-error";

export const Route = createFileRoute("/filamentos")({
  loader: ({ context }) => context.queryClient.ensureQueryData(appDataQueryOptions()),
  component: FilamentsPage,
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  head: () => ({ meta: [
    { title: "Filamentos — FORNOVA 3D" }, { name: "description", content: "Catálogo editable e inventario de filamentos para impresión 3D." },
    { property: "og:title", content: "Filamentos — FORNOVA 3D" }, { property: "og:description", content: "Materiales, proveedores, precios y stock en gramos." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
});
function FilamentsPage() { const { data } = useSuspenseQuery(appDataQueryOptions()); return <><PageHeader eyebrow="Materiales" title="Filamentos e inventario" description="PLA y variantes, PETG/HF/CF, ABS, ASA, HIPS, TPU/TPE, poliamidas, PC, PP, PCTG, soportes solubles y materiales de ingeniería." /><FilamentsManager filaments={data.filaments} /></>; }
