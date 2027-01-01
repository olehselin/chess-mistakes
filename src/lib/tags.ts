import { DEFAULT_TAGS, FOCUS_TIPS, customTagTip } from '../constants/labels';
import type { Tag } from '../types';

export type TagResolver = (id: string) => Tag;

export const MAX_TAG_LENGTH = 120;
export const MAX_NOTE_LENGTH = 1000;
const CUSTOM_TAG_PREFIX = 'custom:';

export const normalizeTagLabel = (label: string): string =>
  label.trim().replace(/\s+/g, ' ').slice(0, MAX_TAG_LENGTH);

/**
 * Custom tag ids are derived from the label, so the cloud can store custom tags
 * as plain `string[]` and mistakes still reference a stable `tagId`.
 */
export const customTagId = (label: string): string =>
  `${CUSTOM_TAG_PREFIX}${normalizeTagLabel(label).toLowerCase()}`;

export const customTagFromLabel = (label: string): Tag => ({
  id: customTagId(label),
  label: normalizeTagLabel(label),
  custom: true,
});

/** Labels → unique custom tags. */
export function customTagsFromLabels(labels: readonly string[]): Tag[] {
  const map = new Map<string, Tag>();
  for (const l of labels) {
    const tag = customTagFromLabel(l);
    if (tag.label && !map.has(tag.id)) map.set(tag.id, tag);
  }
  return [...map.values()];
}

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
