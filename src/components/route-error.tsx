import { useRouter } from "@tanstack/react-router";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

export function DataError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="surface-card rounded-2xl p-8 text-center">
      <h1 className="text-lg font-bold">No pudimos cargar los datos</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">Puede ser un problema momentáneo de conexión. Reintentá sin perder la información guardada.</p>
      <Button className="mt-5" onClick={() => { router.invalidate(); reset(); }}>Reintentar</Button>
    </div>
  );
}

export function DataNotFound() {
  return (
    <div className="surface-card rounded-2xl p-8 text-center">
      <h1 className="text-lg font-bold">No encontramos ese registro</h1>
      <p className="mt-2 text-sm text-muted-foreground">Puede haber sido eliminado por otra persona que usa el sistema compartido.</p>
    </div>
  );
}
