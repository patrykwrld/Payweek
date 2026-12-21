package app.payweek;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

import app.payweek.widget.PayweekWidgetPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Local plugins have to be registered before the bridge starts.
        registerPlugin(PayweekWidgetPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
