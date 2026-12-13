import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { RealtimePostgresChangesPayload } from "@supabase/supabase-js";
import { getLocalDayBounds } from "@/lib/constants";

// Base table row types
export type Agent = Database['public']['Tables']['agents']['Row'];
export type Campaign = Database['public']['Tables']['campaigns']['Row'];
export type Contact = Database['public']['Tables']['contacts']['Row'];
export type Call = Database['public']['Tables']['calls']['Row'];
export type CallTranscript = Database['public']['Tables']['call_transcripts']['Row'];
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type AnalyticsRecord = Database['public']['Tables']['analytics']['Row'];
export type CampaignContact = Database['public']['Tables']['campaign_contacts']['Row'];

// Joined query result types
export interface CampaignWithRelations extends Campaign {
  agents: Pick<Agent, 'name'> | null;
  campaign_contacts: Array<{
    id: string;
    status: string | null;
    contacts: Pick<Contact, 'first_name' | 'last_name' | 'email'> | null;
  }>;
}

export interface CampaignDetail extends Campaign {
  agents: Pick<Agent, 'name' | 'voice_settings' | 'personality_settings'> | null;
  campaign_contacts: Array<{
    id: string;
    status: string | null;
    contacts: Contact | null;
  }>;
}

export interface CallWithRelations extends Call {
  campaigns: Pick<Campaign, 'name'> | null;
  agents: Pick<Agent, 'name'> | null;
  contacts: Pick<Contact, 'first_name' | 'last_name' | 'email' | 'phone'> | null;
}

export interface CallDetail extends Call {
  campaigns: Pick<Campaign, 'name'> | null;
  agents: Pick<Agent, 'name' | 'voice_settings'> | null;
  contacts: Contact | null;
  call_transcripts: CallTranscript[];
}

export interface DashboardMetrics {
  activeCallsCount: number;
  dailyVolume: number;
  successRate: number;
  totalCalls: number;
}

export type RealtimeTable = 'calls' | 'campaigns' | 'call_transcripts' | 'analytics';

async function requireAuthenticatedUserId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('User not authenticated');
  return user.id;
}

