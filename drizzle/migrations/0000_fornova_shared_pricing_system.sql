CREATE SEQUENCE public.quote_code_seq START 1 INCREMENT 1 NO MINVALUE NO MAXVALUE CACHE 1;

CREATE TABLE public.app_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  business_name text NOT NULL DEFAULT 'FORNOVA',
  electricity_rate numeric NOT NULL DEFAULT 0,
  min_profit numeric NOT NULL DEFAULT 0,
  min_multiplier numeric NOT NULL DEFAULT 1,
  min_price numeric NOT NULL DEFAULT 0,
  max_discount numeric NOT NULL DEFAULT 100,
  default_commission_percent numeric NOT NULL DEFAULT 0,
  default_tax_percent numeric NOT NULL DEFAULT 0,
  default_waste_percent numeric NOT NULL DEFAULT 10,
  multiplier_matrix jsonb NOT NULL DEFAULT '{"weightTiers":[15,100,500,1500,100000],"quantityTiers":[1,10,20,50,100000],"values":[[3.5,3.2,3,2.8,2.6],[3.2,3,2.8,2.6,2.4],[3,2.8,2.6,2.4,2.2],[2.8,2.6,2.4,2.2,2],[2.6,2.4,2.2,2,1.8]]}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.filaments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  material text NOT NULL,
  variant text NOT NULL DEFAULT '',
  brand text NOT NULL DEFAULT '',
  color text NOT NULL DEFAULT '',
  supplier text NOT NULL DEFAULT '',
  price_per_kg numeric NOT NULL DEFAULT 0,
  stock_grams numeric NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.machines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  model text NOT NULL DEFAULT '',
  voltage numeric NOT NULL DEFAULT 220,
  watts numeric NOT NULL DEFAULT 100,
  purchase_price numeric NOT NULL DEFAULT 0,
  shipping_cost numeric NOT NULL DEFAULT 0,
  taxes numeric NOT NULL DEFAULT 0,
  accessories_cost numeric NOT NULL DEFAULT 0,
  upgrades_cost numeric NOT NULL DEFAULT 0,
  residual_value numeric NOT NULL DEFAULT 0,
  useful_life_hours numeric NOT NULL DEFAULT 2000,
  accumulated_hours numeric NOT NULL DEFAULT 0,
  maintenance_mode text NOT NULL DEFAULT 'percentage' CHECK (maintenance_mode IN ('percentage','fixed')),
  maintenance_percent numeric NOT NULL DEFAULT 10,
  maintenance_fixed_per_hour numeric NOT NULL DEFAULT 0,
  extraordinary_maintenance_per_hour numeric NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.components (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  unit_cost numeric NOT NULL DEFAULT 0,
  supplier text NOT NULL DEFAULT '',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE DEFAULT 'FOR-' || lpad(nextval('public.quote_code_seq')::text, 5, '0'),
  client_id uuid REFERENCES public.clients(id) ON DELETE SET NULL,
  client_name text NOT NULL,
  status text NOT NULL DEFAULT 'borrador' CHECK (status IN ('borrador','presupuestado','pedido','entregado','cancelado')),
  notes text NOT NULL DEFAULT '',
  manual_price numeric,
  discount_percent numeric NOT NULL DEFAULT 0,
  total_cost numeric NOT NULL DEFAULT 0,
  recommended_price numeric NOT NULL DEFAULT 0,
  final_price numeric NOT NULL DEFAULT 0,
  total_profit numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.quote_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id uuid NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE,
  product_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_weight_grams numeric NOT NULL DEFAULT 0,
  print_hours_per_unit numeric NOT NULL DEFAULT 0,
  machine_id uuid REFERENCES public.machines(id) ON DELETE SET NULL,
  machine_name text NOT NULL DEFAULT '',
  labor_scope text NOT NULL DEFAULT 'unit' CHECK (labor_scope IN ('unit','order')),
  labor_preparation numeric NOT NULL DEFAULT 0,
  labor_modeling numeric NOT NULL DEFAULT 0,
  labor_finishing numeric NOT NULL DEFAULT 0,
  labor_packaging numeric NOT NULL DEFAULT 0,
  packaging_cost numeric NOT NULL DEFAULT 0,
  packaging_scope text NOT NULL DEFAULT 'unit' CHECK (packaging_scope IN ('unit','order')),
  order_extra_cost numeric NOT NULL DEFAULT 0,
  commission_percent numeric NOT NULL DEFAULT 0,
  tax_percent numeric NOT NULL DEFAULT 0,
  cost_total numeric NOT NULL DEFAULT 0,
  recommended_price numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.quote_item_filaments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_item_id uuid NOT NULL REFERENCES public.quote_items(id) ON DELETE CASCADE,
  filament_id uuid REFERENCES public.filaments(id) ON DELETE SET NULL,
  filament_name text NOT NULL DEFAULT '',
  percentage numeric NOT NULL DEFAULT 100,
  waste_percent numeric NOT NULL DEFAULT 0
);

