package fr.gravelinesgrimp.pocket.club.api;

import fr.gravelinesgrimp.pocket.club.application.EventThemeService;
import fr.gravelinesgrimp.pocket.club.application.EventThemeService.ThemeUpdate;
import fr.gravelinesgrimp.pocket.club.domain.EventTheme;
import fr.gravelinesgrimp.pocket.member.domain.MemberPrincipal;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;

import jakarta.validation.Valid;

import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Seasonal themes: the board switches them on and picks their effects (D-132). */
@RestController
@RequestMapping(path = "/api/v1/admin/themes", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Club admin")
class ThemeAdminController {

    private final EventThemeService service;

    ThemeAdminController(EventThemeService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(operationId = "listEventThemes", summary = "Every seasonal theme (board+)")
    List<EventThemeResponse> list() {
        return service.list().stream().map(EventThemeResponse::from).toList();
    }

    @PutMapping("/{theme}")
    @Operation(
            operationId = "updateEventTheme",
            summary = "Switch a seasonal theme on or off, set its dates and effects (board+)")
    EventThemeResponse update(
            @Parameter(hidden = true) @AuthenticationPrincipal MemberPrincipal me,
            @PathVariable EventTheme theme,
            @Valid @RequestBody EventThemeRequest body) {
        return EventThemeResponse.from(
                service.update(
                        me.memberId(),
                        theme,
                        new ThemeUpdate(
                                body.enabled(),
                                body.startsOn(),
                                body.endsOn(),
                                body.effects(),
                                body.message())));
    }
}
