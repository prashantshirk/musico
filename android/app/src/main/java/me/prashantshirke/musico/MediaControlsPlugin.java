package me.prashantshirke.musico;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.Log;
import android.webkit.WebView;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.core.content.pm.PackageInfoCompat;
import com.getcapacitor.Bridge;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

@CapacitorPlugin(name = "MediaControls")
public class MediaControlsPlugin extends Plugin {
    private static final String RELEASE_PREFIX = "https://github.com/prashantshirk/musico/releases/download/";
    private static volatile Bridge staticBridge;
    private static final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Override
    public void load() {
        staticBridge = getBridge();
    }

    @Override
    protected void handleOnDestroy() {
        if (staticBridge == getBridge()) {
            staticBridge = null;
            getContext().stopService(new Intent(getContext(), MediaPlaybackService.class));
        }
        super.handleOnDestroy();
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
        mainHandler.post(() -> {
            try {
                if (!MediaPlaybackService.updateRunning(intent)) {
                    ContextCompat.startForegroundService(getContext(), intent);
                }
                call.resolve();
            } catch (RuntimeException e) {
                Log.w("Musico", "Could not start playback service", e);
                call.reject("Could not start playback service", e);
            }
        });
    }

    @PluginMethod
    public void getAppInfo(PluginCall call) {
        try {
            Context context = getContext();
            PackageInfo info = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            PowerManager power = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            JSObject result = new JSObject();
            result.put("versionCode", PackageInfoCompat.getLongVersionCode(info));
            result.put("batteryUnrestricted", power.isIgnoringBatteryOptimizations(context.getPackageName()));
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Could not read app info", e);
        }
    }

    @SuppressLint("BatteryLife")
    @PluginMethod
    public void allowBackground(PluginCall call) {
        try {
            getActivity().startActivity(new Intent(
                    Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                    Uri.parse("package:" + getContext().getPackageName())));
            call.resolve();
        } catch (RuntimeException e) {
            call.reject("Battery settings are not available", e);
        }
    }

    @PluginMethod
    public void installUpdate(PluginCall call) {
        String url = call.getString("url", "");
        if (url == null || !url.startsWith(RELEASE_PREFIX)) {
            call.reject("Untrusted update URL");
            return;
        }
        new Thread(() -> {
            try {
                File apk = new File(getContext().getCacheDir(), "Musico.apk");
                download(url, apk);
                Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apk);
                Intent install = new Intent(Intent.ACTION_VIEW)
                        .setDataAndType(uri, "application/vnd.android.package-archive")
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                getActivity().startActivity(install);
                call.resolve();
            } catch (Exception e) {
                call.reject("Update failed", e);
            }
        }, "musico-update").start();
    }

    private static void download(String url, File target) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) new URL(url).openConnection();
        connection.setConnectTimeout(15000);
        connection.setReadTimeout(30000);
        try {
            if (connection.getResponseCode() != HttpURLConnection.HTTP_OK) {
                throw new IOException("HTTP " + connection.getResponseCode());
            }
            try (InputStream input = connection.getInputStream(); OutputStream output = new FileOutputStream(target)) {
                byte[] buffer = new byte[65536];
                int read;
                while ((read = input.read(buffer)) != -1) output.write(buffer, 0, read);
            }
        } finally {
            connection.disconnect();
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        Intent intent = new Intent(getContext(), MediaPlaybackService.class);
        getContext().stopService(intent);
        call.resolve();
    }
}
