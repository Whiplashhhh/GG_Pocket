import type { Page, Route } from '@playwright/test'

import type { components } from '../src/api/schema'
import { clubToday, isMinor, needsParentalConsent } from '../src/lib/age'

import { FakeSessions } from './fakeSessions'
import { FakeSocial, seniorityOf } from './fakeSocial'
import { FakeTopo } from './fakeTopo'

type Schemas = components['schemas']
type Role = Schemas['CurrentMember']['role']

/**
 * A small in-memory GG Pocket API for the end-to-end tests (DECISIONS D-040): members, codes,
 * sessions, the CSRF check, and a clock the test moves forward. One browser context per test, so
 * "the browser's session" is kept here rather than in a cookie (WebKit does not show cookies added
 * by the test runner to localhost pages). The real
 * rules live in the backend and its integration tests; this only behaves the same at the surface.
 */
export interface FakeMember {
  id: string
  nickname: string
  firstName: string
  lastName: string
  password: string
  role: Role
  status: 'ACTIVE' | 'DISABLED'
  /** False while the board has not validated the account (D-107). */
  validated: boolean
  declaredLicensed?: boolean
  joinNote?: string
  email?: string
  birthDate?: string
  parentalConsent: boolean
  showAge: boolean
  appearsInRankings: boolean
  /** "Je participe au fil du club" (D-120). */
  inClubFeed?: boolean
  clubArrivalYear?: number
  climbingSinceYear?: number
  bio?: string
  avatarUrl?: string
  favoriteRouteId?: string
  registeredAt: string
  lastSeenAt?: string
  /** Put to sleep after a year without a visit (D-119). */
  dormantSince?: string
}

interface FakeSession {
  memberId: string
  remembered: boolean
  signedInAt: number
  lastActiveAt: number
}

const CSRF_COOKIE = 'XSRF-TOKEN'
const CSRF_TOKEN = 'jeton-csrf'
const DAY = 24 * 3600 * 1000
const REMEMBERED_INACTIVITY = 180 * DAY
const BROWSER_SESSION_INACTIVITY = DAY / 2
const ROLES: Role[] = ['CLIMBER', 'SETTER', 'BOARD', 'ADMIN']

/** 1×1 orange pixel, served as every uploaded photo. */
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8n8DwHwAFhwJ/lyIPWwAAAABJRU5ErkJggg==',
  'base64',
)

type AuditAction = Schemas['AuditEntry']['action']

/** What an audited action is about, as the backend records it. */
function targetOf(action: AuditAction): Schemas['AuditEntry']['targetType'] {
  if (action.startsWith('REGISTRATION')) return 'REGISTRATION_CODE'
  if (action === 'ROUTE_COMMENT_DELETED') return 'ROUTE_COMMENT'
  if (action.startsWith('ROUTE')) return 'ROUTE'
  if (action.startsWith('CLUB_SECTOR')) return 'SECTOR'
  if (action.startsWith('CLUB_CORD')) return 'CORD'
  if (action.startsWith('CLUB_HOLD_COLOR')) return 'HOLD_COLOR'
  if (action.startsWith('CLUB_DAYS')) return 'CLOSED_DAY'
  if (action === 'CLUB_THEME_UPDATED') return 'EVENT_THEME'
  if (action === 'CLUB_RANKING_UPDATED') return 'RANKING'
  return 'MEMBER'
}

const problem = (status: number, code: string) => ({
  status,
  contentType: 'application/problem+json',
  body: JSON.stringify({ status, code }),
})

export class FakeClub {
  /** Moved forward by tests to simulate time passing (sessions, invitations). */
  now = Date.parse('2026-10-20T08:00:00Z')

  readonly members: FakeMember[] = []
  readonly codes: Schemas['RegistrationCode'][] = []
  readonly audit: Schemas['AuditEntry'][] = []
  readonly resetTokens = new Map<string, string>()
  private readonly sessions = new Map<string, FakeSession>()
  /** The session of the browser under test, as its cookie would carry it. */
  private browserSession: string | undefined
  private sequence = 0
  /** Sectors, routes, comments, favourites… (phase 3). */
  readonly topo = new FakeTopo(
    () => this.nextId(),
    () => this.now,
    () => this.members,
    (actor, action, target) => {
      this.record(actor, action, target)
    },
  )
  /** Sessions and their ascents (phase 4); the topo reads their figures. */
  readonly climbs = new FakeSessions(
    () => this.nextId(),
    () => this.now,
    this.topo,
  )
  /** Friendships, the directory and public profiles (phase 5). */
  readonly social = new FakeSocial(
    () => this.now,
    () => this.members,
    this.topo,
    this.climbs,
  )

