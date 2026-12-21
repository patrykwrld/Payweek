package app.payweek.widget;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * How the app talks to the widget (src/lib/widget.ts on the other side).
 * update: the week snapshot. setClock / getClock: the running clock-in.
 */
@CapacitorPlugin(name = "PayweekWidget")
public class PayweekWidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        WidgetStore.prefs(getContext()).edit()
                .putBoolean(WidgetStore.SIGNED_IN, Boolean.TRUE.equals(call.getBoolean("signedIn", false)))
                .putBoolean(WidgetStore.CAN_CLOCK_IN, Boolean.TRUE.equals(call.getBoolean("canClockIn", false)))
                .putString(WidgetStore.WEEK_TOTAL, call.getString("weekTotal", ""))
                .putString(WidgetStore.WEEK_DETAIL, call.getString("weekDetail", ""))
                .putString(WidgetStore.WEEK_LABEL, call.getString("weekLabel", ""))
                .apply();
        PayweekWidgetProvider.refreshAll(getContext());
        call.resolve();
    }

    @PluginMethod
    public void setClock(PluginCall call) {
        String value = call.getData().optString("clockedInAt", "");
        if (call.getData().isNull("clockedInAt")) value = null;
        WidgetStore.setClock(getContext(), value);
        PayweekWidgetProvider.refreshAll(getContext());
        call.resolve();
    }

    @PluginMethod
    public void getClock(PluginCall call) {
        JSObject result = new JSObject();
        String value = WidgetStore.getClock(getContext());
        result.put("clockedInAt", value == null ? JSObject.NULL : value);
        call.resolve(result);
    }
}
