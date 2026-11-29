package fr.gravelinesgrimp.pocket.club.api;

import fr.gravelinesgrimp.pocket.club.application.EventThemeService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The seasonal theme of the day, read by every member's app (D-132). */
@RestController
@RequestMapping(path = "/api/v1/club/theme", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Club")
class ThemeController {

    private final EventThemeService service;

    ThemeController(EventThemeService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(
            operationId = "getActiveTheme",
            summary = "The seasonal theme of the day and its effects (tourist+)")
    ActiveThemeResponse get() {
        return ActiveThemeResponse.from(service.active());
    }
}