  /** The bell of each member (D-128): set by the tests, newest first; and when it was last opened. */
  readonly notifications = new Map<string, Schemas['Notification'][]>()
  readonly notificationsSeenAt = new Map<string, number>()

  /** The Christmas theme as the board set it (D-132): off, every effect picked. */
  eventTheme: Omit<Schemas['EventTheme'], 'activeToday'> = {
    theme: 'CHRISTMAS',
    enabled: false,
    effects: ['SNOW', 'HATS', 'LIGHTS', 'BANNER', 'CELEBRATION'],
  }

  private themeActive(): boolean {
    const today = new Date(this.now).toISOString().slice(0, 10)
    const { enabled, startsOn, endsOn } = this.eventTheme
    return (
      enabled &&
      (startsOn === undefined || startsOn <= today) &&
      (endsOn === undefined || endsOn >= today)
    )
  }

  /** The server's VAPID key: push off when undefined (D-130). */
  pushKey: string | undefined = undefined
  readonly pushPreferences = new Map<string, Schemas['PushPreferences']>()

  /** Something happened to {@code member}, {@code minutesAgo} minutes ago. */
  notify(
    member: FakeMember,
    event: Omit<Schemas['Notification'], 'id' | 'at' | 'unread'>,
    minutesAgo = 5,
  ): void {
    const list = this.notifications.get(member.id) ?? []
    list.push({
      ...event,
      id: this.nextId(),
      at: new Date(this.now - minutesAgo * 60_000).toISOString(),
      unread: false,
    })
    list.sort((a, b) => b.at.localeCompare(a.at))
    this.notifications.set(member.id, list)
  }

  addMember(overrides: Partial<FakeMember> & Pick<FakeMember, 'nickname'>): FakeMember {
    const member: FakeMember = {
      id: this.nextId(),
      firstName: 'Marie',
      lastName: 'Hhh',
      password: 'avant-bras en béton',
      role: 'CLIMBER',
      status: 'ACTIVE',
      validated: true,
      birthDate: '1990-05-14',
      parentalConsent: false,
      showAge: false,
      appearsInRankings: true,
      registeredAt: new Date(this.now - 30 * DAY).toISOString(),
      ...overrides,
    }
    this.members.push(member)
    return member
  }

  addCode(code: string, label = 'Affiche de la salle'): void {
    this.codes.push({
      id: this.nextId(),
      code,
      label,
      useCount: 0,
      active: true,
      state: 'USABLE',
      createdAt: new Date(this.now).toISOString(),
    })
  }

  /** Signs the browser in as this member, like a past sign-in with "Rester connecté". */
  signIn(member: FakeMember): void {
    this.openSession(member, true)
  }

  advance(days: number): void {
    this.now += days * DAY
  }

  async install(page: Page): Promise<void> {
    // The CSRF cookie a real server sets on GET /auth/state, readable by the app's scripts.
    await page.addInitScript(
      ([name, value]) => {
        document.cookie = `${name}=${value}; path=/`
      },
      [CSRF_COOKIE, CSRF_TOKEN],
    )
    await page.route('**/api/v1/**', (route) => this.handle(route))
  }

  private nextId(): string {
    this.sequence += 1
    return `00000000-0000-4000-8000-${this.sequence.toString().padStart(12, '0')}`
  }

  private openSession(member: FakeMember, remembered: boolean): void {
    const token = `session-${this.nextId()}`
    this.sessions.set(token, {
      memberId: member.id,
      remembered,
      signedInAt: this.now,
      lastActiveAt: this.now,
    })
    this.browserSession = token
  }

