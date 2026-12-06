package me.prashantshirke.musico;

import android.content.Intent;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;
import androidx.core.content.ContextCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "MediaControls")
public class MediaControlsPlugin extends Plugin {
    private static Bridge staticBridge;
    private static final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Override
    public void load() {
        staticBridge = getBridge();
    }

    public static void emitAction(String action, long seekMs) {
        final Bridge bridge = staticBridge;
        if (bridge == null) return;
        final String js = "window.__musicoMediaAction && window.__musicoMediaAction({\"action\":\""
                + action + "\",\"positionSec\":" + (seekMs / 1000.0) + "});";
        mainHandler.post(() -> {
            WebView webView = bridge.getWebView();
            if (webView != null) {
                webView.evaluateJavascript(js, null);
            }
        });
    }

    @PluginMethod
    public void updateState(PluginCall call) {
        Intent intent = new Intent(getContext(), MediaPlaybackService.class);
        intent.setAction(MediaPlaybackService.ACTION_UPDATE);
        intent.putExtra("title", call.getString("title", ""));
        intent.putExtra("artist", call.getString("artist", ""));
        intent.putExtra("album", call.getString("album", ""));
        intent.putExtra("coverUrl", call.getString("coverUrl", ""));
        intent.putExtra("isPlaying", Boolean.TRUE.equals(call.getBoolean("isPlaying", false)));
        Double durationMs = call.getDouble("durationMs", 0.0);
        Double positionMs = call.getDouble("positionMs", 0.0);
        intent.putExtra("durationMs", durationMs != null ? durationMs.longValue() : 0L);
        intent.putExtra("positionMs", positionMs != null ? positionMs.longValue() : 0L);
        ContextCompat.startForegroundService(getContext(), intent);
        call.resolve();
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Intent intent = new Intent(getContext(), MediaPlaybackService.class);
        getContext().stopService(intent);
        call.resolve();
    }
}
