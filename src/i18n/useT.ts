import { useMemo } from 'react';
import { CATALOG, type CatalogKind } from '@/domain/models/catalog';
import type { FurnitureItem, Opening } from '@/domain/models/project';
import type { Issue } from '@/domain/validation/validate';
import { useEditor } from '@/store/editor';
import { CATEGORY_NAMES, ISSUE_TEXT, KIND_NAMES, STRINGS, type Lang, type StringKey, WALL_NAMES, fill } from './strings';

const KINDS = new Set<string>(CATALOG.map((c) => c.kind));

export function itemName(item: Pick<FurnitureItem, 'name' | 'kind' | 'category'>, lang: Lang): string {
  if (item.name) return item.name;
  return KINDS.has(item.kind) ? KIND_NAMES[lang][item.kind as CatalogKind] : CATEGORY_NAMES[lang][item.category];
}

export function useT() {
  const lang = useEditor((s) => s.lang);
  return useMemo(() => ({
    lang,
    dir: lang === 'ar' ? ('rtl' as const) : ('ltr' as const),
    t: (key: StringKey, params?: Record<string, string | number>) => fill(STRINGS[lang][key], params),
    categories: CATEGORY_NAMES[lang],
    walls: WALL_NAMES[lang],
    kinds: KIND_NAMES[lang],
    itemName: (item: Pick<FurnitureItem, 'name' | 'kind' | 'category'>) => itemName(item, lang),
    issueText: (issue: Issue, items: readonly FurnitureItem[], openings: readonly Opening[]) => {
      const names = [
        ...issue.itemIds.map((id) => items.find((i) => i.id === id)).filter((i) => i !== undefined).map((i) => itemName(i, lang)),
        ...issue.openingIds.map((id) => openings.find((o) => o.id === id)).filter((o) => o !== undefined).map((o) => STRINGS[lang][o.type]),
      ];
      return fill(ISSUE_TEXT[lang][issue.code], {
        a: names[0] ?? '', b: names[1] ?? '', cm: Math.max(1, Math.round(issue.cm ?? 0)) * (issue.cm === 0 ? 0 : 1), needed: issue.needed ?? 0,
      });
    },
  }), [lang]);
}