  /** The member of a live session, extending it like Spring Session does on every request. */
  private current(): FakeMember | undefined {
    const token = this.browserSession
    const session = token === undefined ? undefined : this.sessions.get(token)
    if (token === undefined || session === undefined) {
      return undefined
    }
    const limit = session.remembered ? REMEMBERED_INACTIVITY : BROWSER_SESSION_INACTIVITY
    const member = this.members.find((candidate) => candidate.id === session.memberId)
    if (this.now - session.lastActiveAt > limit || member?.status !== 'ACTIVE') {
      this.sessions.delete(token)
      return undefined
    }
    session.lastActiveAt = this.now
    member.lastSeenAt = new Date(this.now).toISOString()
    return member
  }

  private currentMember(member: FakeMember): Schemas['CurrentMember'] {
    return {
      id: member.id,
      nickname: member.nickname,
      firstName: member.firstName,
      lastName: member.lastName,
      role: member.role,
      validated: member.validated,
      birthDateMissing: member.birthDate === undefined,
      inClubFeed: member.inClubFeed === true && member.validated && member.status === 'ACTIVE',
      ...(member.avatarUrl ? { avatarUrl: member.avatarUrl } : {}),
    }
  }

  private profile(member: FakeMember): Schemas['MyProfile'] {
    return {
      ...this.currentMember(member),
      email: member.email,
      birthDate: member.birthDate,
      showAge: member.showAge,
      parentalConsent: member.parentalConsent,
      appearsInRankings: member.appearsInRankings,
      clubArrivalYear: member.clubArrivalYear,
      seniority: seniorityOf(member.clubArrivalYear, this.now),
      climbingSinceYear: member.climbingSinceYear,
      bio: member.bio,
      favoriteRouteId: member.favoriteRouteId,
      createdAt: member.registeredAt,
    }
  }

  /** Account deletion: the member and their sessions go (the real server hands them over). */
  private remove(member: FakeMember) {
    this.members.splice(this.members.indexOf(member), 1)
    for (const [key, session] of this.sessions) {
      if (session.memberId === member.id) this.sessions.delete(key)
    }
  }

  private summary(member: FakeMember): Schemas['MemberSummary'] {
    return {
      id: member.id,
      nickname: member.nickname,
      firstName: member.firstName,
      lastName: member.lastName,
      role: member.role,
      status: member.status,
      validated: member.validated,
      declaredLicensed: member.declaredLicensed,
      minor: isMinor(member.birthDate ?? '', clubToday(new Date(this.now))),
      registeredAt: member.registeredAt,
      lastSeenAt: member.lastSeenAt,
      dormantSince: member.dormantSince,
      sessionCount: this.climbs.sessions.filter((session) => session.memberId === member.id).length,
    }
  }

  private detail(actor: FakeMember, member: FakeMember): Schemas['MemberDetail'] {
    const self = actor.id === member.id
    const boardReach = ROLES.indexOf(member.role) < ROLES.indexOf('BOARD')
    const manageable = !self && (actor.role === 'ADMIN' || (actor.role === 'BOARD' && boardReach))
    const assignable =
      self || !member.validated
        ? []
        : actor.role === 'ADMIN'
          ? ROLES.filter((role) => role !== member.role)
          : actor.role === 'BOARD' && boardReach
            ? (['TOURIST', 'CLIMBER', 'SETTER'] as Role[]).filter((role) => role !== member.role)
            : []
    return {
      member: this.summary(member),
      email: member.email,
      joinNote: member.joinNote,
      underFifteenWithParentalConsent:
        needsParentalConsent(member.birthDate ?? '', clubToday(new Date(this.now))) &&
        member.parentalConsent,
      clubArrivalYear: member.clubArrivalYear,
      climbingSinceYear: member.climbingSinceYear,
      permissions: {
        assignableRoles: assignable,
        canDisable: manageable && member.status === 'ACTIVE',
        canEnable: manageable && member.status === 'DISABLED',
        canCreateResetLink: manageable && member.status === 'ACTIVE',
        canDelete: !self && (actor.role === 'ADMIN' || (manageable && !member.validated)),
        canValidate: manageable && !member.validated,
      },
    }
  }