// Agent API functions
export const agentAPI = {
  async getAll(): Promise<Agent[]> {
    const { data, error } = await supabase
      .from('agents')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<Agent> {
    const { data, error } = await supabase
      .from('agents')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },

  async create(agent: Omit<Database['public']['Tables']['agents']['Insert'], 'id' | 'created_at' | 'updated_at' | 'user_id'>): Promise<Agent> {
    const userId = await requireAuthenticatedUserId();

    const { data, error } = await supabase
      .from('agents')
      .insert({ ...agent, user_id: userId })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Database['public']['Tables']['agents']['Update']): Promise<Agent> {
    const { data, error } = await supabase
      .from('agents')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('agents')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
};

// Campaign API functions
export const campaignAPI = {
  async getAll(): Promise<CampaignWithRelations[]> {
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
    return (data as CampaignWithRelations[]) || [];
  },

  async getById(id: string): Promise<CampaignDetail> {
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
    return data as CampaignDetail;
  },

  async create(campaign: Omit<Database['public']['Tables']['campaigns']['Insert'], 'id' | 'created_at' | 'updated_at' | 'user_id'>): Promise<Campaign> {
    const userId = await requireAuthenticatedUserId();

    const { data, error } = await supabase
      .from('campaigns')
      .insert({ ...campaign, user_id: userId })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Database['public']['Tables']['campaigns']['Update']): Promise<Campaign> {
    const { data, error } = await supabase
      .from('campaigns')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('campaigns')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  async addContacts(campaignId: string, contactIds: string[]): Promise<CampaignContact[]> {
    if (contactIds.length === 0) return [];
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
    return data || [];
  },

  async syncContacts(campaignId: string, contactIds: string[]): Promise<void> {
    const { error: deleteError } = await supabase
      .from('campaign_contacts')
      .delete()
      .eq('campaign_id', campaignId);

    if (deleteError) throw deleteError;

    if (contactIds.length > 0) {
      await this.addContacts(campaignId, contactIds);
    }
  }
};

// Contact API functions
export const contactAPI = {
  async getAll(): Promise<Contact[]> {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getById(id: string): Promise<Contact> {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  },

  async create(contact: Omit<Database['public']['Tables']['contacts']['Insert'], 'id' | 'created_at' | 'updated_at' | 'user_id'>): Promise<Contact> {
    const userId = await requireAuthenticatedUserId();

    const { data, error } = await supabase
      .from('contacts')
      .insert({ ...contact, user_id: userId })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Database['public']['Tables']['contacts']['Update']): Promise<Contact> {
    const { data, error } = await supabase
      .from('contacts')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('contacts')
      .delete()
      .eq('id', id);

    if (error) throw error;
  },

  async bulkImport(contacts: Omit<Database['public']['Tables']['contacts']['Insert'], 'id' | 'created_at' | 'updated_at' | 'user_id'>[]): Promise<Contact[]> {
    const userId = await requireAuthenticatedUserId();

    const contactsWithUserId = contacts.map(contact => ({
      ...contact,
      user_id: userId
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
  async getAll(): Promise<CallWithRelations[]> {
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
    return (data as CallWithRelations[]) || [];
  },

  async getById(id: string): Promise<CallDetail> {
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
    return data as CallDetail;
  },

  async create(call: Omit<Database['public']['Tables']['calls']['Insert'], 'id' | 'created_at' | 'updated_at' | 'user_id'>): Promise<Call> {
    const userId = await requireAuthenticatedUserId();

    const { data, error } = await supabase
      .from('calls')
      .insert({ ...call, user_id: userId })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async update(id: string, updates: Database['public']['Tables']['calls']['Update']): Promise<Call> {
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
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const userId = await requireAuthenticatedUserId();
    const { startIso, endIso } = getLocalDayBounds();

    const [activeRes, todayRes, answeredRes, totalRes] = await Promise.all([
      supabase
        .from('calls')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'in_progress')
        .eq('user_id', userId),
      supabase
        .from('calls')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', startIso)
        .lt('created_at', endIso)
        .eq('user_id', userId),
      supabase
        .from('calls')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'completed')
        .eq('outcome', 'answered')
        .eq('user_id', userId),
      supabase
        .from('calls')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId),
    ]);

    if (activeRes.error) throw activeRes.error;
    if (todayRes.error) throw todayRes.error;
    if (answeredRes.error) throw answeredRes.error;
    if (totalRes.error) throw totalRes.error;

    const totalCalls = totalRes.count ?? 0;
    const answeredCalls = answeredRes.count ?? 0;
    const successRate = totalCalls > 0 ? Math.round((answeredCalls / totalCalls) * 100) : 0;

    return {
      activeCallsCount: activeRes.count ?? 0,
      dailyVolume: todayRes.count ?? 0,
      successRate,
      totalCalls,
    };
  },

  async getCallHistory(limit = 50): Promise<CallWithRelations[]> {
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
    return (data as CallWithRelations[]) || [];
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
  async get(): Promise<Profile | null> {
    const userId = await requireAuthenticatedUserId();

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    return data;
  },

  async update(updates: Database['public']['Tables']['profiles']['Update']): Promise<Profile> {
    const userId = await requireAuthenticatedUserId();

    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          user_id: userId,
          ...updates,
        },
        { onConflict: 'user_id' }
      )
      .select()
      .single();

    if (error) throw error;
    return data;
  }
};

// Real-time subscriptions
export const subscribeToTable = <T extends Record<string, unknown>>(
  table: RealtimeTable,
  callback: (payload: RealtimePostgresChangesPayload<T>) => void
) => {
  const channel = supabase
    .channel(`${table}-changes-${crypto.randomUUID()}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table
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
