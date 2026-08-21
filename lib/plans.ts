export const PLAN_LIMITS = {
  solo: { maxProfessionals: 1, label: "Solo", priceCents: 990 },
  equipe: { maxProfessionals: 3, label: "Equipe", priceCents: 1990 },
  ilimitado: { maxProfessionals: Infinity, label: "Ilimitado", priceCents: 2990 },
} as const;

export type Plan = keyof typeof PLAN_LIMITS;

export function canAddTeamMember(plan: Plan, currentCount: number) {
  return currentCount < PLAN_LIMITS[plan].maxProfessionals;
}
