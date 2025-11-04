import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

// Types
export type Agent = Database['public']['Tables']['agents']['Row'];
export type Campaign = Database['public']['Tables']['campaigns']['Row'];
export type Contact = Database['public']['Tables']['contacts']['Row'];
export type Call = Database['public']['Tables']['calls']['Row'];
export type CallTranscript = Database['public']['Tables']['call_transcripts']['Row'];
export type Profile = Database['public']['Tables']['profiles']['Row'];

// Agent API functions
export const agentAPI = {
  async getAll() {
    const { data, error } = await supabase
      .from('agents')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('agents')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },

  async create(agent: Omit<Agent, 'id' | 'created_at' | 'updated_at' | 'user_id'>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('agents')
      .insert({ ...agent, user_id: user.id })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<Omit<Agent, 'id' | 'created_at' | 'updated_at' | 'user_id'>>) {
    const { data, error } = await supabase
      .from('agents')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('agents')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  }
};

// Campaign API functions
export const campaignAPI = {
  async getAll() {
    const { data, error } = await supabase
      .from('campaigns')
      .select(`
        *,
        agents:agent_id (name),
        campaign_contacts (
          id,
          status,
          contacts (first_name, last_name, email)
        )
      `)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('campaigns')
      .select(`
        *,
        agents:agent_id (name, voice_settings, personality_settings),
        campaign_contacts (
          id,
          status,
          contacts (*)
        )
      `)
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },

  async create(campaign: Omit<Campaign, 'id' | 'created_at' | 'updated_at' | 'user_id'>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('campaigns')
      .insert({ ...campaign, user_id: user.id })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<Omit<Campaign, 'id' | 'created_at' | 'updated_at' | 'user_id'>>) {
    const { data, error } = await supabase
      .from('campaigns')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('campaigns')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async addContacts(campaignId: string, contactIds: string[]) {
    const campaignContacts = contactIds.map(contactId => ({
      campaign_id: campaignId,
      contact_id: contactId,
      status: 'pending' as const
    }));

    const { data, error } = await supabase
      .from('campaign_contacts')
      .insert(campaignContacts)
      .select();
    
    if (error) throw error;
    return data;
  }
};

// Contact API functions
export const contactAPI = {
  async getAll() {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },

  async create(contact: Omit<Contact, 'id' | 'created_at' | 'updated_at' | 'user_id'>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('contacts')
      .insert({ ...contact, user_id: user.id })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<Omit<Contact, 'id' | 'created_at' | 'updated_at' | 'user_id'>>) {
    const { data, error } = await supabase
      .from('contacts')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async delete(id: string) {
    const { error } = await supabase
      .from('contacts')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  async bulkImport(contacts: Omit<Contact, 'id' | 'created_at' | 'updated_at' | 'user_id'>[]) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const contactsWithUserId = contacts.map(contact => ({
      ...contact,
      user_id: user.id
    }));

    const { data, error } = await supabase
      .from('contacts')
      .insert(contactsWithUserId)
      .select();
    
    if (error) throw error;
    return data || [];
  }
};

// Call API functions
export const callAPI = {
  async getAll() {
    const { data, error } = await supabase
      .from('calls')
      .select(`
        *,
        campaigns:campaign_id (name),
        agents:agent_id (name),
        contacts:contact_id (first_name, last_name, email, phone)
      `)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('calls')
      .select(`
        *,
        campaigns:campaign_id (name),
        agents:agent_id (name, voice_settings),
        contacts:contact_id (*),
        call_transcripts (*)
      `)
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },

  async create(call: Omit<Call, 'id' | 'created_at' | 'updated_at' | 'user_id'>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('calls')
      .insert({ ...call, user_id: user.id })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Partial<Omit<Call, 'id' | 'created_at' | 'updated_at' | 'user_id'>>) {
    const { data, error } = await supabase
      .from('calls')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

// Analytics API functions
export const analyticsAPI = {
  async getDashboardMetrics() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    // Get active calls count
    const { data: activeCalls } = await supabase
      .from('calls')
      .select('id')
      .eq('status', 'in_progress')
      .eq('user_id', user.id);

    // Get today's call volume
    const today = new Date().toISOString().split('T')[0];
    const { data: todayCalls } = await supabase
      .from('calls')
      .select('id')
      .gte('created_at', `${today}T00:00:00Z`)
      .lt('created_at', `${today}T23:59:59Z`)
      .eq('user_id', user.id);

    // Get success rate (completed calls / total calls)
    const { data: completedCalls } = await supabase
      .from('calls')
      .select('id')
      .eq('status', 'completed')
      .eq('outcome', 'answered')
      .eq('user_id', user.id);

    const { data: totalCalls } = await supabase
      .from('calls')
      .select('id')
      .eq('user_id', user.id);

    const successRate = totalCalls && totalCalls.length > 0 
      ? Math.round((completedCalls?.length || 0) / totalCalls.length * 100)
      : 0;

    return {
      activeCallsCount: activeCalls?.length || 0,
      dailyVolume: todayCalls?.length || 0,
      successRate,
      totalCalls: totalCalls?.length || 0
    };
  },

  async getCallHistory(limit = 50) {
    const { data, error } = await supabase
      .from('calls')
      .select(`
        *,
        campaigns:campaign_id (name),
        agents:agent_id (name),
        contacts:contact_id (first_name, last_name, email, phone)
      `)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error) throw error;
    return data || [];
  },

  async getCampaignPerformance() {
    const { data, error } = await supabase
      .from('campaigns')
      .select(`
        id,
        name,
        status,
        created_at,
        calls (
          id,
          status,
          outcome,
          duration_seconds
        )
      `);
    
    if (error) throw error;
    return data || [];
  }
};

// Profile API functions
export const profileAPI = {
  async get() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async update(updates: Partial<Omit<Profile, 'id' | 'created_at' | 'updated_at' | 'user_id'>>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');

    const { data, error } = await supabase
      .from('profiles')
      .upsert({ 
        user_id: user.id,
        ...updates
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};

// Real-time subscriptions
export const subscribeToTable = (
  table: 'calls' | 'campaigns' | 'call_transcripts' | 'analytics',
  callback: (payload: any) => void
) => {
  const channel = supabase
    .channel(`${table}-changes`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: table
      },
      callback
    )
    .subscribe();

  return () => supabase.removeChannel(channel);
};

// Bundled API service for convenience
export const apiService = {
  agents: agentAPI,
  campaigns: campaignAPI,
  contacts: contactAPI,
  calls: callAPI,
  analytics: analyticsAPI,
  profiles: profileAPI,
  subscribeToTable
};