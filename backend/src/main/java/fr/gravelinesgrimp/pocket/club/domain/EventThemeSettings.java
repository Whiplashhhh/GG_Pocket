package fr.gravelinesgrimp.pocket.club.domain;

import fr.gravelinesgrimp.pocket.platform.domain.BusinessException;
import fr.gravelinesgrimp.pocket.platform.domain.ErrorCode;
import fr.gravelinesgrimp.pocket.platform.domain.TimestampedEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;

import java.time.LocalDate;
import java.util.EnumSet;
import java.util.Set;

/**
 * How the board set a seasonal theme (D-132): switched on or off, between two optional dates (both
 * included, in the club's time zone), and the effects the members see.
 */
@Entity
@Table(name = "event_theme")
public class EventThemeSettings extends TimestampedEntity {

    public static final int MAX_MESSAGE_LENGTH = 140;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, unique = true, length = 20)
    private EventTheme code;

    @Column(nullable = false)
    private boolean enabled;

    /** The first day shown, or null: from now on. */
    @Column(name = "starts_on")
    private LocalDate startsOn;

    /** The last day shown, included, or null: until the board switches it off. */
    @Column(name = "ends_on")
    private LocalDate endsOn;

    @Column(nullable = false)
    private boolean snow;

    @Column(nullable = false)
    private boolean hats;

    @Column(nullable = false)
    private boolean lights;

    @Column(nullable = false)
    private boolean banner;

    @Column(nullable = false)
    private boolean celebration;

    /** The banner text, or null for the default one of the app. */
    @Column(length = MAX_MESSAGE_LENGTH)
    private String message;

    protected EventThemeSettings() {
        // for JPA
    }

    /** Switched off, every effect on: the board only has to flip the switch. */
    public EventThemeSettings(EventTheme code) {
        this.code = code;
        this.snow = true;
        this.hats = true;
        this.lights = true;
        this.banner = true;
        this.celebration = true;
    }

    /**
     * @throws BusinessException {@code VALIDATION_FAILED} when the last day comes before the first
     *     one, or the message is too long
     */
    public void update(
            boolean enabled,
            LocalDate startsOn,
            LocalDate endsOn,
            Set<ThemeEffect> effects,
            String message) {
        if (startsOn != null && endsOn != null && endsOn.isBefore(startsOn)) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED, "Theme ends before it starts");
        }
        var normalized = normalizeMessage(message);
        if (normalized != null && normalized.length() > MAX_MESSAGE_LENGTH) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED, "Message too long");
        }
        this.enabled = enabled;
        this.startsOn = startsOn;
        this.endsOn = endsOn;
        this.snow = effects.contains(ThemeEffect.SNOW);
        this.hats = effects.contains(ThemeEffect.HATS);
        this.lights = effects.contains(ThemeEffect.LIGHTS);
        this.banner = effects.contains(ThemeEffect.BANNER);
        this.celebration = effects.contains(ThemeEffect.CELEBRATION);
        this.message = normalized;
    }

    /** Switched on, and {@code day} between the two dates (both included). */
    public boolean activeOn(LocalDate day) {
        return enabled
                && (startsOn == null || !day.isBefore(startsOn))
                && (endsOn == null || !day.isAfter(endsOn));
    }

    /** The effects switched on, in the order of {@link ThemeEffect}. */
    public Set<ThemeEffect> effects() {
        var effects = EnumSet.noneOf(ThemeEffect.class);
        if (snow) {
            effects.add(ThemeEffect.SNOW);
        }
        if (hats) {
            effects.add(ThemeEffect.HATS);
        }
        if (lights) {
            effects.add(ThemeEffect.LIGHTS);
        }
        if (banner) {
            effects.add(ThemeEffect.BANNER);
        }
        if (celebration) {
            effects.add(ThemeEffect.CELEBRATION);
        }
        return effects;
    }

    /** "on 2026-12-01 / 2027-01-06 SNOW,HATS" (audit log). */
    public String describe() {
        return (enabled ? "on" : "off")
                + " "
                + (startsOn == null ? "…" : startsOn)
                + " / "
                + (endsOn == null ? "…" : endsOn)
                + " "
                + String.join(",", effects().stream().map(Enum::name).toList());
    }

    /** Blank means the default message. */
    public static String normalizeMessage(String message) {
        return message == null || message.isBlank() ? null : message.strip();
    }

    public EventTheme code() {
        return code;
    }

    public boolean enabled() {
        return enabled;
    }

    public LocalDate startsOn() {
        return startsOn;
    }

    public LocalDate endsOn() {
        return endsOn;
    }

    public String message() {
        return message;
    }
}
