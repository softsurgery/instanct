import type { ResponseUserDto } from "api-client";
import type { Filter } from "@/stores/userExploreFilterStore";

const matchesAny = (targets: number[], values: number[]) =>
  values.some((value) => targets.includes(value));

export const getExploreFilterCount = (filters: Filter): number =>
  (filters.industry?.length ?? 0) + (filters.objectives?.length ?? 0);

export const getUserIndustryIds = (user: ResponseUserDto): number[] =>
  (user.industries ?? []).map((industry) => industry.id);

export const getUserObjectiveIds = (user: ResponseUserDto): number[] =>
  user.activeSession
    ? (user.activeSession.payload?.objectives ?? [])
    : (user.sessions ?? []).flatMap(
        (session) => session.payload?.objectives ?? [],
      );

export const matchesExploreFilters = (
  filters: Filter,
  userIndustryIds: number[],
  userObjectiveIds: number[],
): boolean => {
  const industryTargets = filters.industry ?? [];
  const objectiveTargets = filters.objectives ?? [];
  const hasIndustryFilter = industryTargets.length > 0;
  const hasObjectiveFilter = objectiveTargets.length > 0;

  if (!hasIndustryFilter && !hasObjectiveFilter) {
    return true;
  }

  const industryMatches =
    hasIndustryFilter && matchesAny(industryTargets, userIndustryIds);
  const objectiveMatches =
    hasObjectiveFilter && matchesAny(objectiveTargets, userObjectiveIds);

  if (hasIndustryFilter && hasObjectiveFilter) {
    return filters.matchAny
      ? industryMatches || objectiveMatches
      : industryMatches && objectiveMatches;
  }

  return hasIndustryFilter ? industryMatches : objectiveMatches;
};

export const matchesExploreUser = (
  user: ResponseUserDto,
  filters: Filter,
  currentUserId?: ResponseUserDto["id"] | null,
): boolean =>
  user.id !== currentUserId &&
  matchesExploreFilters(
    filters,
    getUserIndustryIds(user),
    getUserObjectiveIds(user),
  );

export const filterExploreUsers = (
  users: ResponseUserDto[],
  filters: Filter,
  currentUserId?: ResponseUserDto["id"] | null,
): ResponseUserDto[] =>
  users.filter((user) => matchesExploreUser(user, filters, currentUserId));
