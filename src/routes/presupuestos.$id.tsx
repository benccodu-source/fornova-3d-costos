import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { appDataQueryOptions } from "@/lib/data";
import { QuoteEditor } from "@/components/quote-editor";
import { DataError, DataNotFound } from "@/components/route-error";

export const Route = createFileRoute("/presupuestos/$id")({
  loader: ({ context }) => context.queryClient.ensureQueryData(appDataQueryOptions()),
  component: EditQuote,
  errorComponent: DataError,
  notFoundComponent: DataNotFound,
  head: () => ({ meta: [
    { title: "Editar presupuesto — FORNOVA 3D" },
    { name: "description", content: "Edición de un presupuesto guardado de FORNOVA." },
    { property: "og:title", content: "Editar presupuesto — FORNOVA 3D" },
    { property: "og:description", content: "Editá costos, productos y precio de un presupuesto FORNOVA." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
});

function EditQuote() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery(appDataQueryOptions());
  const quote = data.quotes.find((item) => item.id === id);
  if (!quote) throw notFound();
  return <QuoteEditor key={quote.id} quote={quote} />;
}
