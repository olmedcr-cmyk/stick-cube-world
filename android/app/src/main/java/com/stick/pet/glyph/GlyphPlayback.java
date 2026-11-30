package com.stick.pet.glyph;

/** Ráfagas acotadas: no mantiene un bucle permanente con la pantalla bloqueada. */
public final class GlyphPlayback {
    public static final long BURST_MS = 4000;
    public static final long FRAME_MS = 125;
    public static final long MIN_TRIGGER_MS = 10000;
    private long startedAt = -1;
    private String action = "idle";

    public static boolean isMode(String mode) {
        return "auto".equals(mode) || "idle".equals(mode) || "walk".equals(mode) || "sleep".equals(mode);
    }
    public static String choose(String mode, int hour, int minute) {
        if (!isMode(mode) || hour < 0 || hour > 23 || minute < 0 || minute > 59)
            throw new IllegalArgumentException("Rutina no válida");
        if (!"auto".equals(mode)) return mode;
        return hour >= 22 || hour < 7 ? "sleep" : minute % 3 == 0 ? "walk" : "idle";
    }
    public boolean start(String mode, int hour, int minute, long now) {
        if (now < 0) throw new IllegalArgumentException("Reloj no válido");
        String selected = choose(mode, hour, minute);
        if (startedAt >= 0 && now - startedAt < MIN_TRIGGER_MS) return false;
        startedAt = now;
        action = selected;
        return true;
    }
    public boolean running(long now) { return startedAt >= 0 && now >= startedAt && now - startedAt < BURST_MS; }
    public int[] frame(long now) {
        return running(now) ? GlyphFrames.render(action, now - startedAt)
                : GlyphFrames.render("sleep".equals(action) ? "sleep" : "idle", 0);
    }
    public void stop() { startedAt = -1; }
}
