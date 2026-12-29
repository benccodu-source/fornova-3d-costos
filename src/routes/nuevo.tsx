import { createFileRoute } from "@tanstack/react-router";
import { appDataQueryOptions } from "@/lib/data";
import { QuoteEditor } from "@/components/quote-editor";
import { DataError, DataNotFound } from "@/components/route-error";

export const Route = createFileRoute("/nuevo")({
  loader: ({ context }) => context.queryClient.ensureQueryData(appDataQueryOptions()),
  component: NewQuote,
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  head: () => ({ meta: [
    { title: "Nuevo presupuesto — FORNOVA 3D" },
    { name: "description", content: "Calculadora profesional de costos y precios para impresión 3D." },
    { property: "og:title", content: "Nuevo presupuesto — FORNOVA 3D" },
    { property: "og:description", content: "Calculá materiales, máquina, trabajo, adicionales y precio de venta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});

function NewQuote() { return <QuoteEditor />; }
