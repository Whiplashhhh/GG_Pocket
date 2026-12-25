package fr.gravelinesgrimp.pocket.ranking.api;

import fr.gravelinesgrimp.pocket.member.domain.MemberPrincipal;
import fr.gravelinesgrimp.pocket.ranking.application.RankingSettingsService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The board chooses what the podium counts: routes or metres (D-134). */
@RestController
@RequestMapping(
        path = "/api/v1/admin/ranking-settings",
        produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Club admin")
class RankingAdminController {

    private final RankingSettingsService service;

    RankingAdminController(RankingSettingsService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(operationId = "getRankingSettings", summary = "What the podium counts (board+)")
    RankingSettingsDto get() {
        return new RankingSettingsDto(service.climbScore());
    }

    @PutMapping
    @Operation(
            operationId = "updateRankingSettings",
            summary = "Count routes or metres on the podium, for the whole club (board+)")
    RankingSettingsDto update(
            @Parameter(hidden = true) @AuthenticationPrincipal MemberPrincipal me,
            @Valid @RequestBody RankingSettingsDto body) {
        return new RankingSettingsDto(service.show(me.memberId(), body.climbScore()));
    }
}
