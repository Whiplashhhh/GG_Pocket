import { nextTick } from 'vue'
import {
  createRouter,
  createWebHistory,
  type RouteLocationNormalized,
  type RouteRecordRaw,
} from 'vue-router'

import { authStateQuery } from '@/api/auth'
import { queryClient } from '@/api/queryClient'
import { i18n } from '@/i18n'
import type { Role } from '@/lib/route'
import { reloadOnStaleChunk } from '@/lib/stale-chunk'
import ActuView from '@/views/ActuView.vue'

import { decideNavigation } from './guard'

declare module 'vue-router' {
  interface RouteMeta {
    /** i18n key of the page title (browser tab). */
    titleKey?: Parameters<typeof i18n.global.t>[0]
    /** Shows the floating "Nouvelle séance" button. */
    fab?: boolean
    /** Reachable without being signed in. */
    public?: boolean
    /** Signed-in members are sent to the app instead (welcome, sign-in, registration). */
    guestOnly?: boolean
    /** "bare": no header nor tab bar (welcome, sign-in, onboarding…). */
    layout?: 'app' | 'bare'
    /** Wider content area, for management tables on large screens. */
    wide?: boolean
    /** Lowest role allowed (spec §5); the server checks it again on every call. */
    minRole?: Role
    /**
     * Only once the board has validated the account (D-107); before, the profile says why. The
     * server checks it again on every call.
     */
    validated?: boolean
    /** A sheet over its parent screen (route sheet): the screen under it keeps its scroll. */
    sheet?: boolean
    /** The screen asking an older account for its missing birth date (D-119), and only it. */
    birthDateStep?: boolean
  }
}

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/actu' },
  { path: '/actu', component: ActuView, meta: { titleKey: 'nav.actu', fab: true } },
  {
    path: '/topo',
    component: () => import('@/views/TopoView.vue'),
    meta: { titleKey: 'nav.topo' },
    children: [
      {
        path: 'voies/:id',
        component: () => import('@/views/topo/RouteSheetView.vue'),
        meta: { titleKey: 'routeSheet.title', sheet: true },
      },
    ],
  },
  {
    path: '/topo/archives',
    component: () => import('@/views/topo/TopoArchiveView.vue'),
    meta: { titleKey: 'archives.title' },
    children: [
      {
        path: 'voies/:id',
        component: () => import('@/views/topo/RouteSheetView.vue'),
        meta: { titleKey: 'routeSheet.title', sheet: true },
      },
    ],
  },
  {
    path: '/a-faire',
    component: () => import('@/views/TodoView.vue'),
    meta: { titleKey: 'nav.todo' },
    children: [
      {
        path: 'voies/:id',
        component: () => import('@/views/topo/RouteSheetView.vue'),
        meta: { titleKey: 'routeSheet.title', sheet: true },
      },
    ],
  },
  {
    path: '/planning',
    component: () => import('@/views/PlanningView.vue'),
    meta: { titleKey: 'nav.planning', fab: true },
  },
  {
    path: '/carnet',
    component: () => import('@/views/LogbookView.vue'),
    meta: { titleKey: 'logbook.title' },
  },
  {
    path: '/annuaire',
    component: () => import('@/views/social/DirectoryView.vue'),
    meta: { titleKey: 'directory.title', validated: true },
  },
  {
    path: '/membres/:id',
    component: () => import('@/views/social/MemberProfileView.vue'),
    meta: { titleKey: 'memberProfile.title', validated: true },
  },
  {
    path: '/membres/:id/carnet',
    component: () => import('@/views/LogbookView.vue'),
    meta: { titleKey: 'logbook.friend.docTitle', validated: true },
  },
  {
    path: '/podium',
    component: () => import('@/views/PodiumView.vue'),
    meta: { titleKey: 'nav.podium' },
  },
  // The session sheet takes the whole screen: no header nor tab bar while typing.
  {
    path: '/seance/nouvelle',
    component: () => import('@/views/session/SessionEditorView.vue'),
    meta: { titleKey: 'session.newTitle', layout: 'bare' },
  },
  {
    path: '/seances/:id',
    component: () => import('@/views/session/SessionDetailView.vue'),
    meta: { titleKey: 'session.detailTitle' },
  },
  {
    path: '/seances/:id/modifier',
    component: () => import('@/views/session/SessionEditorView.vue'),
    meta: { titleKey: 'session.editTitle', layout: 'bare' },
  },

  {
    path: '/notifications',
    component: () => import('@/views/NotificationsView.vue'),
    meta: { titleKey: 'notifications.title' },
  },

  // Profile and settings
  {
    path: '/profil',
    component: () => import('@/views/profile/ProfileView.vue'),
    meta: { titleKey: 'profile.title' },
  },
  {
    path: '/profil/modifier',
    component: () => import('@/views/profile/ProfileEditView.vue'),
    meta: { titleKey: 'profileEdit.title' },
  },
  {
    path: '/profil/mot-de-passe',
    component: () => import('@/views/profile/PasswordView.vue'),
    meta: { titleKey: 'password.title' },
  },
  {
    path: '/profil/compte',
    component: () => import('@/views/profile/AccountView.vue'),
    meta: { titleKey: 'account.title' },
  },
  {
    path: '/profil/assurages',
    component: () => import('@/views/profile/BelaysView.vue'),
    meta: { titleKey: 'belays.title' },
  },
  {
    path: '/profil/appareils',
    component: () => import('@/views/profile/DevicesView.vue'),
    meta: { titleKey: 'devices.title' },
  },
  {
    path: '/profil/nouveautes',
    component: () => import('@/views/profile/ReleaseNotesView.vue'),
    meta: { titleKey: 'releaseNotes.title' },
  },
  {
    path: '/profil/notifications',
    component: () => import('@/views/profile/PushSettingsView.vue'),
    meta: { titleKey: 'push.title' },
  },
  {
    path: '/profil/installer',
    component: () => import('@/views/profile/InstallView.vue'),
    meta: { titleKey: 'install.title' },
  },

  // Doors of the app, without header nor tabs
  {
    path: '/accueil',
    component: () => import('@/views/auth/WelcomeView.vue'),
    meta: { titleKey: 'welcome.title', public: true, guestOnly: true, layout: 'bare' },
  },
  {
    path: '/connexion',
    component: () => import('@/views/auth/LoginView.vue'),
    meta: { titleKey: 'login.title', public: true, guestOnly: true, layout: 'bare' },
  },
  {
    path: '/inscription',
    component: () => import('@/views/auth/RegisterView.vue'),
    meta: { titleKey: 'register.title', public: true, guestOnly: true, layout: 'bare' },
  },
  {
    path: '/nouveau-mot-de-passe',
    component: () => import('@/views/auth/ResetPasswordView.vue'),
    meta: { titleKey: 'reset.title', public: true, layout: 'bare' },
  },
  {
    path: '/tes-donnees',
    component: () => import('@/views/auth/PrivacyView.vue'),
    meta: { titleKey: 'privacy.title', public: true, layout: 'bare' },
  },
  {
    path: '/date-de-naissance',
    component: () => import('@/views/auth/BirthDateView.vue'),
    meta: { titleKey: 'birthDateStep.title', layout: 'bare', birthDateStep: true },
  },
  {
    path: '/premiers-pas/:step(photo|infos|voie|installer)',
    component: () => import('@/views/onboarding/OnboardingView.vue'),
    meta: { titleKey: 'welcome.title', layout: 'bare' },
  },

  // Management space (spec §8.10, §8.11)
  {
    path: '/gestion',
    component: () => import('@/views/management/ManagementLayout.vue'),
    meta: { titleKey: 'management.title', minRole: 'SETTER', wide: true },
    children: [
      {
        path: '',
        component: () => import('@/views/management/ManagementHomeView.vue'),
        meta: { titleKey: 'management.title', minRole: 'SETTER', wide: true },
      },
      {
        path: 'voies',
        component: () => import('@/views/management/RoutesManagementView.vue'),
        meta: { titleKey: 'management.routes', minRole: 'SETTER', wide: true },
      },
      {
        path: 'voies/nouvelle',
        component: () => import('@/views/management/RouteFormView.vue'),
        meta: { titleKey: 'routeForm.createTitle', minRole: 'SETTER', wide: true },
      },
      {
        path: 'voies/:id/modifier',
        component: () => import('@/views/management/RouteFormView.vue'),
        meta: { titleKey: 'management.routes', minRole: 'SETTER', wide: true },
      },
      {
        path: 'derniere-chance',
        component: () => import('@/views/management/LastChanceManagementView.vue'),
        meta: { titleKey: 'lastChanceAdmin.title', minRole: 'SETTER', wide: true },
      },
      {
        path: 'frequentation',
        component: () => import('@/views/management/AttendanceView.vue'),
        meta: { titleKey: 'attendance.title', minRole: 'SETTER', wide: true },
      },
      {
        path: 'bilan-du-topo',
        component: () => import('@/views/management/TopoReviewView.vue'),
        meta: { titleKey: 'topoReview.title', minRole: 'SETTER', wide: true },
      },
      {
        path: 'membres',
        component: () => import('@/views/management/MembersView.vue'),
        meta: { titleKey: 'members.title', minRole: 'BOARD', wide: true },
      },
      {
        path: 'membres/:id',
        component: () => import('@/views/management/MemberDetailView.vue'),
        meta: { titleKey: 'members.title', minRole: 'BOARD', wide: true },
      },
      {
        path: 'moderation',
        component: () => import('@/views/management/ModerationView.vue'),
        meta: { titleKey: 'moderation.title', minRole: 'BOARD', wide: true },
      },
      {
        path: 'journal',
        component: () => import('@/views/management/AuditView.vue'),
        meta: { titleKey: 'audit.title', minRole: 'BOARD', wide: true },
      },
      {
        path: 'fermetures',
        component: () => import('@/views/management/ClosedDaysView.vue'),
        meta: { titleKey: 'closedDays.title', minRole: 'BOARD', wide: true },
      },
      {
        path: 'ambiances',
        component: () => import('@/views/management/EventThemesView.vue'),
        meta: { titleKey: 'eventThemes.title', minRole: 'BOARD', wide: true },
      },
      {
        path: 'podium',
        component: () => import('@/views/management/RankingSettingsView.vue'),
        meta: { titleKey: 'rankingSettings.title', minRole: 'BOARD', wide: true },
      },
      {
        path: 'codes',
        component: () => import('@/views/management/RegistrationCodesView.vue'),
        meta: { titleKey: 'codes.title', minRole: 'ADMIN', wide: true },
      },
      {
        path: 'club',
        component: () => import('@/views/management/ClubConfigView.vue'),
        meta: { titleKey: 'clubConfig.title', minRole: 'ADMIN', wide: true },
      },
      {
        path: 'guide',
        component: () => import('@/views/management/ClubGuideView.vue'),
        meta: { titleKey: 'clubGuide.title', minRole: 'SETTER', wide: true },
      },
    ],
  },

  ...(import.meta.env.DEV
    ? [
        {
          path: '/dev/galerie',
          component: () => import('@/views/dev/GalleryView.vue'),
          meta: { titleKey: 'gallery.title', public: true },
        } satisfies RouteRecordRaw,
      ]
    : []),
  {
    path: '/:pathMatch(.*)*',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { titleKey: 'notFound.title', public: true },
  },
]

