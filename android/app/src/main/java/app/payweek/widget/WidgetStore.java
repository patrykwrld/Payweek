package app.payweek.widget;

import android.content.Context;
import android.content.SharedPreferences;

import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

/**
 * What the home-screen widget knows: the last snapshot the app sent, and the
 * running clock-in. Plain SharedPreferences, private to the app, never backed
 * up (the manifest turns backup off).
 *
 * The clock is stored exactly as the app stores it, an ISO instant in UTC
 * with milliseconds ("2026-12-20T07:58:00.000Z"), so either side can read
 * what the other wrote.
 */
public final class WidgetStore {
    private static final String PREFS = "payweek_widget";
    static final String SIGNED_IN = "signedIn";
    static final String CAN_CLOCK_IN = "canClockIn";
    static final String WEEK_TOTAL = "weekTotal";
    static final String WEEK_DETAIL = "weekDetail";
    static final String WEEK_LABEL = "weekLabel";
    static final String CLOCKED_IN_AT = "clockedInAt";

    private WidgetStore() {}

    static SharedPreferences prefs(Context context) {
        return context.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    public static String getClock(Context context) {
        return prefs(context).getString(CLOCKED_IN_AT, null);
    }

    public static void setClock(Context context, String isoOrNull) {
        SharedPreferences.Editor editor = prefs(context).edit();
        if (isoOrNull == null || isoOrNull.isEmpty()) editor.remove(CLOCKED_IN_AT);
        else editor.putString(CLOCKED_IN_AT, isoOrNull);
        editor.apply();
    }

    static String nowIso() {
        return isoFormat().format(new Date());
    }

    /** Milliseconds since the epoch, or -1 if the string is not one of ours. */
    static long parseIso(String iso) {
        if (iso == null) return -1;
        try {
            Date date = isoFormat().parse(iso);
            return date == null ? -1 : date.getTime();
        } catch (ParseException e) {
            // The app writes milliseconds, but a value without them is still a time.
            try {
                SimpleDateFormat plain = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.UK);
                plain.setTimeZone(TimeZone.getTimeZone("UTC"));
                Date date = plain.parse(iso);
                return date == null ? -1 : date.getTime();
            } catch (ParseException ignored) {
                return -1;
            }
        }
    }

    private static SimpleDateFormat isoFormat() {
        SimpleDateFormat format = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.UK);
        format.setTimeZone(TimeZone.getTimeZone("UTC"));
        return format;
    }
}
