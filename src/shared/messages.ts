import { isGlobalMode, isSiteMode } from './schema';
import { isThemeId } from './themes';
import type {
  ComfortSettings,
  DetectionClassification,
  GlobalMode,
  Settings,
  SiteMode,
  StorageStatus,
  TabEngineState,
  ThemeId,
} from './types';

export type ExtensionMessage =
  | { type: 'SPN_GET_SETTINGS' }
  | { type: 'SPN_GET_STORAGE_STATUS' }
  | { type: 'SPN_GET_TAB_STATE'; tabId?: number }
  | { type: 'SPN_QUERY_ENGINE_STATE' }
  | { type: 'SPN_TOGGLE_SITE'; tabId?: number; origin?: string }
  | { type: 'SPN_SET_GLOBAL_MODE'; mode: GlobalMode }
  | { type: 'SPN_SET_THEME'; themeId: ThemeId; origin?: string }
  | { type: 'SPN_SET_COMFORT'; comfort: Partial<ComfortSettings>; origin?: string }
  | { type: 'SPN_SET_SITE_MODE'; origin: string; mode: SiteMode }
  | { type: 'SPN_DELETE_SITE_RULE'; origin: string }
  | { type: 'SPN_CLEAR_SITE_RULES' }
  | { type: 'SPN_UPDATE_SETTINGS'; settings: Settings }
  | { type: 'SPN_RESET_SETTINGS' }
  | {
      type: 'SPN_REPORT_DETECTION';
      origin: string;
      detected: DetectionClassification;
      confidence: number;
      lowConfidence: boolean;
      active: boolean;
      statusMessage: string;
    }
  | { type: 'SPN_APPLY_STATE'; settings: Settings; scheduleActive: boolean };

export type MessageResponse =
  | { ok: true; settings?: Settings; tabState?: TabEngineState; storageStatus?: StorageStatus }
  | { ok: false; error: string };

const KNOWN_TYPES = new Set<string>([
  'SPN_GET_SETTINGS',
  'SPN_GET_STORAGE_STATUS',
  'SPN_GET_TAB_STATE',
  'SPN_QUERY_ENGINE_STATE',
  'SPN_TOGGLE_SITE',
  'SPN_SET_GLOBAL_MODE',
  'SPN_SET_THEME',
  'SPN_SET_COMFORT',
  'SPN_SET_SITE_MODE',
  'SPN_DELETE_SITE_RULE',
  'SPN_CLEAR_SITE_RULES',
  'SPN_UPDATE_SETTINGS',
  'SPN_RESET_SETTINGS',
  'SPN_REPORT_DETECTION',
  'SPN_APPLY_STATE',
]);

function isObj(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isClassification(value: unknown): value is DetectionClassification {
  return value === 'light' || value === 'dark' || value === 'mixed';
}

export function isExtensionMessage(value: unknown): value is ExtensionMessage {
  if (!isObj(value) || typeof value['type'] !== 'string') return false;
  const type = value['type'];
  if (!KNOWN_TYPES.has(type)) return false;

  switch (type) {
    case 'SPN_GET_SETTINGS':
    case 'SPN_GET_STORAGE_STATUS':
    case 'SPN_QUERY_ENGINE_STATE':
    case 'SPN_CLEAR_SITE_RULES':
    case 'SPN_RESET_SETTINGS':
      return true;
    case 'SPN_GET_TAB_STATE':
      return value['tabId'] === undefined || typeof value['tabId'] === 'number';
    case 'SPN_TOGGLE_SITE':
      return (
        (value['tabId'] === undefined || typeof value['tabId'] === 'number') &&
        (value['origin'] === undefined || typeof value['origin'] === 'string')
      );
    case 'SPN_SET_GLOBAL_MODE':
      return isGlobalMode(value['mode']);
    case 'SPN_SET_THEME':
      return (
        isThemeId(value['themeId']) &&
        (value['origin'] === undefined || typeof value['origin'] === 'string')
      );
    case 'SPN_SET_COMFORT':
      return (
        isObj(value['comfort']) &&
        (value['origin'] === undefined || typeof value['origin'] === 'string')
      );
    case 'SPN_SET_SITE_MODE':
      return typeof value['origin'] === 'string' && isSiteMode(value['mode']);
    case 'SPN_DELETE_SITE_RULE':
      return typeof value['origin'] === 'string';
    case 'SPN_UPDATE_SETTINGS':
      return isObj(value['settings']);
    case 'SPN_REPORT_DETECTION':
      return (
        typeof value['origin'] === 'string' &&
        isClassification(value['detected']) &&
        typeof value['confidence'] === 'number' &&
        typeof value['lowConfidence'] === 'boolean' &&
        typeof value['active'] === 'boolean' &&
        typeof value['statusMessage'] === 'string'
      );
    case 'SPN_APPLY_STATE':
      return isObj(value['settings']) && typeof value['scheduleActive'] === 'boolean';
    default:
      return false;
  }
}