/** A sheet opening or closing over the screen it belongs to (the topo and its route sheet). */
function overSameScreen(to: RouteLocationNormalized, from: RouteLocationNormalized): boolean {
  return (
    (to.meta.sheet === true || from.meta.sheet === true) &&
    to.matched[0] !== undefined &&
    to.matched[0] === from.matched[0]
  )
}

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  // Opening or closing a sheet leaves the screen under it where it was.
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- its replacement only exists in vue-router/experimental
  scrollBehavior: (to, from, savedPosition) =>
    overSameScreen(to, from) ? false : (savedPosition ?? { top: 0 }),
})

router.beforeEach(async (to) => {
  // Whatever is cached is good enough: sign-ins, sign-outs and 401s keep it up to date.
  // Unreachable or failing server: navigate anyway, the app shell shows what went wrong.
  const state = await queryClient
    .query({ ...authStateQuery, staleTime: 'static' })
    .catch(() => 'unknown' as const)
  return decideNavigation(to, state)
})

// A screen's code went missing with a release (installed app left open): load the page afresh.
router.onError((error, to) => {
  reloadOnStaleChunk(error, to.fullPath)
})

router.afterEach((to, from) => {
  const appName = i18n.global.t('app.name')
  document.title = to.meta.titleKey ? `${i18n.global.t(to.meta.titleKey)} · ${appName}` : appName

  // After an in-app navigation, move focus to the new content so screen readers announce it.
  // Not on the first load: the browser already starts at the top of the page.
  // A sheet manages its own focus (and gives it back when it closes).
  if (from.matched.length > 0 && to.path !== from.path && !overSameScreen(to, from)) {
    void nextTick(() => document.getElementById('contenu')?.focus({ preventScroll: true }))
  }
})
