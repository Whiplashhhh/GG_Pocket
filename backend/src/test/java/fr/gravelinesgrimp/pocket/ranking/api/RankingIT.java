package fr.gravelinesgrimp.pocket.ranking.api;

import static fr.gravelinesgrimp.pocket.MemberFixtures.as;
import static fr.gravelinesgrimp.pocket.MemberFixtures.xsrf;
import static fr.gravelinesgrimp.pocket.SessionFixtures.clean;
import static fr.gravelinesgrimp.pocket.SessionFixtures.pastHalf;
import static fr.gravelinesgrimp.pocket.SessionFixtures.topped;
import static fr.gravelinesgrimp.pocket.SessionFixtures.tried;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import fr.gravelinesgrimp.pocket.IntegrationTest;
import fr.gravelinesgrimp.pocket.MemberFixtures;
import fr.gravelinesgrimp.pocket.RouteFixtures;
import fr.gravelinesgrimp.pocket.SessionFixtures;
import fr.gravelinesgrimp.pocket.member.domain.FormerMember;
import fr.gravelinesgrimp.pocket.member.domain.Member;
import fr.gravelinesgrimp.pocket.member.domain.MemberDetails;
import fr.gravelinesgrimp.pocket.member.domain.MemberIdentity;
import fr.gravelinesgrimp.pocket.member.domain.Role;
import fr.gravelinesgrimp.pocket.member.infra.MemberRepository;
import fr.gravelinesgrimp.pocket.platform.domain.ClubTime;
import fr.gravelinesgrimp.pocket.ranking.application.RankingClosure;
import fr.gravelinesgrimp.pocket.session.domain.SessionCalendar;
import fr.gravelinesgrimp.pocket.topo.domain.ClimbMode;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * The podium. The database is shared by every integration test, so the tests on exact ranks use a
 * month before anything logged or frozen so far: nobody else climbed in it, and no closure froze
 * it.
 */
@IntegrationTest
class RankingIT {

    private static final AtomicInteger SEQUENCE = new AtomicInteger();

    @Autowired private MockMvc mockMvc;
    @Autowired private MemberFixtures members;
    @Autowired private RouteFixtures routes;
    @Autowired private SessionFixtures sessions;
    @Autowired private MemberRepository memberRepository;
    @Autowired private RankingClosure closure;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private Clock clock;

