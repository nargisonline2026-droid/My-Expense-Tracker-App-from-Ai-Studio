package com.myexpense.app;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private AdManager adManager;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        
        // Initialize AdManager on App startup
        adManager = AdManager.Companion.getInstance(this);
        
        // Load and show banner ad
        adManager.showBanner();
    }

    @Override
    protected void onDestroy() {
        if (adManager != null) {
            adManager.destroy();
        }
        super.onDestroy();
    }
}