CREATE TABLE public.quote_item_components (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_item_id uuid NOT NULL REFERENCES public.quote_items(id) ON DELETE CASCADE,
  component_id uuid REFERENCES public.components(id) ON DELETE SET NULL,
  component_name text NOT NULL DEFAULT '',
  quantity_per_unit numeric NOT NULL DEFAULT 1,
  unit_cost numeric NOT NULL DEFAULT 0
);

CREATE INDEX clients_name_idx ON public.clients (name);
CREATE INDEX filaments_material_idx ON public.filaments (material, active);
CREATE INDEX machines_active_idx ON public.machines (active);
CREATE INDEX components_active_idx ON public.components (active);
CREATE INDEX quotes_client_id_idx ON public.quotes (client_id);
CREATE INDEX quotes_status_created_idx ON public.quotes (status, created_at DESC);
CREATE INDEX quotes_code_idx ON public.quotes (code);
CREATE INDEX quote_items_quote_id_idx ON public.quote_items (quote_id);
CREATE INDEX quote_items_machine_id_idx ON public.quote_items (machine_id);
CREATE INDEX quote_item_filaments_item_idx ON public.quote_item_filaments (quote_item_id);
CREATE INDEX quote_item_filaments_filament_idx ON public.quote_item_filaments (filament_id);
CREATE INDEX quote_item_components_item_idx ON public.quote_item_components (quote_item_id);
CREATE INDEX quote_item_components_component_idx ON public.quote_item_components (component_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_settings, public.clients, public.filaments, public.machines, public.components, public.quotes, public.quote_items, public.quote_item_filaments, public.quote_item_components TO anon, authenticated;
GRANT ALL ON public.app_settings, public.clients, public.filaments, public.machines, public.components, public.quotes, public.quote_items, public.quote_item_filaments, public.quote_item_components TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.quote_code_seq TO anon, authenticated;
GRANT ALL ON SEQUENCE public.quote_code_seq TO service_role;

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.filaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.components ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quote_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quote_item_filaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quote_item_components ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Shared link full access" ON public.app_settings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Shared link full access" ON public.clients FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Shared link full access" ON public.filaments FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Shared link full access" ON public.machines FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Shared link full access" ON public.components FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Shared link full access" ON public.quotes FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Shared link full access" ON public.quote_items FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Shared link full access" ON public.quote_item_filaments FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Shared link full access" ON public.quote_item_components FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

INSERT INTO public.app_settings (id) VALUES (1);

INSERT INTO public.filaments (material, variant) VALUES
('PLA','Estándar'),('PLA+','Alta resistencia'),('PLA','Silk'),('PLA','Mate'),('PLA','Wood'),('PLA','Marble'),('PLA','Glow'),('PLA','CF'),
('PETG','Estándar'),('PETG','HF'),('PETG','CF'),('ABS','Estándar'),('ASA','Estándar'),('HIPS','Estándar'),
('TPU','95A'),('TPU','85A'),('TPE','Estándar'),('PA6','Estándar'),('PA12','Estándar'),('PA6','CF'),('PA12','CF'),('PA','GF'),
('PC','Estándar'),('PC','CF'),('PP','Estándar'),('PCTG','Estándar'),('PVA','Soporte soluble'),('BVOH','Soporte soluble'),
('PEEK','Estándar'),('PEKK','Estándar'),('PEI','Estándar'),('PPS','Estándar'),('PPS','CF'),('PVDF','Estándar'),
('Compuesto','Fibra de vidrio'),('Compuesto','Efecto especial');

INSERT INTO public.components (name) VALUES ('Argollita de llavero'),('Imán'),('Cadena'),('Tornillo'),('Inserto roscado');
