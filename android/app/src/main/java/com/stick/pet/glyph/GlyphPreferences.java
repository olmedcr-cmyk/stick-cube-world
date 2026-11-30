package com.stick.pet.glyph;

import android.content.Context;
import android.content.SharedPreferences;

public final class GlyphPreferences {
    private GlyphPreferences() { }
    private static SharedPreferences prefs(Context context) { return context.getSharedPreferences("stick-glyph-v1", Context.MODE_PRIVATE); }
    public static String mode(Context context) {
        String mode = prefs(context).getString("mode", "auto");
        return GlyphPlayback.isMode(mode) ? mode : "auto";
    }
    public static boolean setMode(Context context, String mode) {
        if (!GlyphPlayback.isMode(mode)) return false;
        prefs(context).edit().putString("mode", mode).apply();
        return true;
    }
    public static void status(Context context, String value) { prefs(context).edit().putString("status", value).apply(); }
}
