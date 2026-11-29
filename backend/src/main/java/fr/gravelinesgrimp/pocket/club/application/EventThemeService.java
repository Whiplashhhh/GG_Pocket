package fr.gravelinesgrimp.pocket.club.application;

import fr.gravelinesgrimp.pocket.admin.application.AuditLog;
import fr.gravelinesgrimp.pocket.admin.domain.AuditAction;
import fr.gravelinesgrimp.pocket.admin.domain.AuditTargetType;
import fr.gravelinesgrimp.pocket.club.domain.EventTheme;
import fr.gravelinesgrimp.pocket.club.domain.EventThemeSettings;
import fr.gravelinesgrimp.pocket.club.domain.ThemeEffect;
import fr.gravelinesgrimp.pocket.club.infra.EventThemeRepository;
import fr.gravelinesgrimp.pocket.member.domain.Member;
import fr.gravelinesgrimp.pocket.member.infra.MemberRepository;
import fr.gravelinesgrimp.pocket.platform.domain.BusinessException;
import fr.gravelinesgrimp.pocket.platform.domain.ClubTime;
import fr.gravelinesgrimp.pocket.platform.domain.ErrorCode;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Seasonal themes (D-132): the board switches one on and picks its effects; every member's app
 * reads the theme of the day. When several are on the same day, the first in {@link EventTheme}
 * order wins.
 */
@Service
public class EventThemeService {

    /** The theme of the day; {@code theme} null when there is none. */
    public record ActiveThemeView(EventTheme theme, Set<ThemeEffect> effects, String message) {

        static ActiveThemeView none() {
            return new ActiveThemeView(null, EnumSet.noneOf(ThemeEffect.class), null);
        }
    }

    public record ThemeSettingsView(
            EventTheme theme,
            boolean enabled,
            LocalDate startsOn,
            LocalDate endsOn,
            Set<ThemeEffect> effects,
            String message,
            boolean activeToday) {}

    public record ThemeUpdate(
            boolean enabled,
            LocalDate startsOn,
            LocalDate endsOn,
            Set<ThemeEffect> effects,
            String message) {}

    private final EventThemeRepository themes;
    private final MemberRepository members;
    private final AuditLog auditLog;
    private final Clock clock;

    public EventThemeService(
            EventThemeRepository themes, MemberRepository members, AuditLog auditLog, Clock clock) {
        this.themes = themes;
        this.members = members;
        this.auditLog = auditLog;
        this.clock = clock;
    }

    /** The theme every member sees today. */
    @PreAuthorize("hasRole('TOURIST')")
    @Transactional(readOnly = true)
    public ActiveThemeView active() {
        var today = ClubTime.today(clock);
        for (var code : EventTheme.values()) {
            var settings = themes.findByCode(code);
            if (settings.isPresent() && settings.get().activeOn(today)) {
                var theme = settings.get();
                return new ActiveThemeView(code, theme.effects(), theme.message());
            }
        }
        return ActiveThemeView.none();
    }

    /** Every theme the app knows, as the board set it. */
    @PreAuthorize("hasRole('BOARD')")
    @Transactional(readOnly = true)
    public List<ThemeSettingsView> list() {
        var today = ClubTime.today(clock);
        return Arrays.stream(EventTheme.values())
                .map(code -> themes.findByCode(code).orElseGet(() -> new EventThemeSettings(code)))
                .map(theme -> toView(theme, today))
                .toList();
    }

    @PreAuthorize("hasRole('BOARD')")
    @Transactional
    public ThemeSettingsView update(UUID actorId, EventTheme code, ThemeUpdate update) {
        var actor = load(actorId);
        var theme =
                themes.findByCode(code).orElseGet(() -> themes.save(new EventThemeSettings(code)));
        var before = theme.describe();
        theme.update(
                update.enabled(),
                update.startsOn(),
                update.endsOn(),
                update.effects() == null ? Set.of() : update.effects(),
                update.message());
        themes.flush();
        auditLog.record(
                actor,
                AuditAction.CLUB_THEME_UPDATED,
                AuditTargetType.EVENT_THEME,
                theme.id(),
                code.name(),
                before,
                theme.describe());
        return toView(theme, ClubTime.today(clock));
    }

    private Member load(UUID memberId) {
        return members.findById(memberId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "No member"));
    }

    private static ThemeSettingsView toView(EventThemeSettings theme, LocalDate today) {
        return new ThemeSettingsView(
                theme.code(),
                theme.enabled(),
                theme.startsOn(),
                theme.endsOn(),
                theme.effects(),
                theme.message(),
                theme.activeOn(today));
    }
}
