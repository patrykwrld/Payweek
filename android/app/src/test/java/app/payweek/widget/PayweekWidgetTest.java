package app.payweek.widget;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.view.View;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.TextView;

import androidx.test.core.app.ApplicationProvider;

import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;

import java.io.File;
import java.io.FileOutputStream;

import app.payweek.R;

/**
 * The widget's states and its Clock in button, on real Android views.
 * Set -DwidgetShots=<dir> to also save a picture of each state.
 */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
public class PayweekWidgetTest {
    private Context context;

    @Before
    public void setUp() {
        context = ApplicationProvider.getApplicationContext();
        WidgetStore.prefs(context).edit().clear().commit();
    }

    private void signIn(boolean canClockIn) {
        WidgetStore.prefs(context).edit()
                .putBoolean(WidgetStore.SIGNED_IN, true)
                .putBoolean(WidgetStore.CAN_CLOCK_IN, canClockIn)
                .putString(WidgetStore.WEEK_TOTAL, "£412.50")
                .putString(WidgetStore.WEEK_DETAIL, "31.5h · 4 shifts")
                .putString(WidgetStore.WEEK_LABEL, "Week ending Sun 21 Dec")
                .commit();
    }

    private View render(String shotName) throws Exception {
        FrameLayout parent = new FrameLayout(context);
        View view = PayweekWidgetProvider.build(context).apply(context, parent);
        float d = context.getResources().getDisplayMetrics().density;
        int w = (int) (320 * d), h = (int) (156 * d);
        view.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY));
        view.layout(0, 0, w, h);
        String dir = System.getProperty("widgetShots");
        if (dir != null && !dir.isEmpty()) {
            Bitmap bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            view.draw(new Canvas(bitmap));
            new File(dir).mkdirs();
            try (FileOutputStream out = new FileOutputStream(new File(dir, shotName + ".png"))) {
                bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
            }
        }
        return view;
    }

    private static String text(View root, int id) {
        return ((TextView) root.findViewById(id)).getText().toString();
    }

    private void tapClockIn() {
        new WidgetActionReceiver().onReceive(context,
                new Intent(context, WidgetActionReceiver.class).setAction(WidgetActionReceiver.ACTION_CLOCK_IN));
    }

    @Test
    public void signedOutShowsNoFigures() throws Exception {
        View v = render("1-signed-out");
        assertEquals("Sign in", text(v, R.id.week_total));
        assertEquals("Open Payweek to see your week", text(v, R.id.week_detail));
        assertEquals(View.INVISIBLE, v.findViewById(R.id.clock_status).getVisibility());
        assertEquals("Open", ((Button) v.findViewById(R.id.clock_button)).getText().toString());
    }

    @Test
    public void readyToClockIn() throws Exception {
        signIn(true);
        View v = render("2-ready");
        assertEquals("£412.50", text(v, R.id.week_total));
        assertEquals("31.5h · 4 shifts", text(v, R.id.week_detail));
        assertEquals("Week ending Sun 21 Dec", text(v, R.id.week_label));
        assertEquals("Not on the clock", text(v, R.id.clock_title));
        assertEquals(View.GONE, v.findViewById(R.id.clock_timer).getVisibility());
        assertEquals("Clock in", ((Button) v.findViewById(R.id.clock_button)).getText().toString());
    }

    @Test
    public void clockInStartsTheClockOnce() throws Exception {
        signIn(true);
        tapClockIn();
        String first = WidgetStore.getClock(context);
        assertNotNull(first);
        assertTrue(WidgetStore.parseIso(first) > 0);
        assertTrue(first.matches("\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\d\\.\\d{3}Z"));

        View v = render("3-on-the-clock");
        assertEquals("On the clock", text(v, R.id.clock_title));
        assertEquals(View.VISIBLE, v.findViewById(R.id.clock_timer).getVisibility());
        assertTrue(text(v, R.id.clock_since).startsWith("since "));
        assertEquals("Clock out", ((Button) v.findViewById(R.id.clock_button)).getText().toString());

        // A second tap must not move the start time.
        Thread.sleep(5);
        tapClockIn();
        assertEquals(first, WidgetStore.getClock(context));
    }

    @Test
    public void refusesWithNothingToClockInto() throws Exception {
        signIn(false);
        View v = render("4-log-first");
        assertEquals("Log a shift first", text(v, R.id.clock_title));
        assertEquals("Open", ((Button) v.findViewById(R.id.clock_button)).getText().toString());
        tapClockIn();
        assertNull(WidgetStore.getClock(context));
    }

    @Test
    public void refusesWhenSignedOut() {
        tapClockIn();
        assertNull(WidgetStore.getClock(context));
    }

    @Test
    public void readsTheAppsOwnTimestamps() {
        // What new Date().toISOString() produces in the app.
        assertEquals(1766217480000L, WidgetStore.parseIso("2025-12-20T07:58:00.000Z"));
        assertEquals(1766217480000L, WidgetStore.parseIso("2025-12-20T07:58:00Z"));
        assertEquals(-1, WidgetStore.parseIso("not a time"));
        assertEquals(-1, WidgetStore.parseIso(null));
    }
}
