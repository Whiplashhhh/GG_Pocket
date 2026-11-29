package fr.gravelinesgrimp.pocket.club.api;

import static fr.gravelinesgrimp.pocket.MemberFixtures.as;
import static fr.gravelinesgrimp.pocket.MemberFixtures.xsrf;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import fr.gravelinesgrimp.pocket.IntegrationTest;
import fr.gravelinesgrimp.pocket.MemberFixtures;
import fr.gravelinesgrimp.pocket.member.domain.Member;
import fr.gravelinesgrimp.pocket.member.domain.Role;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.util.List;

/**
 * Seasonal themes (D-132): the board switches the Christmas theme on and picks its effects, every
 * member's app reads the theme of the day. Each test leaves the theme switched off.
 */
@IntegrationTest
class EventThemeIT {

    private static final String OFF =
            "{\"enabled\": false, \"effects\": [\"SNOW\", \"HATS\", \"LIGHTS\", \"BANNER\","
                    + " \"CELEBRATION\"]}";

    @Autowired private MockMvc mockMvc;
    @Autowired private MemberFixtures members;

    @AfterEach
    void switchOff() throws Exception {
        update(members.create(Role.ADMIN), OFF).andExpect(status().isOk());
    }

    @Test
    void theBoardSwitchesChristmasOnAndEveryMemberSeesIt() throws Exception {
        var board = members.create(Role.BOARD);
        update(
                        board,
                        "{\"enabled\": true, \"effects\": [\"HATS\", \"SNOW\"],"
                                + " \"message\": \"  Joyeux Noël les grimpeurs ! \"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.theme").value("CHRISTMAS"))
                .andExpect(jsonPath("$.enabled").value(true))
                .andExpect(jsonPath("$.activeToday").value(true))
                .andExpect(jsonPath("$.effects").value(contains("SNOW", "HATS")))
                .andExpect(jsonPath("$.message").value("Joyeux Noël les grimpeurs !"));

        for (var role : List.of(Role.TOURIST, Role.CLIMBER)) {
            mockMvc.perform(get("/api/v1/club/theme").with(as(members.create(role))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.theme").value("CHRISTMAS"))
                    .andExpect(jsonPath("$.effects").value(contains("SNOW", "HATS")))
                    .andExpect(jsonPath("$.message").value("Joyeux Noël les grimpeurs !"));
        }
        mockMvc.perform(get("/api/v1/admin/audit").with(as(board)))
                .andExpect(jsonPath("$.entries[0].action").value("CLUB_THEME_UPDATED"))
                .andExpect(jsonPath("$.entries[0].targetType").value("EVENT_THEME"))
                .andExpect(jsonPath("$.entries[0].targetLabel").value("CHRISTMAS"))
                .andExpect(jsonPath("$.entries[0].after").value("on … / … SNOW,HATS"));
    }

    @Test
    void outsideItsDatesOrSwitchedOffThereIsNoTheme() throws Exception {
        var board = members.create(Role.BOARD);
        var climber = members.create(Role.CLIMBER);
        update(
                        board,
                        "{\"enabled\": true, \"startsOn\": \"2001-12-01\","
                                + " \"endsOn\": \"2002-01-06\", \"effects\": [\"SNOW\"]}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activeToday").value(false));
        mockMvc.perform(get("/api/v1/club/theme").with(as(climber)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.theme").doesNotExist())
                .andExpect(jsonPath("$.effects").isEmpty());

        update(board, OFF).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/club/theme").with(as(climber)))
                .andExpect(jsonPath("$.theme").doesNotExist());
        mockMvc.perform(get("/api/v1/admin/themes").with(as(board)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].theme").value("CHRISTMAS"))
                .andExpect(jsonPath("$[0].enabled").value(false))
                .andExpect(jsonPath("$[0].startsOn").doesNotExist())
                .andExpect(jsonPath("$[0].effects.length()").value(5));
    }

    @Test
    void refusesBackwardDatesALongMessageOrAnUnknownTheme() throws Exception {
        var board = members.create(Role.BOARD);
        update(
                        board,
                        "{\"enabled\": true, \"startsOn\": \"2026-12-10\","
                                + " \"endsOn\": \"2026-12-01\", \"effects\": []}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        update(
                        board,
                        "{\"enabled\": true, \"effects\": [], \"message\": \"%s\"}"
                                .formatted("x".repeat(141)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        update(board, "{\"effects\": []}").andExpect(status().isBadRequest());
        mockMvc.perform(
                        put("/api/v1/admin/themes/HALLOWEEN")
                                .with(as(board))
                                .with(xsrf())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(OFF))
                .andExpect(status().isBadRequest());
    }

    @Test
    void onlyTheBoardAndTheAdminSetThemes() throws Exception {
        for (var role : List.of(Role.TOURIST, Role.CLIMBER, Role.SETTER)) {
            var member = members.create(role);
            mockMvc.perform(get("/api/v1/admin/themes").with(as(member)))
                    .andExpect(status().isForbidden());
            update(member, "{\"enabled\": true, \"effects\": [\"SNOW\"]}")
                    .andExpect(status().isForbidden());
        }
        mockMvc.perform(get("/api/v1/admin/themes").with(as(members.create(Role.ADMIN))))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/admin/themes")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/club/theme")).andExpect(status().isUnauthorized());
        mockMvc.perform(
                        put("/api/v1/admin/themes/CHRISTMAS")
                                .with(xsrf())
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"enabled\": true, \"effects\": [\"SNOW\"]}"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/club/theme").with(as(members.create(Role.CLIMBER))))
                .andExpect(jsonPath("$.theme").doesNotExist());
    }

    private ResultActions update(Member actor, String body) throws Exception {
        return mockMvc.perform(
                put("/api/v1/admin/themes/CHRISTMAS")
                        .with(as(actor))
                        .with(xsrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body));
    }
}
