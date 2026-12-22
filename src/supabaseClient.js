import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://lhyolhxfryozabkyierm.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxoeW9saHhmcnlvemFia3lpZXJtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5MDg1NTQsImV4cCI6MjExMzQ4NDU1NH0.iNgb1-MdZHRuU7sGF6_oBnORjJvBMVWa9qd13DaYR0o'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
