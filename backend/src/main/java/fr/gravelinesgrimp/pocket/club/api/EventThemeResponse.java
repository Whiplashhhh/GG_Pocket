package fr.gravelinesgrimp.pocket.club.api;

import fr.gravelinesgrimp.pocket.club.application.EventThemeService.ThemeSettingsView;
import fr.gravelinesgrimp.pocket.club.domain.EventTheme;
import fr.gravelinesgrimp.pocket.club.domain.ThemeEffect;

import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.media.Schema.RequiredMode;

import java.time.LocalDate;
import java.util.List;

@Schema(name = "EventTheme", description = "A seasonal theme as the board set it (D-132)")
public record EventThemeResponse(
        @Schema(requiredMode = RequiredMode.REQUIRED) EventTheme theme,
        @Schema(requiredMode = RequiredMode.REQUIRED) boolean enabled,
        @Schema(description = "First day shown; absent: from now on") LocalDate startsOn,
        @Schema(description = "Last day shown, included; absent: until switched off")
                LocalDate endsOn,
        @Schema(requiredMode = RequiredMode.REQUIRED) List<ThemeEffect> effects,
        @Schema(description = "Banner text; absent for the default one") String message,
        @Schema(
                        requiredMode = RequiredMode.REQUIRED,
                        description = "Switched on and today between the two dates")
                boolean activeToday) {

    static EventThemeResponse from(ThemeSettingsView view) {
        return new EventThemeResponse(
                view.theme(),
                view.enabled(),
                view.startsOn(),
                view.endsOn(),
                List.copyOf(view.effects()),
                view.message(),
                view.activeToday());
    }
}
