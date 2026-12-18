import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationResult,
} from '@tanstack/react-query'
import { supabase } from './supabase'
import type { Tables, TablesInsert, TablesUpdate } from './database.types'
import { mutationKeys } from './offline'
import { bandColours } from './rateBands'

// Row volumes are tiny (one user's data), so each table is fetched whole
// and filtered client-side; RLS scopes rows to the signed-in user.

/** Shared with App, which peeks at it to decide whether to show the intro. */
export const agenciesQuery = {
  queryKey: ['agencies'],
  queryFn: async (): Promise<Tables<'agencies'>[]> => {
    const { data, error } = await supabase
      .from('agencies')
      .select('*')
      .order('name')
    if (error) throw error
    return data
  },
}

export function useAgencies() {
  return useQuery(agenciesQuery)
}

export function useRateRules() {
  return useQuery({
    queryKey: ['rate_rules'],
    queryFn: async (): Promise<Tables<'rate_rules'>[]> => {
      const { data, error } = await supabase
        .from('rate_rules')
        .select('*')
        .order('priority', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useShifts() {
  return useQuery({
    queryKey: ['shifts'],
    queryFn: async (): Promise<Tables<'shifts'>[]> => {
      const { data, error } = await supabase
        .from('shifts')
        .select('*')
        .order('date', { ascending: false })
        .order('start_time', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

type Table = 'agencies' | 'rate_rules' | 'shifts' | 'profiles' | 'payslips'

function useInvalidating<TArgs, TResult>(
  table: Table,
  fn: (args: TArgs) => Promise<TResult>,
): UseMutationResult<TResult, Error, TArgs> {
  const client = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => void client.invalidateQueries({ queryKey: [table] }),
  })
}

export function useInsertAgency() {
  return useInvalidating('agencies', async (values: TablesInsert<'agencies'>) => {
    const { data, error } = await supabase
      .from('agencies')
      .insert(values)
      .select()
      .single()
    if (error) throw error
    return data
  })
}

export function useUpdateAgency() {
  return useInvalidating(
    'agencies',
    async ({ id, ...values }: TablesUpdate<'agencies'> & { id: string }) => {
      const { error } = await supabase.from('agencies').update(values).eq('id', id)
      if (error) throw error
    },
  )
}

export function useDeleteAgency() {
  return useInvalidating('agencies', async (id: string) => {
    const { error } = await supabase.from('agencies').delete().eq('id', id)
    if (error) throw error
  })
}

export function useInsertRule() {
  return useInvalidating('rate_rules', async (values: TablesInsert<'rate_rules'>) => {
    const { error } = await supabase.from('rate_rules').insert(values)
    if (error) throw error
  })
}

export function useUpdateRule() {
  return useInvalidating(
    'rate_rules',
    async ({ id, ...values }: TablesUpdate<'rate_rules'> & { id: string }) => {
      const { error } = await supabase.from('rate_rules').update(values).eq('id', id)
      if (error) throw error
    },
  )
}

export function useDeleteRule() {
  return useInvalidating('rate_rules', async (id: string) => {
    const { error } = await supabase.from('rate_rules').delete().eq('id', id)
    if (error) throw error
  })
}

export function useInsertShift() {
  return useMutation<void, Error, TablesInsert<'shifts'>>({
    mutationKey: mutationKeys.insertShift,
  })
}

export function useUpdateShift() {
  return useMutation<void, Error, TablesUpdate<'shifts'> & { id: string }>({
    mutationKey: mutationKeys.updateShift,
  })
}

export function useDeleteShift() {
  return useMutation<void, Error, string>({
    mutationKey: mutationKeys.deleteShift,
  })
}

export function useProfile() {
  return useQuery({
    queryKey: ['profiles'],
    queryFn: async (): Promise<Tables<'profiles'> | null> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .maybeSingle()
      if (error) throw error
      return data
    },
  })
}

export function useUpsertProfile() {
  return useInvalidating(
    'profiles',
    async (values: TablesInsert<'profiles'>) => {
      const { error } = await supabase.from('profiles').upsert(values)
      if (error) throw error
    },
  )
}

export function usePayslips() {
  return useQuery({
    queryKey: ['payslips'],
    queryFn: async (): Promise<Tables<'payslips'>[]> => {
      const { data, error } = await supabase
        .from('payslips')
        .select('*')
        .order('period_end', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useInsertPayslip() {
  return useInvalidating('payslips', async (values: TablesInsert<'payslips'>) => {
    const { error } = await supabase.from('payslips').insert(values)
    if (error) throw error
  })
}

/** For correcting a payslip figure that was typed wrong. */
export function useUpdatePayslip() {
  return useInvalidating(
    'payslips',
    async ({ id, gross_pence }: { id: string; gross_pence: number }) => {
      const { error } = await supabase.from('payslips').update({ gross_pence }).eq('id', id)
      if (error) throw error
    },
  )
}

export function useDeletePayslip() {
  return useInvalidating('payslips', async (id: string) => {
    const { error } = await supabase.from('payslips').delete().eq('id', id)
    if (error) throw error
  })
}

/**
 * One colour per rate, for the striped bar under a shift and the legend above
 * the list.
 *
 * Derived from the rules somebody set up, not from the shifts currently
 * rendered: otherwise a Friday night turns from green to amber purely because
 * you scrolled into a week that also has a bank holiday in it.
 */
export function useBandColours(): Map<string, string> {
  const rules = useRateRules()
  const labels = (rules.data ?? []).filter((r) => r.active).map((r) => r.label)
  return bandColours(labels)
}