  /** ClosedDayService: a range closed (label replaced) or reopened, then every closed day. */
  private closedDays(
    me: FakeMember,
    method: string,
    input: Record<string, unknown> | URLSearchParams,
  ): Schemas['ClosedDay'][] | undefined {
    const read = (key: string) =>
      input instanceof URLSearchParams ? (input.get(key) ?? undefined) : (input[key] as string)
    const all = this.climbs.closedDays
    if (method === 'GET') return [...all].sort((a, b) => a.date.localeCompare(b.date))
    const from = read('from') ?? ''
    const to = read('to') ?? from
    const days: string[] = []
    for (let day = from; day <= to;) {
      days.push(day)
      const next = new Date(`${day}T12:00:00Z`)
      next.setUTCDate(next.getUTCDate() + 1)
      day = next.toISOString().slice(0, 10)
    }
    const range = from === to ? from : `${from} / ${to}`
    if (method === 'DELETE') {
      const before = all.length
      for (const day of days) {
        const index = all.findIndex((closed) => closed.date === day)
        if (index >= 0) all.splice(index, 1)
      }
      if (all.length < before) this.record(me, 'CLUB_DAYS_REOPENED', range)
      return undefined
    }
    const label = read('label')?.trim() || undefined
    for (const day of days) {
      const index = all.findIndex((closed) => closed.date === day)
      if (index >= 0) all.splice(index, 1)
      all.push({ date: day, ...(label === undefined ? {} : { label }) })
    }
    this.record(me, 'CLUB_DAYS_CLOSED', range, undefined, label)
    return [...all].sort((a, b) => a.date.localeCompare(b.date))
  }

  private record(
    actor: Pick<FakeMember, 'id' | 'nickname'>,
    action: Schemas['AuditEntry']['action'],
    target: string,
    before?: string,
    after?: string,
  ) {
    this.audit.unshift({
      id: this.nextId(),
      occurredAt: new Date(this.now).toISOString(),
      actorId: actor.id,
      actorNickname: actor.nickname,
      action,
      targetType: targetOf(action),
      targetLabel: target,
      before,
      after,
    })
  }

