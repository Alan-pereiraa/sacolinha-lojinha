export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      bags: {
        Row: {
          closed_at: string | null;
          commission_rate: number;
          created_at: string;
          id: string;
          name: string;
          received_on: string;
          return_by: string;
          status: string;
          store_id: string;
          supplier_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          closed_at?: string | null;
          commission_rate?: number;
          created_at?: string;
          id?: string;
          name: string;
          received_on?: string;
          return_by: string;
          status?: string;
          store_id: string;
          supplier_id?: string | null;
        };
        Update: {
          closed_at?: string | null;
          commission_rate?: number;
          created_at?: string;
          id?: string;
          name?: string;
          received_on?: string;
          return_by?: string;
          status?: string;
          store_id?: string;
          supplier_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "bags_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bags_supplier_id_fkey";
            columns: ["supplier_id"];
            isOneToOne: false;
            referencedRelation: "suppliers";
            referencedColumns: ["id"];
          },
        ];
      };
      installments: {
        Row: {
          amount: number;
          created_at: string;
          due_on: string;
          id: string;
          installment_count: number;
          last_reminder_on: string | null;
          number: number;
          overdue_reminder_count: number;
          paid_at: string | null;
          reminder_count: number;
          sale_id: string;
          store_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount: number;
          created_at?: string;
          due_on: string;
          id?: string;
          installment_count: number;
          last_reminder_on?: string | null;
          number: number;
          overdue_reminder_count?: number;
          paid_at?: string | null;
          reminder_count?: number;
          sale_id: string;
          store_id: string;
        };
        Update: {
          amount?: number;
          created_at?: string;
          due_on?: string;
          id?: string;
          installment_count?: number;
          last_reminder_on?: string | null;
          number?: number;
          overdue_reminder_count?: number;
          paid_at?: string | null;
          reminder_count?: number;
          sale_id?: string;
          store_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "installments_sale_id_fkey";
            columns: ["sale_id"];
            isOneToOne: false;
            referencedRelation: "sales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "installments_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      products: {
        Row: {
          bag_id: string | null;
          broadcast_at: string | null;
          category: string;
          color: string | null;
          created_at: string;
          description: string | null;
          id: string;
          name: string;
          photos: string[];
          price: number;
          store_id: string;
          visible: boolean;
        };
        ComputedFields: never;
        Insert: {
          bag_id?: string | null;
          broadcast_at?: string | null;
          category?: string;
          color?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          name: string;
          photos?: string[];
          price: number;
          store_id: string;
          visible?: boolean;
        };
        Update: {
          bag_id?: string | null;
          broadcast_at?: string | null;
          category?: string;
          color?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          name?: string;
          photos?: string[];
          price?: number;
          store_id?: string;
          visible?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "products_bag_id_fkey";
            columns: ["bag_id"];
            isOneToOne: false;
            referencedRelation: "bags";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      sale_items: {
        Row: {
          bag_id: string | null;
          commission: number;
          id: string;
          price: number;
          product_name: string;
          quantity: number;
          sale_id: string;
          size: string;
          variant_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          bag_id?: string | null;
          commission?: number;
          id?: string;
          price: number;
          product_name: string;
          quantity?: number;
          sale_id: string;
          size: string;
          variant_id?: string | null;
        };
        Update: {
          bag_id?: string | null;
          commission?: number;
          id?: string;
          price?: number;
          product_name?: string;
          quantity?: number;
          sale_id?: string;
          size?: string;
          variant_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "sale_items_bag_id_fkey";
            columns: ["bag_id"];
            isOneToOne: false;
            referencedRelation: "bags";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_items_sale_id_fkey";
            columns: ["sale_id"];
            isOneToOne: false;
            referencedRelation: "sales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sale_items_variant_id_fkey";
            columns: ["variant_id"];
            isOneToOne: false;
            referencedRelation: "variants";
            referencedColumns: ["id"];
          },
        ];
      };
      sales: {
        Row: {
          auto_reminders: boolean;
          bag_id: string | null;
          commission: number;
          created_at: string;
          customer_name: string | null;
          customer_whatsapp: string | null;
          id: string;
          installment_count: number;
          paid: boolean;
          payment_method: string;
          store_id: string;
          total: number;
        };
        ComputedFields: never;
        Insert: {
          auto_reminders?: boolean;
          bag_id?: string | null;
          commission: number;
          created_at?: string;
          customer_name?: string | null;
          customer_whatsapp?: string | null;
          id?: string;
          installment_count?: number;
          paid?: boolean;
          payment_method: string;
          store_id: string;
          total: number;
        };
        Update: {
          auto_reminders?: boolean;
          bag_id?: string | null;
          commission?: number;
          created_at?: string;
          customer_name?: string | null;
          customer_whatsapp?: string | null;
          id?: string;
          installment_count?: number;
          paid?: boolean;
          payment_method?: string;
          store_id?: string;
          total?: number;
        };
        Relationships: [
          {
            foreignKeyName: "sales_bag_id_fkey";
            columns: ["bag_id"];
            isOneToOne: false;
            referencedRelation: "bags";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "sales_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      stores: {
        Row: {
          about_text: string | null;
          about_title: string | null;
          announcement: string | null;
          categories: string[] | null;
          city: string | null;
          contact_text: string | null;
          cover_url: string | null;
          created_at: string;
          custom_color: string | null;
          font: string;
          hero_button: string | null;
          hero_label: string | null;
          hero_text: string | null;
          hero_title: string | null;
          id: string;
          instagram: string | null;
          logo_url: string | null;
          name: string;
          new_arrivals_title: string | null;
          owner_id: string;
          perks: Json | null;
          photo_shape: string;
          pix_key: string | null;
          reminder_days_before: number;
          reminder_max_overdue: number;
          reminder_message: string | null;
          reminder_repeat_days: number;
          reminders_enabled: boolean;
          sections: NonNullable<Json>;
          segment: string;
          slug: string;
          theme: string;
          tiktok: string | null;
          whatsapp: string | null;
          whatsapp_group_id: string | null;
          whatsapp_group_name: string | null;
          whatsapp_instance: string | null;
        };
        ComputedFields: never;
        Insert: {
          about_text?: string | null;
          about_title?: string | null;
          announcement?: string | null;
          categories?: string[] | null;
          city?: string | null;
          contact_text?: string | null;
          cover_url?: string | null;
          created_at?: string;
          custom_color?: string | null;
          font?: string;
          hero_button?: string | null;
          hero_label?: string | null;
          hero_text?: string | null;
          hero_title?: string | null;
          id?: string;
          instagram?: string | null;
          logo_url?: string | null;
          name: string;
          new_arrivals_title?: string | null;
          owner_id: string;
          perks?: Json | null;
          photo_shape?: string;
          pix_key?: string | null;
          reminder_days_before?: number;
          reminder_max_overdue?: number;
          reminder_message?: string | null;
          reminder_repeat_days?: number;
          reminders_enabled?: boolean;
          sections?: NonNullable<Json>;
          segment?: string;
          slug: string;
          theme?: string;
          tiktok?: string | null;
          whatsapp?: string | null;
          whatsapp_group_id?: string | null;
          whatsapp_group_name?: string | null;
          whatsapp_instance?: string | null;
        };
        Update: {
          about_text?: string | null;
          about_title?: string | null;
          announcement?: string | null;
          categories?: string[] | null;
          city?: string | null;
          contact_text?: string | null;
          cover_url?: string | null;
          created_at?: string;
          custom_color?: string | null;
          font?: string;
          hero_button?: string | null;
          hero_label?: string | null;
          hero_text?: string | null;
          hero_title?: string | null;
          id?: string;
          instagram?: string | null;
          logo_url?: string | null;
          name?: string;
          new_arrivals_title?: string | null;
          owner_id?: string;
          perks?: Json | null;
          photo_shape?: string;
          pix_key?: string | null;
          reminder_days_before?: number;
          reminder_max_overdue?: number;
          reminder_message?: string | null;
          reminder_repeat_days?: number;
          reminders_enabled?: boolean;
          sections?: NonNullable<Json>;
          segment?: string;
          slug?: string;
          theme?: string;
          tiktok?: string | null;
          whatsapp?: string | null;
          whatsapp_group_id?: string | null;
          whatsapp_group_name?: string | null;
          whatsapp_instance?: string | null;
        };
        Relationships: [];
      };
      suppliers: {
        Row: {
          commission_rate: number;
          created_at: string;
          default_term_days: number;
          id: string;
          name: string;
          store_id: string;
        };
        ComputedFields: never;
        Insert: {
          commission_rate?: number;
          created_at?: string;
          default_term_days?: number;
          id?: string;
          name: string;
          store_id: string;
        };
        Update: {
          commission_rate?: number;
          created_at?: string;
          default_term_days?: number;
          id?: string;
          name?: string;
          store_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "suppliers_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      variants: {
        Row: {
          barcode: string | null;
          id: string;
          product_id: string;
          size: string;
          sold_count: number;
          stock: number;
          store_id: string;
        };
        ComputedFields: never;
        Insert: {
          barcode?: string | null;
          id?: string;
          product_id: string;
          size?: string;
          sold_count?: number;
          stock?: number;
          store_id: string;
        };
        Update: {
          barcode?: string | null;
          id?: string;
          product_id?: string;
          size?: string;
          sold_count?: number;
          stock?: number;
          store_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "variants_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "variants_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      due_reminders: {
        Args: { p_secret: string };
        Returns: {
          amount: number;
          customer_name: string;
          customer_whatsapp: string;
          due_on: string;
          installment_count: number;
          installment_id: string;
          kind: string;
          message_template: string;
          number: number;
          pix_key: string;
          store_name: string;
          store_slug: string;
          whatsapp_instance: string;
        }[];
      };
      finalize_sale: {
        Args: {
          p_auto_reminders?: boolean;
          p_customer_name?: string;
          p_customer_whatsapp?: string;
          p_due_by_bag_return?: boolean;
          p_first_due_on?: string;
          p_installment_count?: number;
          p_items: Json;
          p_payment_method: string;
        };
        Returns: string;
      };
      is_slug_available: { Args: { p_slug: string }; Returns: boolean };
      my_store_id: { Args: Record<PropertyKey, never>; Returns: string };
      record_reminder: {
        Args: { p_installment: string; p_kind: string; p_secret: string };
        Returns: undefined;
      };
      today_brazil: { Args: Record<PropertyKey, never>; Returns: string };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
