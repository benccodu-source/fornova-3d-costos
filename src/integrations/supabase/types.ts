export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          business_name: string
          default_commission_percent: number
          default_tax_percent: number
          default_waste_percent: number
          electricity_rate: number
          id: number
          max_discount: number
          min_multiplier: number
          min_price: number
          min_profit: number
          multiplier_matrix: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_name?: string
          default_commission_percent?: number
          default_tax_percent?: number
          default_waste_percent?: number
          electricity_rate?: number
          id?: number
          max_discount?: number
          min_multiplier?: number
          min_price?: number
          min_profit?: number
          multiplier_matrix?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          business_name?: string
          default_commission_percent?: number
          default_tax_percent?: number
          default_waste_percent?: number
          electricity_rate?: number
          id?: number
          max_discount?: number
          min_multiplier?: number
          min_price?: number
          min_profit?: number
          multiplier_matrix?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      clients: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          notes: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string
          id?: string
          name: string
          notes?: string
          phone?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          notes?: string
          phone?: string
        }
        Relationships: []
      }
      components: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          supplier: string
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          supplier?: string
          unit_cost?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          supplier?: string
          unit_cost?: number
        }
        Relationships: []
      }
      filaments: {
        Row: {
          active: boolean
          brand: string
          color: string
          created_at: string
          id: string
          material: string
          notes: string
          price_per_kg: number
          stock_grams: number
          supplier: string
          variant: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          brand?: string
          color?: string
          created_at?: string
          id?: string
          material: string
          notes?: string
          price_per_kg?: number
          stock_grams?: number
          supplier?: string
          variant?: string
        }
        Update: {
          active?: boolean
          brand?: string
          color?: string
          created_at?: string
          id?: string
          material?: string
          notes?: string
          price_per_kg?: number
          stock_grams?: number
          supplier?: string
          variant?: string
        }
        Relationships: []
      }
      machines: {
        Row: {
          accessories_cost: number
          accumulated_hours: number
          active: boolean
          created_at: string
          extraordinary_maintenance_per_hour: number
          id: string
          maintenance_fixed_per_hour: number
          maintenance_mode: string
          maintenance_percent: number
          model: string
          name: string
          purchase_price: number
          residual_value: number
          shipping_cost: number
          taxes: number
          upgrades_cost: number
          useful_life_hours: number
          voltage: number
          watts: number
        }
        ComputedFields: never
        Insert: {
          accessories_cost?: number
          accumulated_hours?: number
          active?: boolean
          created_at?: string
          extraordinary_maintenance_per_hour?: number
          id?: string
          maintenance_fixed_per_hour?: number
          maintenance_mode?: string
          maintenance_percent?: number
          model?: string
          name: string
          purchase_price?: number
          residual_value?: number
          shipping_cost?: number
          taxes?: number
          upgrades_cost?: number
          useful_life_hours?: number
          voltage?: number
          watts?: number
        }
        Update: {
          accessories_cost?: number
          accumulated_hours?: number
          active?: boolean
          created_at?: string
          extraordinary_maintenance_per_hour?: number
          id?: string
          maintenance_fixed_per_hour?: number
          maintenance_mode?: string
          maintenance_percent?: number
          model?: string
          name?: string
          purchase_price?: number
          residual_value?: number
          shipping_cost?: number
          taxes?: number
          upgrades_cost?: number
          useful_life_hours?: number
          voltage?: number
          watts?: number
        }
        Relationships: []
      }
      quote_item_components: {
        Row: {
          component_id: string | null
          component_name: string
          id: string
          quantity_per_unit: number
          quote_item_id: string
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          component_id?: string | null
          component_name?: string
          id?: string
          quantity_per_unit?: number
          quote_item_id: string
          unit_cost?: number
        }
        Update: {
          component_id?: string | null
          component_name?: string
          id?: string
          quantity_per_unit?: number
          quote_item_id?: string
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "quote_item_components_component_id_fkey"
            columns: ["component_id"]
            isOneToOne: false
            referencedRelation: "components"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_item_components_quote_item_id_fkey"
            columns: ["quote_item_id"]
            isOneToOne: false
            referencedRelation: "quote_items"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_item_filaments: {
        Row: {
          filament_id: string | null
          filament_name: string
          id: string
          percentage: number
          price_per_kg: number
          quote_item_id: string
          waste_percent: number
        }
        ComputedFields: never
        Insert: {
          filament_id?: string | null
          filament_name?: string
          id?: string
          percentage?: number
          price_per_kg?: number
          quote_item_id: string
          waste_percent?: number
        }
        Update: {
          filament_id?: string | null
          filament_name?: string
          id?: string
          percentage?: number
          price_per_kg?: number
          quote_item_id?: string
          waste_percent?: number
        }
        Relationships: [
          {
            foreignKeyName: "quote_item_filaments_filament_id_fkey"
            columns: ["filament_id"]
            isOneToOne: false
            referencedRelation: "filaments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_item_filaments_quote_item_id_fkey"
            columns: ["quote_item_id"]
            isOneToOne: false
            referencedRelation: "quote_items"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_items: {
        Row: {
          commission_percent: number
          cost_total: number
          created_at: string
          id: string
          labor_finishing: number
          labor_modeling: number
          labor_packaging: number
          labor_preparation: number
          labor_scope: string
          machine_id: string | null
          machine_name: string
          order_extra_cost: number
          packaging_cost: number
          packaging_scope: string
          print_hours_per_unit: number
          product_name: string
          quantity: number
          quote_id: string
          recommended_price: number
          tax_percent: number
          unit_weight_grams: number
        }
        ComputedFields: never
        Insert: {
          commission_percent?: number
          cost_total?: number
          created_at?: string
          id?: string
          labor_finishing?: number
          labor_modeling?: number
          labor_packaging?: number
          labor_preparation?: number
          labor_scope?: string
          machine_id?: string | null
          machine_name?: string
          order_extra_cost?: number
          packaging_cost?: number
          packaging_scope?: string
          print_hours_per_unit?: number
          product_name: string
          quantity?: number
          quote_id: string
          recommended_price?: number
          tax_percent?: number
          unit_weight_grams?: number
        }
        Update: {
          commission_percent?: number
          cost_total?: number
          created_at?: string
          id?: string
          labor_finishing?: number
          labor_modeling?: number
          labor_packaging?: number
          labor_preparation?: number
          labor_scope?: string
          machine_id?: string | null
          machine_name?: string
          order_extra_cost?: number
          packaging_cost?: number
          packaging_scope?: string
          print_hours_per_unit?: number
          product_name?: string
          quantity?: number
          quote_id?: string
          recommended_price?: number
          tax_percent?: number
          unit_weight_grams?: number
        }
        Relationships: [
          {
            foreignKeyName: "quote_items_machine_id_fkey"
            columns: ["machine_id"]
            isOneToOne: false
            referencedRelation: "machines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_items_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          client_id: string | null
          client_name: string
          code: string
          created_at: string
          discount_percent: number
          final_price: number
          id: string
          manual_price: number | null
          notes: string
          recommended_price: number
          status: string
          total_cost: number
          total_profit: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          client_name: string
          code?: string
          created_at?: string
          discount_percent?: number
          final_price?: number
          id?: string
          manual_price?: number | null
          notes?: string
          recommended_price?: number
          status?: string
          total_cost?: number
          total_profit?: number
          updated_at?: string
        }
        Update: {
          client_id?: string | null
          client_name?: string
          code?: string
          created_at?: string
          discount_percent?: number
          final_price?: number
          id?: string
          manual_price?: number | null
          notes?: string
          recommended_price?: number
          status?: string
          total_cost?: number
          total_profit?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