    @Test
    void tiesShareARankThenFollowTheAlphabet() throws Exception {
        var month = untouchedMonth();
        var route = routes.create(members.create(Role.SETTER));
        var zazie = climber("Zazie");
        var abel = climber("abel");
        var bruno = climber("bruno");
        var hidden = climber("hidden");
        var gone = climber("gone");
        var newcomer = members.createAwaitingValidation();
        // Days: Zazie and abel 2 each, bruno 1 (two sessions that day). Topped: bruno 5, the others
        // 2.
        sessions.log(
                abel,
                month.atDay(3),
                null,
                topped(route, ClimbMode.LEAD),
                tried(route, ClimbMode.LEAD));
        sessions.log(abel, month.atDay(10), null, topped(route, ClimbMode.TOP_ROPE));
        sessions.log(zazie, month.atDay(4), null, clean(route, ClimbMode.LEAD));
        sessions.log(
                zazie,
                month.atDay(11),
                null,
                tried(route, ClimbMode.LEAD),
                topped(route, ClimbMode.LEAD));
        sessions.log(
                bruno,
                month.atDay(5),
                null,
                topped(route, ClimbMode.LEAD),
                topped(route, ClimbMode.LEAD),
                topped(route, ClimbMode.LEAD));
        sessions.log(
                bruno,
                month.atDay(5),
                null,
                topped(route, ClimbMode.LEAD),
                topped(route, ClimbMode.TOP_ROPE));
        // Out of the rankings: they would lead both (opted out, disabled, awaiting validation).
        for (var member : new Member[] {hidden, gone, newcomer}) {
            for (var day = 1; day <= 6; day++) {
                sessions.log(member, month.atDay(day), null, topped(route, ClimbMode.LEAD));
            }
        }
        hidden.describe(new MemberDetails(null, null, null, false, false));
        memberRepository.saveAndFlush(hidden);
        gone.disable();
        memberRepository.saveAndFlush(gone);

        mockMvc.perform(get("/api/v1/rankings").param("month", month.toString()).with(as(abel)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.month").value(month.toString()))
                .andExpect(jsonPath("$.status").value("FROZEN"))
                .andExpect(jsonPath("$.freezesAt").doesNotExist())
                .andExpect(jsonPath("$.appearsInRankings").value(true))
                .andExpect(
                        jsonPath("$.sessions.lines[*].member.nickname")
                                .value(
                                        contains(
                                                abel.nickname(),
                                                zazie.nickname(),
                                                bruno.nickname())))
                .andExpect(jsonPath("$.sessions.lines[*].rank").value(contains(1, 1, 3)))
                .andExpect(jsonPath("$.sessions.lines[*].value").value(contains(2, 2, 1)))
                .andExpect(jsonPath("$.sessions.me.rank").value(1))
                .andExpect(jsonPath("$.sessions.me.value").value(2))
                .andExpect(
                        jsonPath("$.ascents.lines[*].member.nickname")
                                .value(
                                        contains(
                                                bruno.nickname(),
                                                abel.nickname(),
                                                zazie.nickname())))
                .andExpect(jsonPath("$.ascents.lines[*].rank").value(contains(1, 2, 2)))
                .andExpect(jsonPath("$.ascents.lines[*].value").value(contains(5, 2, 2)))
                .andExpect(jsonPath("$.ascents.me.rank").value(2));

        mockMvc.perform(get("/api/v1/rankings").param("month", month.toString()).with(as(hidden)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appearsInRankings").value(false))
                .andExpect(jsonPath("$.sessions.lines.length()").value(3))
                .andExpect(jsonPath("$.sessions.me").doesNotExist())
                .andExpect(jsonPath("$.ascents.me").doesNotExist());
    }

    @Test
    void theClosureFreezesAMonthOnceAndKeepsTheRanksOfDeletedAccounts() throws Exception {
        var month = untouchedMonth();
        var route = routes.create(members.create(Role.SETTER));
        var first = climber("first");
        var second = climber("second");
        var reader = members.create(Role.CLIMBER);
        sessions.log(first, month.atDay(2), null, topped(route, ClimbMode.LEAD));
        sessions.log(first, month.atDay(9), null, topped(route, ClimbMode.LEAD));
        sessions.log(second, month.atDay(9), null, topped(route, ClimbMode.LEAD));

        assertThat(closure.closeDueMonths(clock.instant())).contains(month);
        assertThat(closure.closeDueMonths(clock.instant())).isEmpty();

        // Frozen: what is logged afterwards (only possible behind the rules) changes nothing.
        sessions.log(second, month.atDay(20), null, topped(route, ClimbMode.LEAD));
        sessions.log(second, month.atDay(21), null, topped(route, ClimbMode.LEAD));
        mockMvc.perform(get("/api/v1/rankings").param("month", month.toString()).with(as(second)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("FROZEN"))
                .andExpect(
                        jsonPath("$.sessions.lines[*].member.nickname")
                                .value(contains(first.nickname(), second.nickname())))
                .andExpect(jsonPath("$.sessions.lines[*].rank").value(contains(1, 2)))
                .andExpect(jsonPath("$.sessions.me.value").value(1))
                .andExpect(jsonPath("$.ascents.lines[*].rank").value(contains(1, 2)));

        // Leaving the rankings, like deleting the account, keeps the frozen rank, held by
        // "Ancien·ne membre": nobody moves.
        second.describe(new MemberDetails(null, null, null, false, false));
        memberRepository.saveAndFlush(second);
        mockMvc.perform(
                        delete("/api/v1/admin/members/" + first.id())
                                .with(as(members.create(Role.ADMIN)))
                                .with(xsrf()))
                .andExpect(status().is2xxSuccessful());

        mockMvc.perform(get("/api/v1/rankings").param("month", month.toString()).with(as(reader)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sessions.lines[*].rank").value(contains(1, 2)))
                .andExpect(jsonPath("$.sessions.lines[*].value").value(contains(2, 1)))
                .andExpect(
                        jsonPath("$.sessions.lines[*].member.id")
                                .value(
                                        contains(
                                                FormerMember.ID.toString(),
                                                FormerMember.ID.toString())))
                .andExpect(
                        jsonPath("$.sessions.lines[*].member.nickname")
                                .value(contains("Ancien·ne membre", "Ancien·ne membre")))
                .andExpect(jsonPath("$.sessions.lines[1].member.avatarUrl").doesNotExist())
                .andExpect(jsonPath("$.sessions.me").doesNotExist());

        mockMvc.perform(get("/api/v1/rankings").param("month", month.toString()).with(as(second)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appearsInRankings").value(false))
                .andExpect(jsonPath("$.sessions.me").doesNotExist());

        mockMvc.perform(get("/api/v1/me/export").with(as(second)))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.frozenRanks[*].month")
                                .value(
                                        contains(
                                                month.toString(),
                                                month.toString(),
                                                month.toString())))
                .andExpect(
                        jsonPath("$.frozenRanks[*].ranking")
                                .value(contains("ASCENTS", "METERS", "SESSIONS")))
                .andExpect(jsonPath("$.frozenRanks[*].rank").value(contains(2, 2, 2)));
    }

    @Test
    void aRoutePastItsHalfCountsHalfAPointAndKeepsItOnceFrozen() throws Exception {
        var month = untouchedMonth();
        var route = routes.create(members.create(Role.SETTER));
        var half = climber("half");
        var whole = climber("whole");
        var only = climber("only");
        // Ascents: half 2 topped + 1 past the half = 2.5, whole 2 (a try below the half counts
        // nothing), only 0.5.
        sessions.log(
                half,
                month.atDay(2),
                null,
                topped(route, ClimbMode.LEAD),
                topped(route, ClimbMode.TOP_ROPE),
                pastHalf(route, ClimbMode.LEAD));
        sessions.log(
                whole,
                month.atDay(3),
                null,
                topped(route, ClimbMode.LEAD),
                clean(route, ClimbMode.TOP_ROPE),
                tried(route, ClimbMode.LEAD));
        sessions.log(only, month.atDay(4), null, pastHalf(route, ClimbMode.TOP_ROPE));

        for (var frozen : new boolean[] {false, true}) {
            if (frozen) {
                assertThat(closure.closeDueMonths(clock.instant())).contains(month);
            }
            mockMvc.perform(get("/api/v1/rankings").param("month", month.toString()).with(as(half)))
                    .andExpect(status().isOk())
                    .andExpect(
                            jsonPath("$.ascents.lines[*].member.nickname")
                                    .value(
                                            contains(
                                                    half.nickname(),
                                                    whole.nickname(),
                                                    only.nickname())))
                    .andExpect(jsonPath("$.ascents.lines[*].rank").value(contains(1, 2, 3)))
                    .andExpect(jsonPath("$.ascents.lines[0].value").value(2.5))
                    .andExpect(jsonPath("$.ascents.lines[1].value").value(2))
                    .andExpect(jsonPath("$.ascents.lines[2].value").value(0.5))
                    .andExpect(jsonPath("$.ascents.me.value").value(2.5))
                    .andExpect(jsonPath("$.sessions.lines[*].value").value(contains(1, 1, 1)));
        }

        mockMvc.perform(get("/api/v1/me/export").with(as(half)))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$.frozenRanks[*].ranking")
                                .value(contains("ASCENTS", "METERS", "SESSIONS")))
                .andExpect(jsonPath("$.frozenRanks[0].value").value(2.5))
                .andExpect(jsonPath("$.frozenRanks[1].value").value(20))
                .andExpect(jsonPath("$.frozenRanks[2].value").value(1));
    }

    @Test
    void metresFollowTheHeightOfTheCordLiveThenFrozen() throws Exception {
        var month = untouchedMonth();
        var setter = members.create(Role.SETTER);
        var low = routes.createOnCord(setter, 1);
        var high = routes.createOnCord(setter, 4);
        var many = climber("many");
        var tall = climber("tall");
        // many: three routes of 8 m = 24 m. tall: two of 12 m and half of an 8 m one = 28 m.
        sessions.log(
                many,
                month.atDay(2),
                null,
                topped(low, ClimbMode.LEAD),
                topped(low, ClimbMode.TOP_ROPE),
                clean(low, ClimbMode.LEAD),
                tried(high, ClimbMode.LEAD));
        sessions.log(
                tall,
                month.atDay(3),
                null,
                topped(high, ClimbMode.LEAD),
                topped(high, ClimbMode.TOP_ROPE),
                pastHalf(low, ClimbMode.LEAD));

        for (var frozen : new boolean[] {false, true}) {
            if (frozen) {
                assertThat(closure.closeDueMonths(clock.instant())).contains(month);
            }
            mockMvc.perform(get("/api/v1/rankings").param("month", month.toString()).with(as(many)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.climbScore").value("ASCENTS"))
                    .andExpect(
                            jsonPath("$.ascents.lines[*].member.nickname")
                                    .value(contains(many.nickname(), tall.nickname())))
                    .andExpect(
                            jsonPath("$.meters.lines[*].member.nickname")
                                    .value(contains(tall.nickname(), many.nickname())))
                    .andExpect(jsonPath("$.meters.lines[*].value").value(contains(28, 24)))
                    .andExpect(jsonPath("$.meters.me.rank").value(2));
        }
    }

    @Test
    void theBoardSwitchesBetweenRoutesAndMetresAndBack() throws Exception {
        var month = untouchedMonth();
        var board = members.create(Role.BOARD);
        var me = members.create(Role.CLIMBER);
        sessions.log(
                me,
                month.atDay(2),
                null,
                topped(routes.create(members.create(Role.SETTER)), ClimbMode.LEAD));
        assertThat(closure.closeDueMonths(clock.instant())).contains(month);
        try {
            show(board, "METERS")
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.climbScore").value("METERS"));
            mockMvc.perform(get("/api/v1/admin/audit").with(as(board)))
                    .andExpect(jsonPath("$.entries[0].action").value("CLUB_RANKING_UPDATED"))
                    .andExpect(jsonPath("$.entries[0].targetType").value("RANKING"))
                    .andExpect(jsonPath("$.entries[0].before").value("ASCENTS"))
                    .andExpect(jsonPath("$.entries[0].after").value("METERS"));
            for (var shown : new YearMonth[] {month, YearMonth.from(ClubTime.today(clock))}) {
                mockMvc.perform(
                                get("/api/v1/rankings")
                                        .param("month", shown.toString())
                                        .with(as(me)))
                        .andExpect(jsonPath("$.climbScore").value("METERS"));
            }
            // A month frozen before the metres existed only has its routes.
            jdbc.update(
                    "delete from monthly_ranking_snapshot where kind = 'METERS' and month = ?",
                    month.atDay(1));
            mockMvc.perform(get("/api/v1/rankings").param("month", month.toString()).with(as(me)))
                    .andExpect(jsonPath("$.climbScore").value("ASCENTS"))
                    .andExpect(jsonPath("$.ascents.me.value").value(1));
        } finally {
            show(board, "ASCENTS").andExpect(status().isOk());
        }
        mockMvc.perform(get("/api/v1/admin/ranking-settings").with(as(board)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.climbScore").value("ASCENTS"));
        mockMvc.perform(get("/api/v1/rankings").with(as(me)))
                .andExpect(jsonPath("$.climbScore").value("ASCENTS"));
    }

    @Test
    void onlyTheBoardAndTheAdminChooseWhatThePodiumCounts() throws Exception {
        for (var role : new Role[] {Role.TOURIST, Role.CLIMBER, Role.SETTER}) {
            var member = members.create(role);
            show(member, "METERS").andExpect(status().isForbidden());
            mockMvc.perform(get("/api/v1/admin/ranking-settings").with(as(member)))
                    .andExpect(status().isForbidden());
        }
        show(members.create(Role.ADMIN), "ASCENTS").andExpect(status().isOk());
        show(members.create(Role.BOARD), "KILOMETERS").andExpect(status().isBadRequest());
    }

    private ResultActions show(Member actor, String climbScore) throws Exception {
        return mockMvc.perform(
                put("/api/v1/admin/ranking-settings")
                        .with(as(actor))
                        .with(xsrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"climbScore\": \"%s\"}".formatted(climbScore)));
    }

    @Test
    void thisMonthIsLiveByDefault() throws Exception {
        var me = members.create(Role.CLIMBER);
        var route = routes.create(members.create(Role.SETTER));
        var today = ClubTime.today(clock);
        sessions.log(
                me, today, null, topped(route, ClimbMode.LEAD), clean(route, ClimbMode.TOP_ROPE));
        var current = YearMonth.from(today);
        sessions.log(me, current.minusMonths(3).atDay(1), null, topped(route, ClimbMode.LEAD));

        mockMvc.perform(get("/api/v1/rankings").with(as(me)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.month").value(current.toString()))
                .andExpect(jsonPath("$.status").value("LIVE"))
                .andExpect(
                        jsonPath("$.freezesAt")
                                .value(SessionCalendar.freezesAt(current).toString()))
                .andExpect(jsonPath("$.sessions.me.value").value(1))
                .andExpect(jsonPath("$.ascents.me.value").value(2));

        mockMvc.perform(get("/api/v1/rankings/months").with(as(me)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].month").value(current.toString()))
                .andExpect(jsonPath("$[0].status").value("LIVE"))
                .andExpect(jsonPath("$[2].status").value("FROZEN"));
    }

    @Test
    void aFutureOrMalformedMonthIsRefused() throws Exception {
        var me = members.create(Role.CLIMBER);
        var next = YearMonth.from(ClubTime.today(clock)).plusMonths(1);

        for (var month : new String[] {next.toString(), "2026-13", "octobre"}) {
            mockMvc.perform(get("/api/v1/rankings").param("month", month).with(as(me)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        }
    }

    /** A climber whose nickname starts with {@code prefix}, still unique in the shared database. */
    private Member climber(String prefix) {
        var member = members.create(Role.CLIMBER);
        member.rename(
                new MemberIdentity(
                        prefix
                                + SEQUENCE.incrementAndGet()
                                + "r"
                                + member.id().toString().substring(0, 4),
                        member.firstName(),
                        member.lastName(),
                        null));
        return memberRepository.saveAndFlush(member);
    }

    /**
     * A month before every session and every frozen month so far (at least two months back, so
     * frozen by date): nobody else's sessions are in it, and no closure froze it yet.
     */
    private YearMonth untouchedMonth() {
        var earliest =
                jdbc.queryForObject(
                        "select least((select min(climbed_on) from climbing_session),"
                                + " (select min(month) from monthly_ranking_closure))",
                        LocalDate.class);
        var twoMonthsBack = YearMonth.from(ClubTime.today(clock)).minusMonths(2);
        if (earliest == null) {
            return twoMonthsBack;
        }
        var before = YearMonth.from(earliest).minusMonths(1);
        return before.isBefore(twoMonthsBack) ? before : twoMonthsBack;
    }
}
