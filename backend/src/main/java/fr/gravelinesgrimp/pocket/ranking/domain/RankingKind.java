package fr.gravelinesgrimp.pocket.ranking.domain;

/** The monthly rankings (spec §9.2, D-003, D-004); all are frozen, the podium shows two (D-134). */
public enum RankingKind {
    /** Climbing days in the month: two sessions on the same day count once. */
    SESSIONS,
    /**
     * Topped ascents in the month, every mode, repeats included, and half a point per route past
     * its half (D-121).
     */
    ASCENTS,
    /** The same ascents, each worth the height of its cord in metres, or half of it (D-134). */
    METERS
}
