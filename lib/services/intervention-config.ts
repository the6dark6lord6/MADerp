import { db } from '@/lib/db';
import { incident, interventionTimingConfig } from '@/db/schema';
import { eq, isNull } from 'drizzle-orm';

export interface TimingConfig {
  poolTotalMinutes: number;
  diagnosticMinutes: number;
  diagnosticToleranceMinutes: number;
  repairMinutes: number;
  repairToleranceMinutes: number;
  finalizationMinutes: number;
}

export const DEFAULT_TIMING_CONFIG: TimingConfig = {
  poolTotalMinutes: 90,
  diagnosticMinutes: 30,
  diagnosticToleranceMinutes: 10,
  repairMinutes: 45,
  repairToleranceMinutes: 15,
  finalizationMinutes: 15,
};

async function fetchConfigByType(interventionTypeId?: string | null) {
  if (!interventionTypeId) {
    const [globalConfig] = await db
      .select()
      .from(interventionTimingConfig)
      .where(isNull(interventionTimingConfig.interventionTypeId))
      .limit(1);
    return globalConfig ?? null;
  }

  const [typeConfig] = await db
    .select()
    .from(interventionTimingConfig)
    .where(eq(interventionTimingConfig.interventionTypeId, interventionTypeId))
    .limit(1);

  if (typeConfig) {
    return typeConfig;
  }

  const [globalConfig] = await db
    .select()
    .from(interventionTimingConfig)
    .where(isNull(interventionTimingConfig.interventionTypeId))
    .limit(1);
  return globalConfig ?? null;
}

export async function getTimingConfigForIncident(incidentRecord: typeof incident.$inferSelect) {
  const config = await fetchConfigByType(incidentRecord.interventionTypeId);
  if (!config) {
    return DEFAULT_TIMING_CONFIG;
  }

  return {
    poolTotalMinutes: config.poolTotalMinutes ?? DEFAULT_TIMING_CONFIG.poolTotalMinutes,
    diagnosticMinutes: config.diagnosticMinutes ?? DEFAULT_TIMING_CONFIG.diagnosticMinutes,
    diagnosticToleranceMinutes:
      config.diagnosticToleranceMinutes ?? DEFAULT_TIMING_CONFIG.diagnosticToleranceMinutes,
    repairMinutes: config.repairMinutes ?? DEFAULT_TIMING_CONFIG.repairMinutes,
    repairToleranceMinutes:
      config.repairToleranceMinutes ?? DEFAULT_TIMING_CONFIG.repairToleranceMinutes,
    finalizationMinutes: config.finalizationMinutes ?? DEFAULT_TIMING_CONFIG.finalizationMinutes,
  };
}

