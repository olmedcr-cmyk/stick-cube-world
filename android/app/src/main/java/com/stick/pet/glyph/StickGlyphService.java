package com.stick.pet.glyph;

import android.app.Service;
import android.content.ComponentName;
import android.content.Intent;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.Message;
import android.os.Messenger;
import android.os.SystemClock;
import com.nothing.ketchum.Common;
import com.nothing.ketchum.Glyph;
import com.nothing.ketchum.GlyphMatrixManager;
import com.nothing.ketchum.GlyphToy;
import java.util.Calendar;

/** El sistema Nothing enlaza este servicio al seleccionar Stick como juguete AOD. */
public final class StickGlyphService extends Service {
    private final GlyphPlayback playback = new GlyphPlayback();
    private final Handler handler = new Handler(Looper.getMainLooper()) {
        @Override public void handleMessage(Message message) {
            if (message.what == GlyphToy.MSG_GLYPH_TOY) {
                String event = message.getData().getString(GlyphToy.MSG_GLYPH_TOY_DATA);
                if (GlyphToy.EVENT_AOD.equals(event)) pulse();
            } else super.handleMessage(message);
        }
    };
    private final Messenger messenger = new Messenger(handler);
    private GlyphMatrixManager manager;
    private boolean bound, connected;
    private int generation;
    private final Runnable draw = new Runnable() {
        @Override public void run() {
            if (!bound || !connected || manager == null) return;
            long now = SystemClock.elapsedRealtime();
            try {
                // El SDK 2.0 recibe 169 intensidades para DEVICE_25111p.
                manager.setMatrixFrame(playback.frame(now));
                if (playback.running(now)) handler.postDelayed(this, GlyphPlayback.FRAME_MS);
            } catch (Exception error) {
                playback.stop();
                connected = false;
                status("No se pudo enviar el fotograma. Desactiva y vuelve a activar Stick en Glyph.");
            }
        }
    };

    @Override public IBinder onBind(Intent intent) {
        bound = true;
        final int attempt = ++generation;
        if (!Common.is25111p() || Common.getDeviceMatrixLength() != GlyphFrames.SIZE) {
            status("Esta primera prueba Glyph está preparada para el Phone (4a) Pro.");
            return messenger.getBinder();
        }
        try {
            manager = GlyphMatrixManager.getInstance(getApplicationContext());
            manager.init(new GlyphMatrixManager.Callback() {
                @Override public void onServiceConnected(ComponentName name) {
                    if (!bound || attempt != generation || manager == null) return;
                    try {
                        connected = manager.register(Glyph.DEVICE_25111p);
                        if (connected) { status("Stick está conectado al servicio Glyph."); pulse(); }
                        else status("Nothing no ha autorizado la conexión. Revisa los ajustes Glyph.");
                    } catch (RuntimeException error) {
                        connected = false;
                        status("No se pudo iniciar Glyph. Desactiva y vuelve a activar Stick.");
                    }
                }
                @Override public void onServiceDisconnected(ComponentName name) {
                    if (attempt != generation) return;
                    connected = false;
                    handler.removeCallbacks(draw);
                    playback.stop();
                }
            });
        } catch (RuntimeException error) {
            status("El servicio Glyph no está disponible en este teléfono.");
        }
        return messenger.getBinder();
    }

    private void pulse() {
        if (!bound || !connected) return;
        Calendar clock = Calendar.getInstance();
        String mode = GlyphPreferences.mode(this);
        if (playback.start(mode, clock.get(Calendar.HOUR_OF_DAY), clock.get(Calendar.MINUTE), SystemClock.elapsedRealtime())) {
            handler.removeCallbacks(draw);
            draw.run();
        }
    }
    private void status(String value) { GlyphPreferences.status(this, value); }
    private void release() {
        bound = false;
        connected = false;
        generation++;
        handler.removeCallbacksAndMessages(null);
        playback.stop();
        GlyphMatrixManager previous = manager;
        manager = null;
        if (previous != null) {
            try { previous.turnOff(); } catch (RuntimeException ignored) { }
            try { previous.unInit(); } catch (RuntimeException ignored) { }
        }
    }
    @Override public boolean onUnbind(Intent intent) { release(); return false; }
    @Override public void onDestroy() { release(); super.onDestroy(); }
}
