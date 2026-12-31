import { Armchair, CircleAlert, CircleCheck, DoorOpen, type LucideIcon, Ruler } from 'lucide-react';
import type { ReactNode } from 'react';
import { PropertiesPanel } from '@/components/properties/PropertiesPanel';
import { FurniturePanel } from '@/features/furniture/FurniturePanel';
import { ChecksPanel } from '@/features/measurements/IssueList';
import { OpeningsPanel } from '@/features/openings/OpeningsPanel';
import { RoomPanel } from '@/features/room-setup/RoomPanel';
import type { StringKey } from '@/i18n/strings';
import { type PanelId, useEditor } from '@/store/editor';
import { useIssues } from '@/store/selectors';

export const PANELS: Record<PanelId, { label: StringKey; icon: LucideIcon }> = {
  furniture: { label: 'furniture', icon: Armchair }, room: { label: 'room', icon: Ruler }, openings: { label: 'openings', icon: DoorOpen },
  checks: { label: 'checks', icon: CircleCheck }, properties: { label: 'properties', icon: Ruler },
};

/** `close` runs after a choice that should reveal the room again; only the phone sheet passes it. */
export function PanelBody({ id, close }: { id: PanelId; close?: () => void }): ReactNode {
  const setPanel = useEditor((s) => s.setPanel);
  switch (id) {
    case 'furniture': return <FurniturePanel {...(close ? { onAdded: close } : {})} />;
    case 'room': return <RoomPanel />;
    case 'openings': return <OpeningsPanel {...(close ? { onPick: () => setPanel('properties') } : {})} />;
    case 'checks': return <ChecksPanel {...(close ? { onPick: close } : {})} />;
    case 'properties': return <PropertiesPanel />;
  }
}

export function useChecksBadge(): { icon: LucideIcon; tone: string; errors: number; warnings: number } {
  const issues = useIssues();
  const errors = issues.filter((i) => i.severity === 'error').length;
  const warnings = issues.length - errors;
  return { errors, warnings, icon: issues.length ? CircleAlert : CircleCheck, tone: errors ? 'text-bad' : warnings ? 'text-warn' : 'text-ok' };
}
