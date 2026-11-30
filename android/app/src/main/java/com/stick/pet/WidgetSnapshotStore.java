package com.stick.pet;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/** Conserva únicamente la última captura validada; no ejecuta la mascota. */
public final class WidgetSnapshotStore {
    private static final String PREFERENCES = "stick_widget_v1";
    private static final String SNAPSHOT = "snapshot";
    public static final int SIZE = 48;
    public static final int MAX_JSON_LENGTH = 8192;

    private WidgetSnapshotStore() { }

    /** Devuelve false sin sustituir el guardado si el mensaje no es válido. */
    public static synchronized boolean save(Context context, String json) {
        Snapshot value = parse(json);
        if (value == null) return false;
        // El tiempo de recepción pertenece al dispositivo, no al puente web.
        value = value.withSavedAt(System.currentTimeMillis());
        preferences(context).edit().putString(SNAPSHOT, value.toJson()).apply();
        return true;
    }

    public static synchronized Snapshot load(Context context) {
        Snapshot stored = parse(preferences(context).getString(SNAPSHOT, null));
        if (stored != null) return stored;
        try (InputStream input = context.getAssets().open("widget-default.json")) {
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            byte[] buffer = new byte[1024];
            int size;
            while ((size = input.read(buffer)) != -1) {
                if (output.size() + size > MAX_JSON_LENGTH) {
                    throw new IOException("Recurso inicial demasiado grande");
                }
                output.write(buffer, 0, size);
            }
            Snapshot initial = parse(output.toString(StandardCharsets.UTF_8.name()));
            if (initial != null) return initial.withSavedAt(0);
        } catch (IOException ignored) {
            // Un recurso ausente o inválido deja un estado inicial legible.
        }
        return new Snapshot(emptyPixels(), false, "Stick", "Abre Stick para acompañarlo.",
                82, 84, 72, 0);
    }

    private static SharedPreferences preferences(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFERENCES, Context.MODE_PRIVATE);
    }

    /** Es pública para poder comprobar el contrato sin arrancar un widget. */
    public static Snapshot parse(String json) {
        if (json == null || json.length() == 0 || json.length() > MAX_JSON_LENGTH) return null;
        try {
            JSONObject object = new JSONObject(json);
            if (!"snapshot".equals(object.optString("type", ""))
                    || number(object, "version", 1, 1) != 1
                    || number(object, "width", SIZE, SIZE) != SIZE
                    || number(object, "height", SIZE, SIZE) != SIZE) return null;
            Object pixelsValue = object.get("pixels");
            if (!(pixelsValue instanceof String)) return null;
            String pixels = (String) pixelsValue;
            if (pixels.length() != SIZE * SIZE) return null;
            for (int index = 0; index < pixels.length(); index++) {
                char pixel = pixels.charAt(index);
                if (pixel != '0' && pixel != '1') return null;
            }
            Object darkValue = object.get("dark");
            if (!(darkValue instanceof Boolean)) return null;
            String label = text(object, "label", 96, false);
            String thought = text(object, "thought", 160, true);
            double energy = number(object, "energy", 0, 100);
            double mood = number(object, "mood", 0, 100);
            double social = number(object, "social", 0, 100);
            double savedAt = number(object, "savedAt", 0, 8640000000000000d);
            if (savedAt != Math.floor(savedAt)) return null;
            return new Snapshot(pixels, (Boolean) darkValue, label, thought,
                    energy, mood, social, (long) savedAt);
        } catch (JSONException | IllegalArgumentException ignored) {
            return null;
        }
    }

    private static double number(JSONObject object, String key, double min, double max)
            throws JSONException {
        Object value = object.get(key);
        if (!(value instanceof Number)) throw new IllegalArgumentException("Tipo de número incorrecto");
        double number = ((Number) value).doubleValue();
        if (!Double.isFinite(number) || number < min || number > max) {
            throw new IllegalArgumentException("Número fuera del contrato");
        }
        return number;
    }

    private static String text(JSONObject object, String key, int limit, boolean emptyAllowed)
            throws JSONException {
        Object value = object.get(key);
        if (!(value instanceof String)) throw new IllegalArgumentException("Tipo de texto incorrecto");
        String text = (String) value;
        if (text.length() > limit || (!emptyAllowed && text.trim().isEmpty())) {
            throw new IllegalArgumentException("Texto fuera del contrato");
        }
        for (int index = 0; index < text.length(); index++) {
            if (Character.isISOControl(text.charAt(index))) {
                throw new IllegalArgumentException("Texto con controles");
            }
        }
        return text;
    }

    private static String emptyPixels() {
        StringBuilder builder = new StringBuilder(SIZE * SIZE);
        for (int index = 0; index < SIZE * SIZE; index++) builder.append('0');
        return builder.toString();
    }

    public static final class Snapshot {
        public final String pixels;
        public final boolean dark;
        public final String label;
        public final String thought;
        public final double energy;
        public final double mood;
        public final double social;
        public final long savedAt;

        private Snapshot(String pixels, boolean dark, String label, String thought,
                         double energy, double mood, double social, long savedAt) {
            this.pixels = pixels;
            this.dark = dark;
            this.label = label;
            this.thought = thought;
            this.energy = energy;
            this.mood = mood;
            this.social = social;
            this.savedAt = savedAt;
        }

        private Snapshot withSavedAt(long timestamp) {
            return new Snapshot(pixels, dark, label, thought, energy, mood, social, timestamp);
        }

        private String toJson() {
            JSONObject object = new JSONObject();
            try {
                object.put("type", "snapshot").put("version", 1).put("width", SIZE).put("height", SIZE);
                object.put("pixels", pixels).put("dark", dark).put("label", label).put("thought", thought);
                object.put("energy", energy).put("mood", mood).put("social", social).put("savedAt", savedAt);
                return object.toString();
            } catch (JSONException exception) {
                throw new IllegalStateException("No se pudo serializar una captura validada", exception);
            }
        }
    }
}
