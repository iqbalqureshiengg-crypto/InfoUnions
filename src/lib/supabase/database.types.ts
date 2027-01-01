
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
                },"consent_records": {
                  Row: {
                    "created_at": string,"email": string | null,"granted": boolean,"id": string,"member_id": string | null,"notice": string,"purpose": string,"recorded_by": string | null,"reference": string | null,"source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"granted": boolean,"id"?: string,"member_id"?: string | null,"notice": string,"purpose": string,"recorded_by"?: string | null,"reference"?: string | null,"source": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"granted"?: boolean,"id"?: string,"member_id"?: string | null,"notice"?: string,"purpose"?: string,"recorded_by"?: string | null,"reference"?: string | null,"source"?: string
                  }
                  Relationships: [
                    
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
                },"enquiry_rewards": {
                  Row: {
                    "created_at": string,"decided_at": string | null,"decided_by": string | null,"dispute_reason": string | null,"disputed_at": string | null,"eligible": boolean,"inquiry_id": string,"member_id": string,"outcome": string | null,"rejection_reason": string | null,"released_at": string | null,"resolution_note": string | null,"resolved_at": string | null,"resolved_by": string | null,"status": string,"transaction_id": string | null,"updated_at": string,"vendor_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"dispute_reason"?: string | null,"disputed_at"?: string | null,"eligible": boolean,"inquiry_id": string,"member_id": string,"outcome"?: string | null,"rejection_reason"?: string | null,"released_at"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string,"transaction_id"?: string | null,"updated_at"?: string,"vendor_id": string
                  }
                  Update: {
                    "created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"dispute_reason"?: string | null,"disputed_at"?: string | null,"eligible"?: boolean,"inquiry_id"?: string,"member_id"?: string,"outcome"?: string | null,"rejection_reason"?: string | null,"released_at"?: string | null,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"status"?: string,"transaction_id"?: string | null,"updated_at"?: string,"vendor_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "enquiry_rewards_inquiry_id_fkey"
      columns: ["inquiry_id"]
isOneToOne: true
      referencedRelation: "vendor_inquiries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiry_rewards_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiry_rewards_transaction_id_fkey"
      columns: ["transaction_id"]
isOneToOne: false
      referencedRelation: "reward_transactions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enquiry_rewards_vendor_id_fkey"
      columns: ["vendor_id"]
isOneToOne: false
      referencedRelation: "vendors"
      referencedColumns: ["id"]
    }
                  ]
                },"event_attendance": {
                  Row: {
                    "decided_at": string | null,"decided_by": string | null,"event_id": string,"id": string,"member_id": string | null,"method": string,"minutes_attended": number | null,"mode": string,"outcome": string | null,"recorded_at": string,"recorded_by": string | null,"registration_id": string,"status": string,"transaction_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "decided_at"?: string | null,"decided_by"?: string | null,"event_id": string,"id"?: string,"member_id"?: string | null,"method": string,"minutes_attended"?: number | null,"mode": string,"outcome"?: string | null,"recorded_at"?: string,"recorded_by"?: string | null,"registration_id": string,"status": string,"transaction_id"?: string | null
                  }
                  Update: {
                    "decided_at"?: string | null,"decided_by"?: string | null,"event_id"?: string,"id"?: string,"member_id"?: string | null,"method"?: string,"minutes_attended"?: number | null,"mode"?: string,"outcome"?: string | null,"recorded_at"?: string,"recorded_by"?: string | null,"registration_id"?: string,"status"?: string,"transaction_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_attendance_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_attendance_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_attendance_registration_id_fkey"
      columns: ["registration_id"]
isOneToOne: true
      referencedRelation: "event_registrations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_attendance_transaction_id_fkey"
      columns: ["transaction_id"]
isOneToOne: false
      referencedRelation: "reward_transactions"
      referencedColumns: ["id"]
    }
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
                },"event_reward_rules": {
                  Row: {
                    "audience_level": string,"campaign_id": string | null,"enabled": boolean,"event_id": string,"min_minutes": number | null,"points_override": number | null,"requires_approval": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "audience_level": string,"campaign_id"?: string | null,"enabled"?: boolean,"event_id": string,"min_minutes"?: number | null,"points_override"?: number | null,"requires_approval"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "audience_level"?: string,"campaign_id"?: string | null,"enabled"?: boolean,"event_id"?: string,"min_minutes"?: number | null,"points_override"?: number | null,"requires_approval"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_reward_rules_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "reward_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "event_reward_rules_event_id_fkey"
      columns: ["event_id"]
isOneToOne: true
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
                },"gift_fulfilments": {
                  Row: {
                    "address": string | null,"courier": string | null,"created_at": string,"gift_item_id": string,"id": string,"member_id": string,"phone": string | null,"quiz_winner_id": string | null,"recipient_name": string | null,"redemption_id": string | null,"status": string,"tracking_number": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"courier"?: string | null,"created_at"?: string,"gift_item_id": string,"id"?: string,"member_id": string,"phone"?: string | null,"quiz_winner_id"?: string | null,"recipient_name"?: string | null,"redemption_id"?: string | null,"status"?: string,"tracking_number"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"courier"?: string | null,"created_at"?: string,"gift_item_id"?: string,"id"?: string,"member_id"?: string,"phone"?: string | null,"quiz_winner_id"?: string | null,"recipient_name"?: string | null,"redemption_id"?: string | null,"status"?: string,"tracking_number"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "gift_fulfilments_gift_item_id_fkey"
      columns: ["gift_item_id"]
isOneToOne: false
      referencedRelation: "gift_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gift_fulfilments_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gift_fulfilments_quiz_winner_id_fkey"
      columns: ["quiz_winner_id"]
isOneToOne: true
      referencedRelation: "quiz_winners"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gift_fulfilments_redemption_id_fkey"
      columns: ["redemption_id"]
isOneToOne: true
      referencedRelation: "redemption_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"gift_items": {
                  Row: {
                    "campaign_id": string | null,"created_at": string,"description": string | null,"id": string,"image_url": string | null,"is_active": boolean,"name": string,"points_cost": number | null,"redeemable": boolean,"stock": number,"updated_at": string,"value_inr": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "campaign_id"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"image_url"?: string | null,"is_active"?: boolean,"name": string,"points_cost"?: number | null,"redeemable"?: boolean,"stock"?: number,"updated_at"?: string,"value_inr"?: number | null
                  }
                  Update: {
                    "campaign_id"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"image_url"?: string | null,"is_active"?: boolean,"name"?: string,"points_cost"?: number | null,"redeemable"?: boolean,"stock"?: number,"updated_at"?: string,"value_inr"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "gift_items_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "reward_campaigns"
      referencedColumns: ["id"]
    }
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
                },"job_applications": {
                  Row: {
                    "applying_for": string,"city": string | null,"created_at": string,"cv_path": string | null,"email": string,"full_name": string,"id": string,"linkedin_url": string | null,"message": string,"opening_id": string | null,"phone": string,"review_notes": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "applying_for": string,"city"?: string | null,"created_at"?: string,"cv_path"?: string | null,"email": string,"full_name": string,"id"?: string,"linkedin_url"?: string | null,"message": string,"opening_id"?: string | null,"phone": string,"review_notes"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string
                  }
                  Update: {
                    "applying_for"?: string,"city"?: string | null,"created_at"?: string,"cv_path"?: string | null,"email"?: string,"full_name"?: string,"id"?: string,"linkedin_url"?: string | null,"message"?: string,"opening_id"?: string | null,"phone"?: string,"review_notes"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "job_applications_opening_id_fkey"
      columns: ["opening_id"]
isOneToOne: false
      referencedRelation: "job_openings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "job_applications_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "admin_users"
      referencedColumns: ["id"]
    }
                  ]
                },"job_openings": {
                  Row: {
                    "created_at": string,"description": string,"employment_type": string | null,"id": string,"is_open": boolean,"location": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description": string,"employment_type"?: string | null,"id"?: string,"is_open"?: boolean,"location"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"employment_type"?: string | null,"id"?: string,"is_open"?: boolean,"location"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"member_badges": {
                  Row: {
                    "awarded_at": string,"badge_key": string,"member_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "awarded_at"?: string,"badge_key": string,"member_id": string
                  }
                  Update: {
                    "awarded_at"?: string,"badge_key"?: string,"member_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "member_badges_badge_key_fkey"
      columns: ["badge_key"]
isOneToOne: false
      referencedRelation: "reward_badges"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "member_badges_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"member_change_requests": {
                  Row: {
                    "company": string | null,"created_at": string,"decided_at": string | null,"decided_by": string | null,"decision_note": string | null,"designation": string | null,"email": string | null,"expires_at": string | null,"id": string,"kind": string,"linkedin_url": string | null,"member_id": string,"note": string | null,"previous_company": string | null,"status": string,"token_hash": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "company"?: string | null,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"designation"?: string | null,"email"?: string | null,"expires_at"?: string | null,"id"?: string,"kind": string,"linkedin_url"?: string | null,"member_id": string,"note"?: string | null,"previous_company"?: string | null,"status"?: string,"token_hash"?: string | null
                  }
                  Update: {
                    "company"?: string | null,"created_at"?: string,"decided_at"?: string | null,"decided_by"?: string | null,"decision_note"?: string | null,"designation"?: string | null,"email"?: string | null,"expires_at"?: string | null,"id"?: string,"kind"?: string,"linkedin_url"?: string | null,"member_id"?: string,"note"?: string | null,"previous_company"?: string | null,"status"?: string,"token_hash"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "member_change_requests_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"member_emails": {
                  Row: {
                    "email": string,"id": string,"member_id": string,"owned_from": string | null,"owned_until": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "email": string,"id"?: string,"member_id": string,"owned_from"?: string | null,"owned_until"?: string | null
                  }
                  Update: {
                    "email"?: string,"id"?: string,"member_id"?: string,"owned_from"?: string | null,"owned_until"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "member_emails_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"member_wallets": {
                  Row: {
                    "available": number,"deducted": number,"earned": number,"expired": number,"member_id": string,"redeemed": number,"reversed": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "available"?: number,"deducted"?: number,"earned"?: number,"expired"?: number,"member_id": string,"redeemed"?: number,"reversed"?: number,"updated_at"?: string
                  }
                  Update: {
                    "available"?: number,"deducted"?: number,"earned"?: number,"expired"?: number,"member_id"?: string,"redeemed"?: number,"reversed"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "member_wallets_member_id_fkey"
      columns: ["member_id"]
isOneToOne: true
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"members": {
                  Row: {
                    "approved_at": string | null,"approved_by": string | null,"city": string | null,"company": string | null,"company_check_sent_at": string | null,"company_confirmed_at": string,"company_size": number | null,"created_at": string,"deleted_at": string | null,"deleted_email_hash": string | null,"deleted_other_hashes": (string)[] | null,"designation": string | null,"email": string,"email_verified_at": string | null,"full_name": string,"gender": string | null,"id": string,"industry": string | null,"leaderboard_visibility": string,"leadership_role": string | null,"linkedin_url": string | null,"marketing_consent": boolean | null,"marketing_consent_at": string | null,"personal_email": string | null,"phone": string | null,"referral_code": string,"signup_ip_hash": string | null,"status": string,"terms_accepted_at": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string | null,"approved_by"?: string | null,"city"?: string | null,"company"?: string | null,"company_check_sent_at"?: string | null,"company_confirmed_at"?: string,"company_size"?: number | null,"created_at"?: string,"deleted_at"?: string | null,"deleted_email_hash"?: string | null,"deleted_other_hashes"?: (string)[] | null,"designation"?: string | null,"email": string,"email_verified_at"?: string | null,"full_name": string,"gender"?: string | null,"id": string,"industry"?: string | null,"leaderboard_visibility"?: string,"leadership_role"?: string | null,"linkedin_url"?: string | null,"marketing_consent"?: boolean | null,"marketing_consent_at"?: string | null,"personal_email"?: string | null,"phone"?: string | null,"referral_code"?: string,"signup_ip_hash"?: string | null,"status"?: string,"terms_accepted_at"?: string,"updated_at"?: string
                  }
                  Update: {
                    "approved_at"?: string | null,"approved_by"?: string | null,"city"?: string | null,"company"?: string | null,"company_check_sent_at"?: string | null,"company_confirmed_at"?: string,"company_size"?: number | null,"created_at"?: string,"deleted_at"?: string | null,"deleted_email_hash"?: string | null,"deleted_other_hashes"?: (string)[] | null,"designation"?: string | null,"email"?: string,"email_verified_at"?: string | null,"full_name"?: string,"gender"?: string | null,"id"?: string,"industry"?: string | null,"leaderboard_visibility"?: string,"leadership_role"?: string | null,"linkedin_url"?: string | null,"marketing_consent"?: boolean | null,"marketing_consent_at"?: string | null,"personal_email"?: string | null,"phone"?: string | null,"referral_code"?: string,"signup_ip_hash"?: string | null,"status"?: string,"terms_accepted_at"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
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
                },"quiz_attempts": {
                  Row: {
                    "answers": Json | null,"duration_ms": number | null,"id": string,"member_id": string,"quiz_id": string,"score": number | null,"started_at": string,"submitted_at": string | null,"timed_out": boolean,"total": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "answers"?: Json | null,"duration_ms"?: number | null,"id"?: string,"member_id": string,"quiz_id": string,"score"?: number | null,"started_at"?: string,"submitted_at"?: string | null,"timed_out"?: boolean,"total"?: number | null
                  }
                  Update: {
                    "answers"?: Json | null,"duration_ms"?: number | null,"id"?: string,"member_id"?: string,"quiz_id"?: string,"score"?: number | null,"started_at"?: string,"submitted_at"?: string | null,"timed_out"?: boolean,"total"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "quiz_attempts_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quiz_attempts_quiz_id_fkey"
      columns: ["quiz_id"]
isOneToOne: false
      referencedRelation: "quizzes"
      referencedColumns: ["id"]
    }
                  ]
                },"quiz_questions": {
                  Row: {
                    "correct_index": number,"explanation": string | null,"id": string,"options": (string)[],"position": number,"question": string,"quiz_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "correct_index": number,"explanation"?: string | null,"id"?: string,"options": (string)[],"position": number,"question": string,"quiz_id": string
                  }
                  Update: {
                    "correct_index"?: number,"explanation"?: string | null,"id"?: string,"options"?: (string)[],"position"?: number,"question"?: string,"quiz_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "quiz_questions_quiz_id_fkey"
      columns: ["quiz_id"]
isOneToOne: false
      referencedRelation: "quizzes"
      referencedColumns: ["id"]
    }
                  ]
                },"quiz_winners": {
                  Row: {
                    "created_at": string,"id": string,"member_id": string,"outcome": string | null,"quiz_id": string,"rank": number,"transaction_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"member_id": string,"outcome"?: string | null,"quiz_id": string,"rank": number,"transaction_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"member_id"?: string,"outcome"?: string | null,"quiz_id"?: string,"rank"?: number,"transaction_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "quiz_winners_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quiz_winners_quiz_id_fkey"
      columns: ["quiz_id"]
isOneToOne: false
      referencedRelation: "quizzes"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quiz_winners_transaction_id_fkey"
      columns: ["transaction_id"]
isOneToOne: false
      referencedRelation: "reward_transactions"
      referencedColumns: ["id"]
    }
                  ]
                },"quizzes": {
                  Row: {
                    "announced_at": string | null,"campaign_id": string | null,"closes_at": string,"created_at": string,"description": string | null,"gift_item_id": string | null,"id": string,"kind": string,"min_score_percent": number,"opens_at": string,"prize_details": string | null,"status": string,"tie_breaker": string,"time_limit_seconds": number | null,"title": string,"updated_at": string,"winner_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "announced_at"?: string | null,"campaign_id"?: string | null,"closes_at": string,"created_at"?: string,"description"?: string | null,"gift_item_id"?: string | null,"id"?: string,"kind"?: string,"min_score_percent"?: number,"opens_at": string,"prize_details"?: string | null,"status"?: string,"tie_breaker"?: string,"time_limit_seconds"?: number | null,"title": string,"updated_at"?: string,"winner_count"?: number
                  }
                  Update: {
                    "announced_at"?: string | null,"campaign_id"?: string | null,"closes_at"?: string,"created_at"?: string,"description"?: string | null,"gift_item_id"?: string | null,"id"?: string,"kind"?: string,"min_score_percent"?: number,"opens_at"?: string,"prize_details"?: string | null,"status"?: string,"tie_breaker"?: string,"time_limit_seconds"?: number | null,"title"?: string,"updated_at"?: string,"winner_count"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "quizzes_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "reward_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "quizzes_gift_item_id_fkey"
      columns: ["gift_item_id"]
isOneToOne: false
      referencedRelation: "gift_items"
      referencedColumns: ["id"]
    }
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
                },"redemption_options": {
                  Row: {
                    "description": string,"enabled": boolean,"key": string,"label": string,"min_points": number,"points_step": number,"rate_is_final": boolean,"rupees_per_point": number,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string,"enabled"?: boolean,"key": string,"label": string,"min_points"?: number,"points_step"?: number,"rate_is_final"?: boolean,"rupees_per_point"?: number,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "description"?: string,"enabled"?: boolean,"key"?: string,"label"?: string,"min_points"?: number,"points_step"?: number,"rate_is_final"?: boolean,"rupees_per_point"?: number,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"redemption_payout_details": {
                  Row: {
                    "account_last4": string,"ciphertext": string,"created_at": string,"redemption_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_last4": string,"ciphertext": string,"created_at"?: string,"redemption_id": string
                  }
                  Update: {
                    "account_last4"?: string,"ciphertext"?: string,"created_at"?: string,"redemption_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "redemption_payout_details_redemption_id_fkey"
      columns: ["redemption_id"]
isOneToOne: true
      referencedRelation: "redemption_requests"
      referencedColumns: ["id"]
    }
                  ]
                },"redemption_requests": {
                  Row: {
                    "completed_at": string | null,"created_at": string,"gift_card_provider": string | null,"gift_item_id": string | null,"id": string,"member_id": string,"member_note": string | null,"option_key": string,"payee_name": string | null,"payout_reference": string | null,"points": number,"rate_was_final": boolean,"reference": string,"rejection_reason": string | null,"rupees_per_point": number,"staff_note": string | null,"status": string,"updated_at": string,"value_inr": number,"rewards_refund_redemption": undefined | null
                  }
                  ComputedFields: "rewards_refund_redemption"
                  Insert: {
                    "completed_at"?: string | null,"created_at"?: string,"gift_card_provider"?: string | null,"gift_item_id"?: string | null,"id"?: string,"member_id": string,"member_note"?: string | null,"option_key": string,"payee_name"?: string | null,"payout_reference"?: string | null,"points": number,"rate_was_final": boolean,"reference"?: string,"rejection_reason"?: string | null,"rupees_per_point": number,"staff_note"?: string | null,"status"?: string,"updated_at"?: string,"value_inr": number
                  }
                  Update: {
                    "completed_at"?: string | null,"created_at"?: string,"gift_card_provider"?: string | null,"gift_item_id"?: string | null,"id"?: string,"member_id"?: string,"member_note"?: string | null,"option_key"?: string,"payee_name"?: string | null,"payout_reference"?: string | null,"points"?: number,"rate_was_final"?: boolean,"reference"?: string,"rejection_reason"?: string | null,"rupees_per_point"?: number,"staff_note"?: string | null,"status"?: string,"updated_at"?: string,"value_inr"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "redemption_requests_gift_item_id_fkey"
      columns: ["gift_item_id"]
isOneToOne: false
      referencedRelation: "gift_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redemption_requests_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "redemption_requests_option_key_fkey"
      columns: ["option_key"]
isOneToOne: false
      referencedRelation: "redemption_options"
      referencedColumns: ["key"]
    }
                  ]
                },"referrals": {
                  Row: {
                    "created_at": string,"id": string,"outcome": string | null,"referred_id": string,"referrer_id": string,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": string,"transaction_id": string | null,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"outcome"?: string | null,"referred_id": string,"referrer_id": string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string,"transaction_id"?: string | null,"verified_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"outcome"?: string | null,"referred_id"?: string,"referrer_id"?: string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string,"transaction_id"?: string | null,"verified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "referrals_referred_id_fkey"
      columns: ["referred_id"]
isOneToOne: true
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "referrals_referrer_id_fkey"
      columns: ["referrer_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "referrals_transaction_id_fkey"
      columns: ["transaction_id"]
isOneToOne: false
      referencedRelation: "reward_transactions"
      referencedColumns: ["id"]
    }
                  ]
                },"reward_activities": {
                  Row: {
                    "daily_limit": number | null,"description": string,"enabled": boolean,"key": string,"label": string,"monthly_limit": number | null,"points": number,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "daily_limit"?: number | null,"description"?: string,"enabled"?: boolean,"key": string,"label": string,"monthly_limit"?: number | null,"points": number,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "daily_limit"?: number | null,"description"?: string,"enabled"?: boolean,"key"?: string,"label"?: string,"monthly_limit"?: number | null,"points"?: number,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reward_audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_type": string,"created_at": string,"details": NonNullable<Json>,"entity_id": string | null,"entity_type": string,"id": number,"member_id": string | null,"reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_type": string,"created_at"?: string,"details"?: NonNullable<Json>,"entity_id"?: string | null,"entity_type": string,"id"?: number,"member_id"?: string | null,"reason"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_type"?: string,"created_at"?: string,"details"?: NonNullable<Json>,"entity_id"?: string | null,"entity_type"?: string,"id"?: number,"member_id"?: string | null,"reason"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"reward_badges": {
                  Row: {
                    "description": string,"enabled": boolean,"key": string,"metric": string,"name": string,"sort_order": number,"threshold": number
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"enabled"?: boolean,"key": string,"metric": string,"name": string,"sort_order"?: number,"threshold": number
                  }
                  Update: {
                    "description"?: string,"enabled"?: boolean,"key"?: string,"metric"?: string,"name"?: string,"sort_order"?: number,"threshold"?: number
                  }
                  Relationships: [
                    
                  ]
                },"reward_campaigns": {
                  Row: {
                    "category": string,"created_at": string,"description": string | null,"ends_at": string,"id": string,"name": string,"points_budget": number | null,"rupee_budget": number | null,"sponsor_id": string,"starts_at": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"created_at"?: string,"description"?: string | null,"ends_at": string,"id"?: string,"name": string,"points_budget"?: number | null,"rupee_budget"?: number | null,"sponsor_id": string,"starts_at": string,"status"?: string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"description"?: string | null,"ends_at"?: string,"id"?: string,"name"?: string,"points_budget"?: number | null,"rupee_budget"?: number | null,"sponsor_id"?: string,"starts_at"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reward_campaigns_sponsor_id_fkey"
      columns: ["sponsor_id"]
isOneToOne: false
      referencedRelation: "sponsors"
      referencedColumns: ["id"]
    }
                  ]
                },"reward_flags": {
                  Row: {
                    "created_at": string,"details": NonNullable<Json>,"id": string,"kind": string,"member_id": string,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"details"?: NonNullable<Json>,"id"?: string,"kind": string,"member_id": string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"details"?: NonNullable<Json>,"id"?: string,"kind"?: string,"member_id"?: string,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reward_flags_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"reward_search_events": {
                  Row: {
                    "company_key": string,"created_at": string,"id": string,"member_id": string,"outcome": string,"term": string
                  }
                  ComputedFields: never
                  Insert: {
                    "company_key": string,"created_at"?: string,"id"?: string,"member_id": string,"outcome": string,"term": string
                  }
                  Update: {
                    "company_key"?: string,"created_at"?: string,"id"?: string,"member_id"?: string,"outcome"?: string,"term"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reward_search_events_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    }
                  ]
                },"reward_settings": {
                  Row: {
                    "company_check_months": number | null,"conversion_note": string,"enquiry_duplicate_days": number,"enquiry_min_profile_percent": number,"enquiry_review_days": number,"expiry_months": number | null,"id": boolean,"leaderboard_enabled": boolean,"meeting_repeat_days": number,"processing_note": string,"profile_fields": (string)[],"programme_enabled": boolean,"redemption_threshold": number,"redemptions_open": boolean,"referral_requires_profile": boolean,"require_work_email": boolean,"search_min_seconds": number,"search_repeat_hours": number,"terms_markdown": string | null,"updated_at": string,"virtual_min_minutes": number
                  }
                  ComputedFields: never
                  Insert: {
                    "company_check_months"?: number | null,"conversion_note"?: string,"enquiry_duplicate_days"?: number,"enquiry_min_profile_percent"?: number,"enquiry_review_days"?: number,"expiry_months"?: number | null,"id"?: boolean,"leaderboard_enabled"?: boolean,"meeting_repeat_days"?: number,"processing_note"?: string,"profile_fields"?: (string)[],"programme_enabled"?: boolean,"redemption_threshold"?: number,"redemptions_open"?: boolean,"referral_requires_profile"?: boolean,"require_work_email"?: boolean,"search_min_seconds"?: number,"search_repeat_hours"?: number,"terms_markdown"?: string | null,"updated_at"?: string,"virtual_min_minutes"?: number
                  }
                  Update: {
                    "company_check_months"?: number | null,"conversion_note"?: string,"enquiry_duplicate_days"?: number,"enquiry_min_profile_percent"?: number,"enquiry_review_days"?: number,"expiry_months"?: number | null,"id"?: boolean,"leaderboard_enabled"?: boolean,"meeting_repeat_days"?: number,"processing_note"?: string,"profile_fields"?: (string)[],"programme_enabled"?: boolean,"redemption_threshold"?: number,"redemptions_open"?: boolean,"referral_requires_profile"?: boolean,"require_work_email"?: boolean,"search_min_seconds"?: number,"search_repeat_hours"?: number,"terms_markdown"?: string | null,"updated_at"?: string,"virtual_min_minutes"?: number
                  }
                  Relationships: [
                    
                  ]
                },"reward_transactions": {
                  Row: {
                    "activity_at": string,"activity_key": string | null,"campaign_id": string | null,"created_at": string,"created_by": string | null,"description": string,"funding_source": string,"id": string,"idempotency_key": string,"kind": string,"member_id": string,"points": number,"reference": string,"related_transaction_id": string | null,"source_id": string | null,"source_type": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_at"?: string,"activity_key"?: string | null,"campaign_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description": string,"funding_source"?: string,"id"?: string,"idempotency_key": string,"kind": string,"member_id": string,"points": number,"reference"?: string,"related_transaction_id"?: string | null,"source_id"?: string | null,"source_type"?: string | null
                  }
                  Update: {
                    "activity_at"?: string,"activity_key"?: string | null,"campaign_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"description"?: string,"funding_source"?: string,"id"?: string,"idempotency_key"?: string,"kind"?: string,"member_id"?: string,"points"?: number,"reference"?: string,"related_transaction_id"?: string | null,"source_id"?: string | null,"source_type"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reward_transactions_activity_key_fkey"
      columns: ["activity_key"]
isOneToOne: false
      referencedRelation: "reward_activities"
      referencedColumns: ["key"]
    },{
      foreignKeyName: "reward_transactions_campaign_id_fkey"
      columns: ["campaign_id"]
isOneToOne: false
      referencedRelation: "reward_campaigns"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_transactions_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reward_transactions_related_transaction_id_fkey"
      columns: ["related_transaction_id"]
isOneToOne: false
      referencedRelation: "reward_transactions"
      referencedColumns: ["id"]
    }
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
                },"sponsors": {
                  Row: {
                    "contact_email": string | null,"created_at": string,"id": string,"is_active": boolean,"logo_url": string | null,"name": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "contact_email"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"logo_url"?: string | null,"name": string,"website"?: string | null
                  }
                  Update: {
                    "contact_email"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"logo_url"?: string | null,"name"?: string,"website"?: string | null
                  }
                  Relationships: [
                    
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
                    "admin_notification_sent": boolean,"assigned_to": string | null,"budget": string | null,"buyer_company": string,"buyer_confirmation_sent": boolean,"buyer_designation": string,"buyer_email": string,"buyer_name": string,"buyer_phone": string,"category_id": string | null,"consent_at": string,"consent_given": boolean,"contact_shared_at": string | null,"created_at": string,"forwarded_at": string | null,"forwarded_by": string | null,"forwarded_to_email": string | null,"id": string,"reference": string,"requirement": string,"solution_required": string,"status": string,"timeline": string | null,"updated_at": string,"vendor_id": string | null,"vendor_name_snapshot": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_notification_sent"?: boolean,"assigned_to"?: string | null,"budget"?: string | null,"buyer_company": string,"buyer_confirmation_sent"?: boolean,"buyer_designation": string,"buyer_email": string,"buyer_name": string,"buyer_phone": string,"category_id"?: string | null,"consent_at"?: string,"consent_given": boolean,"contact_shared_at"?: string | null,"created_at"?: string,"forwarded_at"?: string | null,"forwarded_by"?: string | null,"forwarded_to_email"?: string | null,"id"?: string,"reference"?: string,"requirement": string,"solution_required": string,"status"?: string,"timeline"?: string | null,"updated_at"?: string,"vendor_id"?: string | null,"vendor_name_snapshot": string
                  }
                  Update: {
                    "admin_notification_sent"?: boolean,"assigned_to"?: string | null,"budget"?: string | null,"buyer_company"?: string,"buyer_confirmation_sent"?: boolean,"buyer_designation"?: string,"buyer_email"?: string,"buyer_name"?: string,"buyer_phone"?: string,"category_id"?: string | null,"consent_at"?: string,"consent_given"?: boolean,"contact_shared_at"?: string | null,"created_at"?: string,"forwarded_at"?: string | null,"forwarded_by"?: string | null,"forwarded_to_email"?: string | null,"id"?: string,"reference"?: string,"requirement"?: string,"solution_required"?: string,"status"?: string,"timeline"?: string | null,"updated_at"?: string,"vendor_id"?: string | null,"vendor_name_snapshot"?: string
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
                },"vendor_meetings": {
                  Row: {
                    "agenda": string | null,"cancel_reason": string | null,"cancelled_by": string | null,"contact_shared_at": string | null,"created_at": string,"id": string,"meeting_details": string | null,"member_completed": boolean | null,"member_id": string,"member_note": string | null,"member_responded_at": string | null,"mode": string,"outcome": string | null,"preferred_times": string | null,"reference": string,"resolution_note": string | null,"resolved_at": string | null,"resolved_by": string | null,"scheduled_at": string | null,"status": string,"topic": string,"transaction_id": string | null,"updated_at": string,"vendor_completed": boolean | null,"vendor_id": string,"vendor_note": string | null,"vendor_responded_at": string | null,"waiting_email_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "agenda"?: string | null,"cancel_reason"?: string | null,"cancelled_by"?: string | null,"contact_shared_at"?: string | null,"created_at"?: string,"id"?: string,"meeting_details"?: string | null,"member_completed"?: boolean | null,"member_id": string,"member_note"?: string | null,"member_responded_at"?: string | null,"mode": string,"outcome"?: string | null,"preferred_times"?: string | null,"reference"?: string,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"scheduled_at"?: string | null,"status"?: string,"topic": string,"transaction_id"?: string | null,"updated_at"?: string,"vendor_completed"?: boolean | null,"vendor_id": string,"vendor_note"?: string | null,"vendor_responded_at"?: string | null,"waiting_email_at"?: string | null
                  }
                  Update: {
                    "agenda"?: string | null,"cancel_reason"?: string | null,"cancelled_by"?: string | null,"contact_shared_at"?: string | null,"created_at"?: string,"id"?: string,"meeting_details"?: string | null,"member_completed"?: boolean | null,"member_id"?: string,"member_note"?: string | null,"member_responded_at"?: string | null,"mode"?: string,"outcome"?: string | null,"preferred_times"?: string | null,"reference"?: string,"resolution_note"?: string | null,"resolved_at"?: string | null,"resolved_by"?: string | null,"scheduled_at"?: string | null,"status"?: string,"topic"?: string,"transaction_id"?: string | null,"updated_at"?: string,"vendor_completed"?: boolean | null,"vendor_id"?: string,"vendor_note"?: string | null,"vendor_responded_at"?: string | null,"waiting_email_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "vendor_meetings_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vendor_meetings_transaction_id_fkey"
      columns: ["transaction_id"]
isOneToOne: false
      referencedRelation: "reward_transactions"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vendor_meetings_vendor_id_fkey"
      columns: ["vendor_id"]
isOneToOne: false
      referencedRelation: "vendors"
      referencedColumns: ["id"]
    }
                  ]
                },"vendor_plans": {
                  Row: {
                    "plan": string,"premium_until": string | null,"requested_at": string | null,"requested_by": string | null,"updated_at": string,"updated_by": string | null,"vendor_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "plan"?: string,"premium_until"?: string | null,"requested_at"?: string | null,"requested_by"?: string | null,"updated_at"?: string,"updated_by"?: string | null,"vendor_id": string
                  }
                  Update: {
                    "plan"?: string,"premium_until"?: string | null,"requested_at"?: string | null,"requested_by"?: string | null,"updated_at"?: string,"updated_by"?: string | null,"vendor_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vendor_plans_vendor_id_fkey"
      columns: ["vendor_id"]
isOneToOne: true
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
                },"vendor_profile_views": {
                  Row: {
                    "day": string,"member_id": string | null,"vendor_id": string,"visitor": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day"?: string,"member_id"?: string | null,"vendor_id": string,"visitor": string
                  }
                  Update: {
                    "day"?: string,"member_id"?: string | null,"vendor_id"?: string,"visitor"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vendor_profile_views_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "vendor_profile_views_vendor_id_fkey"
      columns: ["vendor_id"]
isOneToOne: false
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
                },"vendor_users": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"is_active": boolean,"user_id": string,"vendor_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name": string,"is_active"?: boolean,"user_id": string,"vendor_id": string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"is_active"?: boolean,"user_id"?: string,"vendor_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "vendor_users_vendor_id_fkey"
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
"consent_set_marketing":
{ Args: { "p_granted": boolean,"p_member": string,"p_notice": string,"p_source": string,"p_staff"?: string }; Returns: undefined
                           },
"consent_unsubscribe":
{ Args: { "p_email": string,"p_notice": string }; Returns: undefined
                           },
"current_admin_role":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"has_admin_role":
{ Args: { "allowed": (string)[] }; Returns: boolean
                           },
"member_inquiries":
{ Args: { "p_member": string }; Returns: {
              "admin_notification_sent": boolean,
"assigned_to": string | null,
"budget": string | null,
"buyer_company": string,
"buyer_confirmation_sent": boolean,
"buyer_designation": string,
"buyer_email": string,
"buyer_name": string,
"buyer_phone": string,
"category_id": string | null,
"consent_at": string,
"consent_given": boolean,
"contact_shared_at": string | null,
"created_at": string,
"forwarded_at": string | null,
"forwarded_by": string | null,
"forwarded_to_email": string | null,
"id": string,
"reference": string,
"requirement": string,
"solution_required": string,
"status": string,
"timeline": string | null,
"updated_at": string,
"vendor_id": string | null,
"vendor_name_snapshot": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "vendor_inquiries"
        isOneToOne: false
        isSetofReturn: true
      } },
"member_job_files":
{ Args: { "p_member": string }; Returns: string[]
                           },
"member_owns_email":
{ Args: { "p_at": string,"p_email": string,"p_member": string }; Returns: boolean
                           },
"member_registrations":
{ Args: { "p_member": string }; Returns: {
              "company": string,
"confirmation_email_sent": boolean,
"created_at": string,
"designation": string,
"email": string,
"event_id": string,
"full_name": string,
"id": string,
"phone": string,
"status": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "event_registrations"
        isOneToOne: false
        isSetofReturn: true
      } },
"members_apply_change":
{ Args: { "p_actor"?: string,"p_change": string,"p_note"?: string }; Returns: string
                           },
"members_claim_company_checks":
{ Args: { "p_limit"?: number }; Returns: {
              "company": string,"full_name": string,"id": string,"send_to": string
            }[]
                           },
"members_decide_access":
{ Args: { "p_actor": string,"p_approve": boolean,"p_member": string,"p_note": string }; Returns: undefined
                           },
"members_flag_duplicates":
{ Args: { "p_member": string }; Returns: undefined
                           },
"members_linkedin_key":
{ Args: { "p_url": string }; Returns: string
                           },
"members_phone_key":
{ Args: { "p_phone": string }; Returns: string
                           },
"members_reject_change":
{ Args: { "p_actor": string,"p_change": string,"p_note": string }; Returns: string
                           },
"members_request_change":
{ Args: { "p_company"?: string,"p_designation"?: string,"p_email"?: string,"p_expires"?: string,"p_kind": string,"p_linkedin"?: string,"p_member": string,"p_note"?: string,"p_token_hash"?: string }; Returns: string
                           },
"rewards_adjust":
{ Args: { "p_actor": string,"p_key": string,"p_member": string,"p_points": number,"p_reason": string }; Returns: string
                           },
"rewards_audit":
{ Args: { "p_action": string,"p_actor": string,"p_actor_type": string,"p_details"?: Json,"p_entity_id": string,"p_entity_type": string,"p_member"?: string,"p_reason"?: string }; Returns: undefined
                           },
"rewards_award_enquiry":
{ Args: { "p_actor": string,"p_inquiry": string }; Returns: Json
                           },
"rewards_award_meeting":
{ Args: { "p_actor": string,"p_meeting": string }; Returns: Json
                           },
"rewards_campaign_points":
{ Args: { "p_campaign": string }; Returns: number
                           },
"rewards_campaign_report":
{ Args: Record<PropertyKey, never>; Returns: {
              "campaign": string,"campaign_id": string,"category": string,"ends_at": string,"gift_value": number,"gifts_delivered": number,"participants": number,"points_budget": number,"points_funded": number,"quizzes": number,"rupee_budget": number,"sponsor": string,"starts_at": string,"status": string,"winners": number
            }[]
                           },
"rewards_cancel_meeting":
{ Args: { "p_actor": string,"p_meeting": string,"p_reason": string,"p_side": string }; Returns: undefined
                           },
"rewards_cancel_redemption":
{ Args: { "p_member": string,"p_redemption": string }; Returns: undefined
                           },
"rewards_check_meeting_side":
{ Args: { "m": Omit<Database["public"]['Tables']["vendor_meetings"]['Row'], Database["public"]['Tables']["vendor_meetings"]['ComputedFields']>,"p_actor": string,"p_side": string }; Returns: undefined
                           },
"rewards_check_referral":
{ Args: { "p_actor"?: string,"p_referred": string }; Returns: undefined
                           },
"rewards_claim_search":
{ Args: { "p_category": string,"p_member": string,"p_query": string }; Returns: Json
                           },
"rewards_claim_waiting_meetings":
{ Args: { "p_limit"?: number }; Returns: {
              "category_slug": string,"full_name": string,"id": string,"reference": string,"send_to": string,"suggestions": Json,"topic": string,"vendor": string
            }[]
                           },
"rewards_confirm_meeting":
{ Args: { "p_actor": string,"p_completed": boolean,"p_meeting": string,"p_note": string,"p_side": string }; Returns: string
                           },
"rewards_credit":
{ Args: { "p_activity": string,"p_activity_at"?: string,"p_actor"?: string,"p_campaign"?: string,"p_description": string,"p_key": string,"p_member": string,"p_points"?: number,"p_source_id": string,"p_source_type": string }; Returns: Json
                           },
"rewards_decide_attendance":
{ Args: { "p_actor": string,"p_approve": boolean,"p_attendance": string }; Returns: string
                           },
"rewards_delete_member":
{ Args: { "p_email_hash": string,"p_member": string,"p_other_hashes"?: (string)[] }; Returns: undefined
                           },
"rewards_dispute_enquiry":
{ Args: { "p_inquiry": string,"p_member": string,"p_reason": string }; Returns: undefined
                           },
"rewards_evaluate_badges":
{ Args: { "p_member": string }; Returns: undefined
                           },
"rewards_expire_points":
{ Args: { "p_actor": string }; Returns: Json
                           },
"rewards_flag":
{ Args: { "p_details": Json,"p_kind": string,"p_member": string }; Returns: undefined
                           },
"rewards_leaderboard":
{ Args: { "p_limit"?: number,"p_month": string }; Returns: {
              "company": string,"designation": string,"member_id": string,"name": string,"points": number,"rank": number
            }[]
                           },
"rewards_lock_wallet":
{ Args: { "p_member": string }; Returns: {
              "available": number,
"deducted": number,
"earned": number,
"expired": number,
"member_id": string,
"redeemed": number,
"reversed": number,
"updated_at": string
            }
                          SetofOptions: {
        from: "*"
        to: "member_wallets"
        isOneToOne: true
        isSetofReturn: false
      } },
"rewards_metric":
{ Args: { "p_member": string,"p_metric": string }; Returns: number
                           },
"rewards_pending":
{ Args: { "p_member": string }; Returns: {
              "created_at": string,"description": string,"kind": string,"points": number,"source_id": string
            }[]
                           },
"rewards_profile_percent":
{ Args: { "p_member": string }; Returns: number
                           },
"rewards_reconcile":
{ Args: Record<PropertyKey, never>; Returns: {
              "ledger_available": number,"member_id": string,"wallet_available": number
            }[]
                           },
"rewards_record_attendance":
{ Args: { "p_actor": string,"p_method": string,"p_minutes": number,"p_mode": string,"p_registration": string }; Returns: Json
                           },
"rewards_refund_redemption":
{ Args: { "r": Omit<Database["public"]['Tables']["redemption_requests"]['Row'], Database["public"]['Tables']["redemption_requests"]['ComputedFields']> }; Returns: undefined
                           },
"rewards_register_enquiry":
{ Args: { "p_inquiry": string,"p_member": string }; Returns: Json
                           },
"rewards_release_enquiry":
{ Args: { "p_actor": string,"p_inquiry": string }; Returns: undefined
                           },
"rewards_report":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           },
"rewards_request_meeting":
{ Args: { "p_agenda": string,"p_member": string,"p_mode": string,"p_preferred": string,"p_topic": string,"p_vendor": string }; Returns: string
                           },
"rewards_request_redemption":
{ Args: { "p_details": Json,"p_gift": string,"p_member": string,"p_note": string,"p_option": string,"p_points": number }; Returns: string
                           },
"rewards_resolve_enquiry":
{ Args: { "p_actor": string,"p_inquiry": string,"p_note": string,"p_valid": boolean }; Returns: Json
                           },
"rewards_resolve_meeting":
{ Args: { "p_actor": string,"p_completed": boolean,"p_meeting": string,"p_note": string }; Returns: Json
                           },
"rewards_reverse":
{ Args: { "p_actor": string,"p_reason": string,"p_transaction": string }; Returns: string
                           },
"rewards_review_flag":
{ Args: { "p_actor": string,"p_flag": string,"p_note": string,"p_status": string }; Returns: undefined
                           },
"rewards_review_referral":
{ Args: { "p_actor": string,"p_approve": boolean,"p_note": string,"p_referral": string }; Returns: undefined
                           },
"rewards_schedule_meeting":
{ Args: { "p_actor": string,"p_at": string,"p_details": string,"p_meeting": string }; Returns: undefined
                           },
"rewards_select_winners":
{ Args: { "p_actor": string,"p_quiz": string }; Returns: number
                           },
"rewards_set_member_status":
{ Args: { "p_actor": string,"p_member": string,"p_reason": string,"p_status": string }; Returns: undefined
                           },
"rewards_settle_attendance":
{ Args: { "p_attendance": string }; Returns: string
                           },
"rewards_start_quiz":
{ Args: { "p_member": string,"p_quiz": string }; Returns: string
                           },
"rewards_submit_quiz":
{ Args: { "p_answers": Json,"p_member": string,"p_quiz": string }; Returns: Json
                           },
"rewards_sync_member":
{ Args: { "p_member": string }; Returns: undefined
                           },
"rewards_update_fulfilment":
{ Args: { "p_actor": string,"p_courier": string,"p_fulfilment": string,"p_status": string,"p_tracking": string }; Returns: undefined
                           },
"rewards_update_redemption":
{ Args: { "p_actor": string,"p_payout_reference": string,"p_provider": string,"p_reason": string,"p_redemption": string,"p_status": string }; Returns: undefined
                           },
"rewards_vendor_conflict":
{ Args: { "p_member": string,"p_vendor": string }; Returns: boolean
                           },
"rewards_vendor_decide_enquiry":
{ Args: { "p_actor": string,"p_inquiry": string,"p_reason": string,"p_valid": boolean }; Returns: Json
                           },
"search_vendors":
{ Args: { "p_category_slug"?: string,"p_limit"?: number,"p_location"?: string,"p_offset"?: number,"p_query"?: string,"p_sort"?: string }; Returns: {
              "total_count": number,"vendor_id": string
            }[]
                           },
"vendor_is_premium":
{ Args: { "p_vendor": string }; Returns: boolean
                           },
"vendor_record_view":
{ Args: { "p_user"?: string,"p_vendor": string,"p_visitor": string }; Returns: undefined
                           },
"vendor_set_plan":
{ Args: { "p_actor": string,"p_plan": string,"p_until": string,"p_vendor": string }; Returns: Json
                           },
"vendor_view_stats":
{ Args: { "p_days"?: number,"p_vendor": string }; Returns: Json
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