  /** Answers one API call; public for the Lighthouse server, which plays the browser's part. */
  async handle(route: Route): Promise<void> {
    const request = route.request()
    const headers = await request.allHeaders()
    const method = request.method()
    const path = new URL(request.url()).pathname.replace('/api/v1', '')
    const body = (): Record<string, unknown> => {
      try {
        return (request.postDataJSON() as Record<string, unknown> | null) ?? {}
      } catch {
        return {}
      }
    }
    const json = (data: unknown, status = 200) => route.fulfill({ status, json: data })
    const fail = (status: number, code: string) => route.fulfill(problem(status, code))

    if (path === '/meta') {
      return json({
        version: '0.0.0',
        environment: 'local',
        branch: 'main',
        commit: '0123456789abcdef',
      })
    }

    // The app must send the CSRF cookie back in the header on every write.
    if (method !== 'GET') {
      if (headers['x-xsrf-token'] !== CSRF_TOKEN) {
        return fail(403, 'CSRF_TOKEN_INVALID')
      }
    }

    if (path === '/auth/state') {
      const member = this.current()
      return json(
        member
          ? { authenticated: true, member: this.currentMember(member) }
          : { authenticated: false },
      )
    }
    if (path === '/auth/login') {
      const { nickname, password, rememberMe } = body() as {
        nickname: string
        password: string
        rememberMe: boolean
      }
      const member = this.members.find(
        (candidate) => candidate.nickname.toLowerCase() === nickname.toLowerCase(),
      )
      if (member?.password !== password) return fail(401, 'BAD_CREDENTIALS')
      if (member.status !== 'ACTIVE')
        return fail(403, member.dormantSince ? 'ACCOUNT_DORMANT' : 'ACCOUNT_DISABLED')
      this.openSession(member, rememberMe)
      return json(this.currentMember(member))
    }
    if (path === '/auth/logout') {
      if (this.browserSession !== undefined) this.sessions.delete(this.browserSession)
      this.browserSession = undefined
      return route.fulfill({ status: 204 })
    }
    if (path === '/auth/registration-code/check' || path === '/auth/register') {
      const sent = body().code
      const typed = (typeof sent === 'string' ? sent : '').replace(/[\s-]/g, '').toUpperCase()
      const code = this.codes.find(
        (candidate) => candidate.code.replace('-', '') === typed && candidate.state === 'USABLE',
      )
      if (code === undefined) return fail(400, 'REGISTRATION_CODE_INVALID')
      if (path.endsWith('/check')) return route.fulfill({ status: 204 })
      const form = body() as Schemas['RegisterRequest']
      if (
        this.members.some((member) => member.nickname.toLowerCase() === form.nickname.toLowerCase())
      ) {
        return fail(409, 'NICKNAME_TAKEN')
      }
      if (form.password.toLowerCase() === 'azertyuiop') return fail(400, 'PASSWORD_TOO_COMMON')
      // Required since D-119.
      if (!form.birthDate) return fail(400, 'VALIDATION_FAILED')
      const note = form.licensed ? undefined : (form.joinNote ?? '').trim()
      if (note !== undefined && (note.length < 10 || note.length > 300))
        return fail(400, 'JOIN_NOTE_REQUIRED')
      const member = this.addMember({
        nickname: form.nickname,
        firstName: form.firstName,
        lastName: form.lastName,
        password: form.password,
        email: form.email,
        birthDate: form.birthDate,
        parentalConsent: form.parentalConsent ?? false,
        registeredAt: new Date(this.now).toISOString(),
        // Club codes open tourist accounts awaiting the board (D-107).
        role: 'TOURIST',
        validated: false,
        declaredLicensed: form.licensed,
        joinNote: note,
      })
      code.useCount += 1
      this.openSession(member, form.rememberMe ?? false)
      return json(this.currentMember(member), 201)
    }
    if (path === '/auth/password-reset/check' || path === '/auth/password-reset') {
      const { token, newPassword } = body() as { token: string; newPassword?: string }
      const member = this.members.find((candidate) => candidate.id === this.resetTokens.get(token))
      if (member === undefined) return fail(400, 'PASSWORD_RESET_LINK_INVALID')
      if (path.endsWith('/check'))
        return json({ firstName: member.firstName, nickname: member.nickname })
      member.password = newPassword ?? ''
      this.resetTokens.delete(token)
      for (const [key, session] of this.sessions) {
        if (session.memberId === member.id) this.sessions.delete(key)
      }
      this.openSession(member, true)
      return json(this.currentMember(member))
    }

    if (path.startsWith('/media/')) {
      return route.fulfill({ status: 200, contentType: 'image/png', body: PIXEL })
    }

    const me = this.current()
    if (me === undefined) return fail(401, 'UNAUTHENTICATED')

    if (path === '/club/theme' && method === 'GET') {
      const { theme, effects, message } = this.eventTheme
      return json(this.themeActive() ? { theme, effects, message } : { effects: [] })
    }

    if (this.climbs.offline && path.startsWith('/sessions') && method !== 'GET') {
      return route.abort('internetdisconnected')
    }
    const search = new URL(request.url()).search
    const climbs = this.climbs.handle(
      me,
      method,
      path + search,
      method === 'GET' ? undefined : body(),
    )
    if (climbs?.kind === 'json') return json(climbs.data, climbs.status)
    if (climbs?.kind === 'empty') return route.fulfill({ status: 204 })
    if (climbs?.kind === 'problem') return fail(climbs.status, climbs.code)

    const social = this.social.handle(me, method, path, method === 'GET' ? undefined : body())
    if (social?.kind === 'json') return json(social.data, social.status)
    if (social?.kind === 'empty') return route.fulfill({ status: 204 })
    if (social?.kind === 'problem') return fail(social.status, social.code)

    const topo = this.topo.handle(me, method, path, method === 'GET' ? undefined : body())
    if (topo?.kind === 'json') return json(topo.data, topo.status)
    if (topo?.kind === 'empty') return route.fulfill({ status: 204 })
    if (topo?.kind === 'problem') return fail(topo.status, topo.code)

    if (path === '/me/notifications' && method === 'GET') {
      const seenAt = this.notificationsSeenAt.get(me.id) ?? 0
      const items = (this.notifications.get(me.id) ?? []).map((item) => ({
        ...item,
        unread: Date.parse(item.at) > seenAt,
      }))
      return json({ items, unreadCount: items.filter((item) => item.unread).length })
    }
    if (path === '/me/push' && method === 'GET') {
      return json({
        ...(this.pushKey === undefined ? {} : { publicKey: this.pushKey }),
        preferences: this.pushPreferences.get(me.id) ?? {
          comments: true,
          replies: true,
          reactions: false,
          friendSessions: false,
          friendRequests: true,
        },
        thisDevice: false,
      })
    }
    if (path === '/me/push/preferences' && method === 'PUT') {
      const preferences = body() as Schemas['PushPreferences']
      this.pushPreferences.set(me.id, preferences)
      return json(preferences)
    }
    if (path === '/me/push/devices') return route.fulfill({ status: 204 })
    if (path === '/me/notifications/seen' && method === 'PUT') {
      this.notificationsSeenAt.set(me.id, this.now)
      return route.fulfill({ status: 204 })
    }
    if (path === '/me' && method === 'GET') return json(this.profile(me))
    if (path === '/me/profile') {
      const update = body() as Schemas['ProfileUpdate']
      Object.assign(me, update)
      return json(this.profile(me))
    }
    if (path === '/me/birth-date') {
      const { birthDate, parentalConsent } = body() as Schemas['BirthDateRequest']
      const today = clubToday(new Date(this.now))
      if (needsParentalConsent(birthDate, today) && !me.parentalConsent && !parentalConsent)
        return fail(400, 'PARENTAL_CONSENT_REQUIRED')
      me.birthDate = birthDate
      me.parentalConsent ||= parentalConsent === true
      return json(this.currentMember(me))
    }
    if (path === '/me/club-feed' && method === 'PUT') {
      if (!me.validated) return fail(403, 'ACCESS_DENIED')
      me.inClubFeed = (body() as Schemas['ClubFeedRequest']).inClubFeed
      return json(this.currentMember(me))
    }
    if (path === '/me/avatar') {
      me.avatarUrl = method === 'DELETE' ? undefined : `/api/v1/media/${this.nextId()}`
      return method === 'DELETE' ? route.fulfill({ status: 204 }) : json(this.profile(me))
    }
    if (path === '/me/password') {
      const { currentPassword, newPassword } = body() as {
        currentPassword: string
        newPassword: string
      }
      if (currentPassword !== me.password) return fail(400, 'CURRENT_PASSWORD_WRONG')
      me.password = newPassword
      return route.fulfill({ status: 204 })
    }
    if (path === '/me/export') {
      return json({ exportedAt: new Date(this.now).toISOString(), profile: this.profile(me) })
    }
    if (path === '/me/deletion') {
      const { password } = body() as { password: string }
      if (password !== me.password) return fail(400, 'CURRENT_PASSWORD_WRONG')
      this.remove(me)
      this.record(me, 'MEMBER_DELETED', me.nickname)
      return route.fulfill({ status: 204 })
    }
    if (path === '/me/devices') {
      const token = this.browserSession
      return json(
        [...this.sessions.entries()]
          .filter(([, session]) => session.memberId === me.id)
          .map(([key, session]) => ({
            id: key,
            browser: 'SAFARI',
            platform: 'IPHONE',
            signedInAt: new Date(session.signedInAt).toISOString(),
            lastActiveAt: new Date(session.lastActiveAt).toISOString(),
            current: key === token,
          })),
      )
    }

    if (path.startsWith('/admin/registration-codes')) {
      if (me.role !== 'ADMIN') return fail(403, 'ACCESS_DENIED')
      if (method === 'GET') return json(this.codes)
      const settings = body() as Schemas['RegistrationCodeSettings']
      if (method === 'POST') {
        this.addCode(`K7XM-P${String(this.codes.length).padStart(3, '0')}`, settings.label)
        const created = this.codes.at(-1)
        if (created === undefined) return fail(500, 'INTERNAL_ERROR')
        Object.assign(created, settings, { state: settings.active ? 'USABLE' : 'INACTIVE' })
        this.record(me, 'REGISTRATION_CODE_CREATED', settings.label)
        return json(created, 201)
      }
      const code = this.codes.find((candidate) => path.endsWith(candidate.id))
      if (code === undefined) return fail(404, 'NOT_FOUND')
      Object.assign(code, settings, { state: settings.active ? 'USABLE' : 'INACTIVE' })
      this.record(me, 'REGISTRATION_CODE_UPDATED', code.label)
      return json(code)
    }
    if (path.startsWith('/admin/')) {
      if (ROLES.indexOf(me.role) < ROLES.indexOf('BOARD')) return fail(403, 'ACCESS_DENIED')
      if (path === '/admin/audit') return json({ entries: this.audit })
      if (path === '/admin/ranking-settings') {
        if (method === 'PUT') {
          const { climbScore } = body() as Schemas['RankingSettings']
          const before = this.climbs.climbScore
          this.climbs.climbScore = climbScore
          this.record(me, 'CLUB_RANKING_UPDATED', 'Podium', before, climbScore)
        }
        return json({ climbScore: this.climbs.climbScore })
      }
      if (path === '/admin/themes' && method === 'GET') {
        return json([{ ...this.eventTheme, activeToday: this.themeActive() }])
      }
      if (path === '/admin/themes/CHRISTMAS' && method === 'PUT') {
        const settings = body() as Schemas['EventThemeSettings']
        if (
          settings.startsOn !== undefined &&
          settings.endsOn !== undefined &&
          settings.endsOn < settings.startsOn
        ) {
          return fail(400, 'VALIDATION_FAILED')
        }
        const message = settings.message?.trim()
        this.eventTheme = {
          theme: 'CHRISTMAS',
          enabled: settings.enabled,
          startsOn: settings.startsOn,
          endsOn: settings.endsOn,
          effects: settings.effects,
          message: message === '' ? undefined : message,
        }
        this.record(me, 'CLUB_THEME_UPDATED', 'CHRISTMAS')
        return json({ ...this.eventTheme, activeToday: this.themeActive() })
      }
      if (path === '/admin/closed-days') {
        const query = new URL(request.url()).searchParams
        const result = this.closedDays(me, method, method === 'POST' ? body() : query)
        return result === undefined ? route.fulfill({ status: 204 }) : json(result)
      }
      if (path === '/admin/moderation/comments') {
        return json({
          comments: [...this.topo.latestComments(), ...this.climbs.latestComments()].sort((a, b) =>
            b.createdAt.localeCompare(a.createdAt),
          ),
        })
      }
      if (path === '/admin/members') return json(this.members.map((member) => this.summary(member)))
      const parts = path.split('/')
      const id = parts[3]
      const action = parts.at(4)
      const member = this.members.find((candidate) => candidate.id === id)
      if (member === undefined) return fail(404, 'NOT_FOUND')
      if (action === undefined && method === 'DELETE') {
        if (!this.detail(me, member).permissions.canDelete) return fail(403, 'ACCESS_DENIED')
        this.remove(member)
        this.record(me, member.validated ? 'MEMBER_DELETED' : 'MEMBER_REFUSED', member.nickname)
        return route.fulfill({ status: 204 })
      }
      if (action === undefined) return json(this.detail(me, member))
      if (action === 'role') {
        const { role } = body() as { role: Role }
        if (!this.detail(me, member).permissions.assignableRoles.includes(role))
          return fail(403, 'ACCESS_DENIED')
        this.record(me, 'MEMBER_ROLE_CHANGED', member.nickname, member.role, role)
        member.role = role
        return json(this.detail(me, member))
      }
      if (action === 'validation') {
        const { role } = body() as { role: Role }
        if (!this.detail(me, member).permissions.canValidate) return fail(403, 'ACCESS_DENIED')
        member.role = role
        member.validated = true
        member.joinNote = undefined
        this.record(me, 'MEMBER_VALIDATED', member.nickname, undefined, role)
        return json(this.detail(me, member))
      }
      if (action === 'status') {
        const { status } = body() as { status: FakeMember['status'] }
        member.status = status
        member.dormantSince = undefined
        this.record(
          me,
          status === 'DISABLED' ? 'MEMBER_DISABLED' : 'MEMBER_ENABLED',
          member.nickname,
        )
        return json(this.detail(me, member))
      }
      if (action === 'password-reset-link') {
        const token = `jeton-${this.nextId()}`
        this.resetTokens.set(token, member.id)
        this.record(me, 'PASSWORD_RESET_LINK_CREATED', member.nickname)
        return json({ token, expiresAt: new Date(this.now + DAY).toISOString() })
      }
    }
    return fail(404, 'NOT_FOUND')
  }
}
