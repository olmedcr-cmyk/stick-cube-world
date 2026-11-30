package com.stick.pet;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.text.format.DateUtils;
import android.widget.RemoteViews;

/** Vista de la última visita: no mantiene un bucle de animación en el launcher. */
public final class StickWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_REFRESH = "com.stick.pet.action.REFRESH_WIDGET";
    private static final int PAPER = 0xffcbd7b8;
    private static final int INK = 0xff303b32;
    private static final int DEFAULT_WIDTH_DP = 180;
    private static final int DEFAULT_HEIGHT_DP = 180;

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] widgetIds) {
        WidgetSnapshotStore.Snapshot snapshot = WidgetSnapshotStore.load(context);
        for (int id : widgetIds) update(context, manager, id, snapshot);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager,
                                         int widgetId, Bundle options) {
        update(context, manager, widgetId, WidgetSnapshotStore.load(context));
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (ACTION_REFRESH.equals(intent.getAction())) {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            int requested = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,
                    AppWidgetManager.INVALID_APPWIDGET_ID);
            int[] owned = manager.getAppWidgetIds(new ComponentName(context, StickWidgetProvider.class));
            for (int id : owned) {
                if (id == requested) {
                    // Actualizar relee el último guardado; nunca inventa una visita nueva.
                    update(context, manager, id, WidgetSnapshotStore.load(context));
                    break;
                }
            }
            return;
        }
        super.onReceive(context, intent);
    }

    public static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] widgetIds = manager.getAppWidgetIds(new ComponentName(context, StickWidgetProvider.class));
        WidgetSnapshotStore.Snapshot snapshot = WidgetSnapshotStore.load(context);
        for (int id : widgetIds) update(context, manager, id, snapshot);
    }

    private static void update(Context context, AppWidgetManager manager, int id,
                               WidgetSnapshotStore.Snapshot snapshot) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.stick_widget);
        views.setImageViewBitmap(R.id.widget_image, render(context, manager.getAppWidgetOptions(id), snapshot));
        views.setTextViewText(R.id.widget_action, snapshot.label);
        String lastVisit = lastVisit(context, snapshot.savedAt);
        views.setTextViewText(R.id.widget_last_visit, lastVisit);
        views.setContentDescription(R.id.widget_image,
                "Abrir Stick. " + snapshot.label + ". " + snapshot.thought + " " + lastVisit);

        Intent open = new Intent(context, MainActivity.class)
                .setAction(Intent.ACTION_MAIN)
                .setData(Uri.parse("stick://widget/" + id))
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent launch = PendingIntent.getActivity(context, id, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_image, launch);
        views.setOnClickPendingIntent(R.id.widget_action, launch);
        views.setOnClickPendingIntent(R.id.widget_last_visit, launch);

        Intent refresh = new Intent(context, StickWidgetProvider.class)
                .setAction(ACTION_REFRESH)
                .setData(Uri.parse("stick://refresh/" + id))
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        views.setOnClickPendingIntent(R.id.widget_refresh,
                PendingIntent.getBroadcast(context, id, refresh,
                        PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        // Reemplazo completo: las capturas anteriores no se acumulan como acciones parciales.
        manager.updateAppWidget(id, views);
    }

    static String lastVisit(Context context, long timestamp) {
        if (timestamp <= 0) return "Abre Stick para empezar";
        int flags = DateUtils.FORMAT_SHOW_TIME;
        if (!DateUtils.isToday(timestamp)) flags |= DateUtils.FORMAT_SHOW_DATE | DateUtils.FORMAT_ABBREV_MONTH;
        return "Última visita · " + DateUtils.formatDateTime(context, timestamp, flags);
    }

    static Bitmap render(Context context, Bundle options, WidgetSnapshotStore.Snapshot snapshot) {
        float density = context.getResources().getDisplayMetrics().density;
        int widthDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, DEFAULT_WIDTH_DP);
        int heightDp = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, DEFAULT_HEIGHT_DP);
        // 16dp de márgenes y 82dp reservados para etiqueta, visita y control de 48dp.
        int available = (int) (Math.min(Math.max(0, widthDp - 16), Math.max(0, heightDp - 98)) * density);
        int scale = Math.max(1, Math.min(8, available / WidgetSnapshotStore.SIZE));
        int side = WidgetSnapshotStore.SIZE * scale;
        int[] colors = new int[side * side];
        int foreground = snapshot.dark ? PAPER : INK;
        int background = snapshot.dark ? INK : PAPER;
        for (int y = 0; y < side; y++) {
            int sourceRow = (y / scale) * WidgetSnapshotStore.SIZE;
            for (int x = 0; x < side; x++) {
                colors[y * side + x] = snapshot.pixels.charAt(sourceRow + x / scale) == '1'
                        ? foreground : background;
            }
        }
        Bitmap bitmap = Bitmap.createBitmap(colors, side, side, Bitmap.Config.ARGB_8888);
        // ImageView usa CENTER y el bitmap no lleva densidad: ningún filtro ni escala fraccional.
        bitmap.setDensity(Bitmap.DENSITY_NONE);
        return bitmap;
    }
}
