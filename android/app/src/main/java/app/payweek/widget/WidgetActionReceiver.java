package app.payweek.widget;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * The widget's "Clock in" button. Not exported: only this app's own widget
 * can send it, so nothing else on the phone can start somebody's clock.
 *
 * It refuses when a clock is already running (a second tap must not move the
 * start time) and when the app has said there is nothing a clock-in could
 * become yet.
 */
public class WidgetActionReceiver extends BroadcastReceiver {
    static final String ACTION_CLOCK_IN = "app.payweek.widget.CLOCK_IN";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (!ACTION_CLOCK_IN.equals(intent.getAction())) return;
        boolean allowed = WidgetStore.prefs(context).getBoolean(WidgetStore.CAN_CLOCK_IN, false)
                && WidgetStore.prefs(context).getBoolean(WidgetStore.SIGNED_IN, false);
        if (allowed && WidgetStore.parseIso(WidgetStore.getClock(context)) <= 0) {
            WidgetStore.setClock(context, WidgetStore.nowIso());
        }
        PayweekWidgetProvider.refreshAll(context);
    }
}
