import { DEFAULT_TAGS, FOCUS_TIPS, customTagTip } from '../constants/labels';
import type { Tag } from '../types';

export type TagResolver = (id: string) => Tag;

export function buildTagMap(customTags: readonly Tag[]): Map<string, Tag> {
  const map = new Map<string, Tag>();
  for (const t of DEFAULT_TAGS) map.set(t.id, t);
  for (const t of customTags) map.set(t.id, t);
  return map;
}

export function resolveTagFrom(map: Map<string, Tag>, id: string): Tag {
  return map.get(id) ?? { id, label: 'Видалений тег', custom: true };
}

export function getFocusTip(tag: Tag): string {
  return FOCUS_TIPS[tag.id] ?? customTagTip(tag.label);
}
