import {
  BookOpen,
  CalendarOff,
  ChartColumn,
  ClipboardList,
  Grid3x3,
  Hourglass,
  MessageSquareWarning,
  Route,
  Settings2,
  Snowflake,
  Ticket,
  Trophy,
  Users,
} from 'lucide-vue-next'
import type { Component } from 'vue'

import type { Role } from '@/lib/route'

/** Sections of the management space, each with the lowest role allowed (spec §5). */
export interface ManagementSection {
  to: string
  labelKey:
    | 'management.routes'
    | 'management.lastChance'
    | 'management.attendance'
    | 'management.topoReview'
    | 'management.members'
    | 'management.moderation'
    | 'management.audit'
    | 'management.closedDays'
    | 'management.eventThemes'
    | 'management.ranking'
    | 'management.codes'
    | 'management.club'
    | 'management.guide'
  icon: Component
  minRole: Role
  /** Not built yet: shown as coming soon. */
  soon?: boolean
}

export const SECTIONS: readonly ManagementSection[] = [
  { to: '/gestion/voies', labelKey: 'management.routes', icon: Route, minRole: 'SETTER' },
  {
    to: '/gestion/derniere-chance',
    labelKey: 'management.lastChance',
    icon: Hourglass,
    minRole: 'SETTER',
  },
  {
    to: '/gestion/frequentation',
    labelKey: 'management.attendance',
    icon: ChartColumn,
    minRole: 'SETTER',
  },
  {
    to: '/gestion/bilan-du-topo',
    labelKey: 'management.topoReview',
    icon: Grid3x3,
    minRole: 'SETTER',
  },
  { to: '/gestion/membres', labelKey: 'management.members', icon: Users, minRole: 'BOARD' },
  {
    to: '/gestion/moderation',
    labelKey: 'management.moderation',
    icon: MessageSquareWarning,
    minRole: 'BOARD',
  },
  { to: '/gestion/journal', labelKey: 'management.audit', icon: ClipboardList, minRole: 'BOARD' },
  {
    to: '/gestion/fermetures',
    labelKey: 'management.closedDays',
    icon: CalendarOff,
    minRole: 'BOARD',
  },
  {
    to: '/gestion/ambiances',
    labelKey: 'management.eventThemes',
    icon: Snowflake,
    minRole: 'BOARD',
  },
  { to: '/gestion/podium', labelKey: 'management.ranking', icon: Trophy, minRole: 'BOARD' },
  { to: '/gestion/codes', labelKey: 'management.codes', icon: Ticket, minRole: 'ADMIN' },
  { to: '/gestion/club', labelKey: 'management.club', icon: Settings2, minRole: 'ADMIN' },
  { to: '/gestion/guide', labelKey: 'management.guide', icon: BookOpen, minRole: 'SETTER' },
]
