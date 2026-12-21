package app.payweek.widget;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

import app.payweek.MainActivity;
import app.payweek.R;

/**
 * Payweek's home-screen widget: the first screen in miniature. This week's
 * pay so far, the hours behind it, and the clock.
 *
 * It only displays what the app last sent it (see WidgetStore and the
 * PayweekWidget plugin). The one thing it does by itself is start a clock-in,
 * because that needs nothing but the time. Clocking out writes a shift, which
 * needs the app's rates and account, so that button opens Payweek on the
 * first screen, where "Hold to clock out" does it deliberately.
 */
public class PayweekWidgetProvider extends AppWidgetProvider {

    static final String WIDGET_URL = "payweek://widget";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) manager.updateAppWidget(id, build(context));
    }

    /** Redraw every Payweek widget on the home screen. */
    public static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, PayweekWidgetProvider.class));
        if (ids == null || ids.length == 0) return;
        RemoteViews views = build(context);
        for (int id : ids) manager.updateAppWidget(id, views);
    }

    static RemoteViews build(Context context) {
        SharedPreferences prefs = WidgetStore.prefs(context);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_payweek);

        PendingIntent openApp = openAppIntent(context);
        views.setOnClickPendingIntent(R.id.widget_root, openApp);

        boolean signedIn = prefs.getBoolean(WidgetStore.SIGNED_IN, false);
        if (!signedIn) {
            views.setTextViewText(R.id.week_label, "");
            views.setTextViewText(R.id.week_total, context.getString(R.string.widget_signed_out_title));
            views.setTextViewText(R.id.week_detail, context.getString(R.string.widget_signed_out_detail));
            // Invisible, not gone: it still takes its share of the row, so
            // the button stays on the right where it is in every other state.
            views.setViewVisibility(R.id.clock_status, View.INVISIBLE);
            button(views, context, R.string.widget_open, false);
            views.setOnClickPendingIntent(R.id.clock_button, openApp);
            return views;
        }

        views.setTextViewText(R.id.week_label, prefs.getString(WidgetStore.WEEK_LABEL, ""));
        views.setTextViewText(R.id.week_total, prefs.getString(WidgetStore.WEEK_TOTAL, ""));
        views.setTextViewText(R.id.week_detail, prefs.getString(WidgetStore.WEEK_DETAIL, ""));
        views.setViewVisibility(R.id.clock_status, View.VISIBLE);

        long startedAt = WidgetStore.parseIso(WidgetStore.getClock(context));
        int positive = context.getColor(R.color.widget_positive);
        int muted = context.getColor(R.color.widget_muted);

        if (startedAt > 0) {
            views.setViewVisibility(R.id.clock_dot, View.VISIBLE);
            views.setTextViewText(R.id.clock_title, context.getString(R.string.widget_on_the_clock));
            views.setTextColor(R.id.clock_title, positive);
            // The chronometer counts from a point on the elapsed-realtime
            // clock, so the wall-clock start is translated across. It keeps
            // ticking on its own; nothing has to wake up to move it.
            long base = SystemClock.elapsedRealtime() - Math.max(0, System.currentTimeMillis() - startedAt);
            views.setChronometer(R.id.clock_timer, base, null, true);
            views.setViewVisibility(R.id.clock_timer, View.VISIBLE);
            String since = new SimpleDateFormat("HH:mm", Locale.UK).format(new Date(startedAt));
            views.setTextViewText(R.id.clock_since, context.getString(R.string.widget_since, since));
            views.setViewVisibility(R.id.clock_since, View.VISIBLE);
            button(views, context, R.string.widget_clock_out, false);
            views.setOnClickPendingIntent(R.id.clock_button, openApp);
            return views;
        }

        views.setViewVisibility(R.id.clock_dot, View.GONE);
        views.setChronometer(R.id.clock_timer, SystemClock.elapsedRealtime(), null, false);
        views.setViewVisibility(R.id.clock_timer, View.GONE);
        views.setViewVisibility(R.id.clock_since, View.GONE);
        views.setTextColor(R.id.clock_title, muted);

        if (prefs.getBoolean(WidgetStore.CAN_CLOCK_IN, false)) {
            views.setTextViewText(R.id.clock_title, context.getString(R.string.widget_not_on_the_clock));
            button(views, context, R.string.widget_clock_in, true);
            Intent clockIn = new Intent(context, WidgetActionReceiver.class)
                    .setAction(WidgetActionReceiver.ACTION_CLOCK_IN);
            views.setOnClickPendingIntent(
                    R.id.clock_button,
                    PendingIntent.getBroadcast(context, 1, clockIn,
                            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        } else {
            views.setTextViewText(R.id.clock_title, context.getString(R.string.widget_log_first));
            button(views, context, R.string.widget_open, false);
            views.setOnClickPendingIntent(R.id.clock_button, openApp);
        }
        return views;
    }

    private static void button(RemoteViews views, Context context, int label, boolean primary) {
        views.setTextViewText(R.id.clock_button, context.getString(label));
        views.setInt(R.id.clock_button, "setBackgroundResource",
                primary ? R.drawable.widget_button_primary : R.drawable.widget_button_outline);
        views.setTextColor(R.id.clock_button,
                context.getColor(primary ? R.color.widget_void : R.color.widget_ink));
    }

    /**
     * Opens Payweek on its first screen. A VIEW intent with our own link, so
     * the app can tell it came from the widget and leave whatever screen it
     * was last on (see WidgetSync).
     */
    private static PendingIntent openAppIntent(Context context) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(WIDGET_URL), context, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
