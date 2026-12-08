import { supabase } from '../client';
import { Material } from '../types';
import { logAudit } from './auditLogService';

export interface UnifiedSuggestion {
  target_id: string;
  target_name: string;
  source_id: string;
  source_name: string;
  similarity_score: number;
  is_dirty_migration?: boolean;
}

export interface IgnoredMaterialMatch {
  id: string;
  target_id: string;
  source_id: string;
  created_at: string;
  target: { name?: string | null; code?: string | null } | null;
  source: { name?: string | null; code?: string | null } | null;
}

interface FusionSuggestionRow {
  target_id: string;
  target_name: string;
  source_id: string;
  source_name: string;
  similarity_score: number;
}

interface MigrationSuggestionRow {
  master_id: string;
  master_name: string;
  dirty_id: string;
  dirty_name: string;
  similarity_score: number;
}

export const MaterialCleanupService = {
  getUnifiedSuggestions: async (): Promise<UnifiedSuggestion[]> => {
    const { data: fusionData, error: fusionError } = await supabase
      .from('vw_material_fusion_suggestions')
      .select('*')
      .limit(100);

    if (fusionError) throw fusionError;

    const { data: migrationData, error: migrationError } = await supabase
      .from('vw_soft_migration_suggestions')
      .select('*')
      .limit(100);

    if (migrationError) throw migrationError;

    const { data: ignoredData, error: ignoredError } = await supabase
      .from('ignored_material_matches')
      .select('target_id, source_id');

    if (ignoredError) throw ignoredError;

    const ignoredPairs = new Set<string>();
    (ignoredData || []).forEach((row: { target_id: string; source_id: string }) => {
      ignoredPairs.add(`${row.target_id}-${row.source_id}`);
      ignoredPairs.add(`${row.source_id}-${row.target_id}`);
    });

    const map = new Map<string, UnifiedSuggestion>();

    ((migrationData || []) as MigrationSuggestionRow[]).forEach((row) => {
      const key = `${row.master_id}-${row.dirty_id}`;
      const reverseKey = `${row.dirty_id}-${row.master_id}`;
      if (ignoredPairs.has(key) || ignoredPairs.has(reverseKey)) return;

      map.set(key, {
        target_id: row.master_id,
        target_name: row.master_name,
        source_id: row.dirty_id,
        source_name: row.dirty_name,
        similarity_score: row.similarity_score,
        is_dirty_migration: true,
      });
    });

    ((fusionData || []) as FusionSuggestionRow[]).forEach((row) => {
      const key = `${row.target_id}-${row.source_id}`;
      const reverseKey = `${row.source_id}-${row.target_id}`;

      if (ignoredPairs.has(key) || ignoredPairs.has(reverseKey)) return;

      if (!map.has(key) && !map.has(reverseKey)) {
        map.set(key, {
          target_id: row.target_id,
          target_name: row.target_name,
          source_id: row.source_id,
          source_name: row.source_name,
          similarity_score: row.similarity_score,
          is_dirty_migration: false,
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => b.similarity_score - a.similarity_score);
  },

  getCleanupHistory: async () => {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .in('action', ['FUSION', 'GROUP_ADD', 'GROUP_REMOVE', 'UNMERGE', 'IGNORE_MATCH', 'RESTORE_MATCH'])
      .order('timestamp', { ascending: false })
      .limit(100);

    if (error) throw error;
    return data || [];
  },

  getIgnoredMatches: async (): Promise<IgnoredMaterialMatch[]> => {
    const { data, error } = await supabase
      .from('ignored_material_matches')
      .select(`
        id,
        target_id,
        source_id,
        created_at,
        target:materials!ignored_material_matches_target_id_fkey(name, code),
        source:materials!ignored_material_matches_source_id_fkey(name, code)
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []) as unknown as IgnoredMaterialMatch[];
  },

  getMaterialsByIds: async (ids: string[]): Promise<Material[]> => {
    if (ids.length === 0) return [];
    const { data, error } = await supabase
      .from('materials')
      .select('*')
      .in('id', ids);

    if (error) throw error;
    return (data || []) as Material[];
  },

  resolveMaterialsUnified: async (
    action: 'merge' | 'group' | 'unmerge',
    targetMaterialId: string,
    sourceMaterialIds: string[]
  ): Promise<void> => {
    const { error } = await supabase.rpc('resolve_materials_unified', {
      p_action: action,
      p_target_material_id: targetMaterialId,
      p_source_material_ids: sourceMaterialIds,
    });
    if (error) throw error;
  },

  ignoreMatch: async (
    targetId: string,
    sourceId: string,
    targetName: string,
    sourceName: string
  ): Promise<void> => {
    const { error } = await supabase.from('ignored_material_matches').insert({
      target_id: targetId,
      source_id: sourceId,
    });
    if (error) throw error;

    await logAudit('IGNORE_MATCH', {
      table: 'materials',
      record_id: sourceId,
      target_id: targetId,
      description: `Coincidencia ignorada: "${sourceName}" no se fusionará/agrupará con "${targetName}"`,
    });
  },

  restoreIgnoredMatchById: async (match: IgnoredMaterialMatch): Promise<void> => {
    const targetName = match.target?.name || match.target_id;
    const sourceName = match.source?.name || match.source_id;

    const { error } = await supabase
      .from('ignored_material_matches')
      .delete()
      .eq('id', match.id);
    if (error) throw error;

    await logAudit('RESTORE_MATCH', {
      table: 'materials',
      record_id: match.source_id,
      target_id: match.target_id,
      description: `Coincidencia restaurada: "${sourceName}" vuelve a estar disponible para comparar con "${targetName}"`,
    });
  },

  undoIgnoreMatch: async (targetId: string, sourceId: string): Promise<void> => {
    const { data: matches, error: fetchErr } = await supabase
      .from('ignored_material_matches')
      .select(`
        id,
        target:materials!ignored_material_matches_target_id_fkey(name),
        source:materials!ignored_material_matches_source_id_fkey(name)
      `)
      .eq('target_id', targetId)
      .eq('source_id', sourceId)
      .limit(1);

    if (fetchErr) throw fetchErr;
    const match = matches?.[0] as
      | {
          target?: { name?: string | null } | Array<{ name?: string | null }> | null;
          source?: { name?: string | null } | Array<{ name?: string | null }> | null;
        }
      | undefined;

    const { error } = await supabase
      .from('ignored_material_matches')
      .delete()
      .eq('target_id', targetId)
      .eq('source_id', sourceId);
    if (error) throw error;

    const targetName =
      (Array.isArray(match?.target) ? match.target[0]?.name : match?.target?.name) || targetId;
    const sourceName =
      (Array.isArray(match?.source) ? match.source[0]?.name : match?.source?.name) || sourceId;

    await logAudit('RESTORE_MATCH', {
      table: 'materials',
      record_id: sourceId,
      target_id: targetId,
      description: `Coincidencia restaurada (deshacer ignorar): "${sourceName}" vuelve a estar disponible para comparar con "${targetName}"`,
    });
  },
};

export default MaterialCleanupService;
