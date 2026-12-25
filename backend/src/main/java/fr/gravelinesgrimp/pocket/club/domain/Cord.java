package fr.gravelinesgrimp.pocket.club.domain;

import fr.gravelinesgrimp.pocket.platform.domain.TimestampedEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.util.UUID;

/**
 * A rope hanging on the wall, known by its painted number. Routes are set on a cord; the sector
 * shown for a route is the current sector of its cord, so moving a cord moves its routes.
 */
@Entity
@Table(name = "cord")
public class Cord extends TimestampedEntity {

    public static final int MIN_NUMBER = 1;
    public static final int MAX_NUMBER = 99;
    public static final int DEFAULT_HEIGHT_M = 12;

    @Column(nullable = false)
    private int number;

    @Column(name = "sector_id", nullable = false)
    private UUID sectorId;

    /** An inactive cord keeps its routes but takes no new one. */
    @Column(nullable = false)
    private boolean active;

    /** How high its routes go, in metres: what a top is worth on the podium (D-134). */
    @Column(name = "height_m", nullable = false)
    private int heightM;

    protected Cord() {
        // for JPA
    }

    public Cord(int number, UUID sectorId, boolean active, int heightM) {
        this.number = number;
        this.sectorId = sectorId;
        this.active = active;
        this.heightM = heightM;
    }

    public void update(int number, UUID sectorId, boolean active, int heightM) {
        this.number = number;
        this.sectorId = sectorId;
        this.active = active;
        this.heightM = heightM;
    }

    public int number() {
        return number;
    }

    public UUID sectorId() {
        return sectorId;
    }

    public boolean active() {
        return active;
    }

    public int heightM() {
        return heightM;
    }
}
