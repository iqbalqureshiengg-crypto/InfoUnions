
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "admin_users": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string | null,"id": string,"is_active": boolean,"role": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name"?: string | null,"id": string,"is_active"?: boolean,"role"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string | null,"id"?: string,"is_active"?: boolean,"role"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"article_categories": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"name": string,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"name": string,"slug": string,"sort_order"?: number
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"name"?: string,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"articles": {
                  Row: {
                    "author_name": string,"category_id": string | null,"content": string,"created_at": string,"created_by": string | null,"excerpt": string | null,"featured_image_alt": string | null,"featured_image_url": string | null,"id": string,"is_featured": boolean,"is_sample": boolean,"is_trending": boolean,"published_at": string | null,"reading_minutes": number,"seo_description": string | null,"seo_title": string | null,"slug": string,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_name"?: string,"category_id"?: string | null,"content"?: string,"created_at"?: string,"created_by"?: string | null,"excerpt"?: string | null,"featured_image_alt"?: string | null,"featured_image_url"?: string | null,"id"?: string,"is_featured"?: boolean,"is_sample"?: boolean,"is_trending"?: boolean,"published_at"?: string | null,"reading_minutes"?: number,"seo_description"?: string | null,"seo_title"?: string | null,"slug": string,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "author_name"?: string,"category_id"?: string | null,"content"?: string,"created_at"?: string,"created_by"?: string | null,"excerpt"?: string | null,"featured_image_alt"?: string | null,"featured_image_url"?: string | null,"id"?: string,"is_featured"?: boolean,"is_sample"?: boolean,"is_trending"?: boolean,"published_at"?: string | null,"reading_minutes"?: number,"seo_description"?: string | null,"seo_title"?: string | null,"slug"?: string,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "articles_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "article_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "articles_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    }
                  ]
                },"community_applications": {
                  Row: {
                    "city": string | null,"company": string,"created_at": string,"designation": string,"email": string,"full_name": string,"id": string,"interests": (string)[],"leadership_role": string,"linkedin_url": string | null,"message": string | null,"phone": string | null,"review_notes": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"company": string,"created_at"?: string,"designation": string,"email": string,"full_name": string,"id"?: string,"interests"?: (string)[],"leadership_role": string,"linkedin_url"?: string | null,"message"?: string | null,"phone"?: string | null,"review_notes"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string
                  }
                  Update: {
                    "city"?: string | null,"company"?: string,"created_at"?: string,"designation"?: string,"email"?: string,"full_name"?: string,"id"?: string,"interests"?: (string)[],"leadership_role"?: string,"linkedin_url"?: string | null,"message"?: string | null,"phone"?: string | null,"review_notes"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "community_applications_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_messages": {
                  Row: {
                    "company": string | null,"created_at": string,"designation": string | null,"email": string,"full_name": string,"id": string,"kind": string,"message": string,"phone": string | null,"status": string,"subject": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company"?: string | null,"created_at"?: string,"designation"?: string | null,"email": string,"full_name": string,"id"?: string,"kind"?: string,"message": string,"phone"?: string | null,"status"?: string,"subject"?: string | null
                  }
                  Update: {
                    "company"?: string | null,"created_at"?: string,"designation"?: string | null,"email"?: string,"full_name"?: string,"id"?: string,"kind"?: string,"message"?: string,"phone"?: string | null,"status"?: string,"subject"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"event_registrations": {
                  Row: {
                    "company": string,"confirmation_email_sent": boolean,"created_at": string,"designation": string,"email": string,"event_id": string,"full_name": string,"id": string,"phone": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company": string,"confirmation_email_sent"?: boolean,"created_at"?: string,"designation": string,"email": string,"event_id": string,"full_name": string,"id"?: string,"phone": string,"status"?: string
                  }
                  Update: {
                    "company"?: string,"confirmation_email_sent"?: boolean,"created_at"?: string,"designation"?: string,"email"?: string,"event_id"?: string,"full_name"?: string,"id"?: string,"phone"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_registrations_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "agenda": NonNullable<Json>,"banner_url": string | null,"capacity": number | null,"city": string | null,"contact_email": string | null,"contact_phone": string | null,"created_at": string,"description": string,"ends_at": string | null,"event_type": string,"format": string,"id": string,"is_featured": boolean,"is_sample": boolean,"registration_open": boolean,"slug": string,"speakers": NonNullable<Json>,"starts_at": string,"status": string,"summary": string | null,"timezone": string,"title": string,"updated_at": string,"venue": string | null,"venue_address": string | null,"virtual_link_note": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "agenda"?: NonNullable<Json>,"banner_url"?: string | null,"capacity"?: number | null,"city"?: string | null,"contact_email"?: string | null,"contact_phone"?: string | null,"created_at"?: string,"description"?: string,"ends_at"?: string | null,"event_type": string,"format"?: string,"id"?: string,"is_featured"?: boolean,"is_sample"?: boolean,"registration_open"?: boolean,"slug": string,"speakers"?: NonNullable<Json>,"starts_at": string,"status"?: string,"summary"?: string | null,"timezone"?: string,"title": string,"updated_at"?: string,"venue"?: string | null,"venue_address"?: string | null,"virtual_link_note"?: string | null
                  }
                  Update: {
                    "agenda"?: NonNullable<Json>,"banner_url"?: string | null,"capacity"?: number | null,"city"?: string | null,"contact_email"?: string | null,"contact_phone"?: string | null,"created_at"?: string,"description"?: string,"ends_at"?: string | null,"event_type"?: string,"format"?: string,"id"?: string,"is_featured"?: boolean,"is_sample"?: boolean,"registration_open"?: boolean,"slug"?: string,"speakers"?: NonNullable<Json>,"starts_at"?: string,"status"?: string,"summary"?: string | null,"timezone"?: string,"title"?: string,"updated_at"?: string,"venue"?: string | null,"venue_address"?: string | null,"virtual_link_note"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"inquiry_events": {
                  Row: {
                    "actor_id": string | null,"actor_name": string | null,"created_at": string,"details": NonNullable<Json>,"event_type": string,"id": string,"inquiry_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"actor_name"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"event_type": string,"id"?: string,"inquiry_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"actor_name"?: string | null,"created_at"?: string,"details"?: NonNullable<Json>,"event_type"?: string,"id"?: string,"inquiry_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inquiry_events_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiry_events_inquiry_id_fkey"
      columns: ["inquiry_id"]
isOneToOne: false
      referencedRelation: "vendor_inquiries"
      referencedColumns: ["id"]
    }
                  ]
                },"inquiry_notes": {
                  Row: {
                    "author_id": string | null,"author_name": string | null,"body": string,"created_at": string,"id": string,"inquiry_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"author_name"?: string | null,"body": string,"created_at"?: string,"id"?: string,"inquiry_id": string
                  }
                  Update: {
                    "author_id"?: string | null,"author_name"?: string | null,"body"?: string,"created_at"?: string,"id"?: string,"inquiry_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "inquiry_notes_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "inquiry_notes_inquiry_id_fkey"
      columns: ["inquiry_id"]
isOneToOne: false
      referencedRelation: "vendor_inquiries"
      referencedColumns: ["id"]
    }
                  ]
                },"newsletter_subscribers": {
                  Row: {
                    "created_at": string,"email": string,"id": string,"source": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"id"?: string,"source"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"id"?: string,"source"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rate_limit_events": {
                  Row: {
                    "created_at": string,"id": number,"key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: number,"key": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: number,"key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"site_settings": {
                  Row: {
                    "key": string,"updated_at": string,"updated_by": string | null,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"updated_at"?: string,"updated_by"?: string | null,"value"?: NonNullable<Json>
                  }
                  Update: {
                    "key"?: string,"updated_at"?: string,"updated_by"?: string | null,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "site_settings_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    }
                  ]
                },"vendor_categories": {
                  Row: {
                    "created_at": string,"description": string | null,"groups": (string)[],"id": string,"is_active": boolean,"name": string,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"groups"?: (string)[],"id"?: string,"is_active"?: boolean,"name": string,"slug": string,"sort_order"?: number
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"groups"?: (string)[],"id"?: string,"is_active"?: boolean,"name"?: string,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"vendor_category_links": {
                  Row: {
                    "category_id": string,"vendor_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": string,"vendor_id": string
                  }
                  Update: {
                    "category_id"?: string,"vendor_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vendor_category_links_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "vendor_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vendor_category_links_vendor_id_fkey"
      columns: ["vendor_id"]
isOneToOne: false
      referencedRelation: "vendors"
      referencedColumns: ["id"]
    }
                  ]
                },"vendor_inquiries": {
                  Row: {
                    "admin_notification_sent": boolean,"assigned_to": string | null,"budget": string | null,"buyer_company": string,"buyer_confirmation_sent": boolean,"buyer_designation": string,"buyer_email": string,"buyer_name": string,"buyer_phone": string,"category_id": string | null,"consent_at": string,"consent_given": boolean,"created_at": string,"forwarded_at": string | null,"forwarded_by": string | null,"forwarded_to_email": string | null,"id": string,"reference": string,"requirement": string,"solution_required": string,"status": string,"timeline": string | null,"updated_at": string,"vendor_id": string | null,"vendor_name_snapshot": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_notification_sent"?: boolean,"assigned_to"?: string | null,"budget"?: string | null,"buyer_company": string,"buyer_confirmation_sent"?: boolean,"buyer_designation": string,"buyer_email": string,"buyer_name": string,"buyer_phone": string,"category_id"?: string | null,"consent_at"?: string,"consent_given": boolean,"created_at"?: string,"forwarded_at"?: string | null,"forwarded_by"?: string | null,"forwarded_to_email"?: string | null,"id"?: string,"reference"?: string,"requirement": string,"solution_required": string,"status"?: string,"timeline"?: string | null,"updated_at"?: string,"vendor_id"?: string | null,"vendor_name_snapshot": string
                  }
                  Update: {
                    "admin_notification_sent"?: boolean,"assigned_to"?: string | null,"budget"?: string | null,"buyer_company"?: string,"buyer_confirmation_sent"?: boolean,"buyer_designation"?: string,"buyer_email"?: string,"buyer_name"?: string,"buyer_phone"?: string,"category_id"?: string | null,"consent_at"?: string,"consent_given"?: boolean,"created_at"?: string,"forwarded_at"?: string | null,"forwarded_by"?: string | null,"forwarded_to_email"?: string | null,"id"?: string,"reference"?: string,"requirement"?: string,"solution_required"?: string,"status"?: string,"timeline"?: string | null,"updated_at"?: string,"vendor_id"?: string | null,"vendor_name_snapshot"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vendor_inquiries_assigned_to_fkey"
      columns: ["assigned_to"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vendor_inquiries_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "vendor_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vendor_inquiries_forwarded_by_fkey"
      columns: ["forwarded_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vendor_inquiries_vendor_id_fkey"
      columns: ["vendor_id"]
isOneToOne: false
      referencedRelation: "vendors"
      referencedColumns: ["id"]
    }
                  ]
                },"vendor_private": {
                  Row: {
                    "business_email": string | null,"contact_designation": string | null,"contact_person": string | null,"contact_phone": string | null,"internal_notes": string | null,"updated_at": string,"vendor_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_email"?: string | null,"contact_designation"?: string | null,"contact_person"?: string | null,"contact_phone"?: string | null,"internal_notes"?: string | null,"updated_at"?: string,"vendor_id": string
                  }
                  Update: {
                    "business_email"?: string | null,"contact_designation"?: string | null,"contact_person"?: string | null,"contact_phone"?: string | null,"internal_notes"?: string | null,"updated_at"?: string,"vendor_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vendor_private_vendor_id_fkey"
      columns: ["vendor_id"]
isOneToOne: true
      referencedRelation: "vendors"
      referencedColumns: ["id"]
    }
                  ]
                },"vendor_solutions": {
                  Row: {
                    "category_id": string | null,"created_at": string,"description": string | null,"id": string,"name": string,"sort_order": number,"vendor_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"name": string,"sort_order"?: number,"vendor_id": string
                  }
                  Update: {
                    "category_id"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"name"?: string,"sort_order"?: number,"vendor_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vendor_solutions_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "vendor_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vendor_solutions_vendor_id_fkey"
      columns: ["vendor_id"]
isOneToOne: false
      referencedRelation: "vendors"
      referencedColumns: ["id"]
    }
                  ]
                },"vendor_submissions": {
                  Row: {
                    "business_email": string,"category_ids": (string)[],"company_name": string,"confirmation_email_sent": boolean,"contact_person": string,"created_at": string,"description": string,"designation": string,"headquarters": string,"id": string,"logo_path": string | null,"phone": string,"review_notes": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"solutions_offered": string,"status": string,"vendor_id": string | null,"website": string
                  }
                  ComputedFields: never
                  Insert: {
                    "business_email": string,"category_ids"?: (string)[],"company_name": string,"confirmation_email_sent"?: boolean,"contact_person": string,"created_at"?: string,"description": string,"designation": string,"headquarters": string,"id"?: string,"logo_path"?: string | null,"phone": string,"review_notes"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"solutions_offered": string,"status"?: string,"vendor_id"?: string | null,"website": string
                  }
                  Update: {
                    "business_email"?: string,"category_ids"?: (string)[],"company_name"?: string,"confirmation_email_sent"?: boolean,"contact_person"?: string,"created_at"?: string,"description"?: string,"designation"?: string,"headquarters"?: string,"id"?: string,"logo_path"?: string | null,"phone"?: string,"review_notes"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"solutions_offered"?: string,"status"?: string,"vendor_id"?: string | null,"website"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vendor_submissions_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vendor_submissions_vendor_id_fkey"
      columns: ["vendor_id"]
isOneToOne: false
      referencedRelation: "vendors"
      referencedColumns: ["id"]
    }
                  ]
                },"vendors": {
                  Row: {
                    "about": string | null,"approved_at": string | null,"city": string | null,"country": string | null,"created_at": string,"headquarters": string | null,"id": string,"is_sample": boolean,"logo_url": string | null,"name": string,"overview": string | null,"public_email": string | null,"public_phone": string | null,"short_description": string | null,"slug": string,"status": string,"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "about"?: string | null,"approved_at"?: string | null,"city"?: string | null,"country"?: string | null,"created_at"?: string,"headquarters"?: string | null,"id"?: string,"is_sample"?: boolean,"logo_url"?: string | null,"name": string,"overview"?: string | null,"public_email"?: string | null,"public_phone"?: string | null,"short_description"?: string | null,"slug": string,"status"?: string,"updated_at"?: string,"website"?: string | null
                  }
                  Update: {
                    "about"?: string | null,"approved_at"?: string | null,"city"?: string | null,"country"?: string | null,"created_at"?: string,"headquarters"?: string | null,"id"?: string,"is_sample"?: boolean,"logo_url"?: string | null,"name"?: string,"overview"?: string | null,"public_email"?: string | null,"public_phone"?: string | null,"short_description"?: string | null,"slug"?: string,"status"?: string,"updated_at"?: string,"website"?: string | null
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "check_rate_limit":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"current_admin_role":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"has_admin_role":
{ Args: { "allowed": (string)[] }; Returns: boolean
                           },
"search_vendors":
{ Args: { "p_category_slug"?: string,"p_limit"?: number,"p_location"?: string,"p_offset"?: number,"p_query"?: string,"p_sort"?: string }; Returns: {
              "total_count": number,"vendor_id": string
            }[]
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
