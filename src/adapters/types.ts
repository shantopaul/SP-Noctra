import type { ThemePalette } from '../shared/types';
import type { TransformMode } from '../content/style-generator';

/**
 * Curated adapter contract for notorious edge cases that the generic engine should protect
 * without bloating rules with hundreds of hardcoded sites.
 */
export interface SiteAdapter {
  readonly id: string;
  readonly name: string;
  /** Matches the current document URL. */
  matches(url: URL): boolean;
  /** Optional safe mode override (e.g., 'conservative' for complex canvas editors). */
  readonly preferredMode?: TransformMode;
  /** Optional selectors whose subtrees must be left completely untouched by inline transforms. */
  readonly protectedSelectors?: readonly string[];
  /** Optional extra scoped CSS appended inside `@media not print` while active. */
  getExtraCss?(palette: ThemePalette): string;
}
