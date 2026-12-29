# Fornova 3D Costos

Construí una aplicación web full-stack llamada FORNOVA 3D — Cost & Pricing System para el emprendimiento FORNOVA. Debe ser una aplicación de uso real, en español argentino, responsive, con estética minimalista premium industrial (blanco cálido, carbón, grises, beige sutil), no una landing. Implementá una calculadora profesional de costos/precios para impresión 3D con: dashboard alimentado únicamente por datos reales; clientes y presupuestos (nombre del cliente separado del nombre del producto/trabajo), múltiples productos por presupuesto, cantidades, peso por unidad, varios filamentos por producto y cálculo de desperdicio sin doble conteo; catálogo amplio editable de filamentos (PLA y variantes, PETG/HF/CF, ABS, ASA, HIPS, TPU/TPE, PA6/PA12 y CF/GF, PC, PP, PCTG, PVA/BVOH, PEEK/PEKK/PEI/PPS/PVDF y compuestos/efectos), inventario con gramos, precio por kg/gramo y proveedores; máquinas múltiples configurables, cada una con tensión eléctrica inicial 220 V (voltios) y potencia/consumo promedio configurable en W (watts), precio, envío, impuestos, accesorios, mejoras, valor residual, vida útil en horas, horas acumuladas y amortización; electricidad calculada correctamente como W/1000 × horas × tarifa ARS/kWh, permitiendo ajustar consumo promedio medido; mantenimiento porcentual/fijo/extraordinario evitando duplicar reservas; mano de obra como IMPORTES FIJOS configurables por unidad o pedido (no obligar a cargar horas humanas), incluyendo preparación/modelado/terminación/embalaje; adicionales por pieza/pedido configurables como argollitas de llaveros, imanes, cadenas, tornillos y componentes con cantidad por unidad y costo unitario; embalaje, comisiones porcentuales sobre precio de venta, impuestos/gastos configurables; matriz editable de multiplicadores por gramos por pieza Y cantidad; protección de ganancia mínima, multiplicador mínimo, precio mínimo y descuento máximo; precio recomendado vs manual, costo, ganancia, margen y advertencias; historial con códigos correlativos no reutilizables, búsqueda, filtros, edición, duplicado, eliminación y estado pedido; exportación PDF/CSV/JSON e importación/backup; configuración general. Pruebas matemáticas automatizadas y/o verificaciones para 15g x1, 15g x10, 500g x1, 500g x20, 1500g x1, mezcla PLA+PETG, mano de obra fija, electricidad+amortización+mantenimiento, precio manual menor que costo y comisión sobre venta. MUY IMPORTANTE: el usuario eligió explícitamente la OPCIÓN 2: todas las personas con el enlace deben entrar al MISMO sistema compartido y ver/editar los mismos clientes, máquinas, filamentos y presupuestos. Por tanto habilitá base de datos persistente cloud (Lovable Cloud/Postgres o Supabase) y una aplicación publicada en una URL HTTPS pública estable. Configurá acceso por enlace sin login obligatorio si la plataforma lo permite, dejando claro en la interfaz que cualquiera que conozca el enlace puede ver y modificar todos los datos; no inventes que es privado. Si el acceso anónimo sin login no es posible/seguro, detente y pregunta antes de elegir otra política de acceso. No publiques hasta que la app esté construida y la política de acceso sea clara. La aplicación debe funcionar, sin botones decorativos ni datos ficticios en indicadores. Migración de datos locales solo si hay una forma segura de importarlos; no inventes que los archivos HTML previos se sincronizan automáticamente.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5bfe1e73-b81b-4d50-9d84-5149cda8711f).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
