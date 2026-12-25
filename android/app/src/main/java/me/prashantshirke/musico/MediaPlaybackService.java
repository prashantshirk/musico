package me.prashantshirke.musico;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioManager;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;
import androidx.media.app.NotificationCompat.MediaStyle;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MediaPlaybackService extends Service {
    public static final String CHANNEL_ID = "musico_playback";
    public static final int NOTIFICATION_ID = 4201;

    public static final String ACTION_UPDATE = "me.prashantshirke.musico.ACTION_UPDATE";
    public static final String ACTION_PLAY = "me.prashantshirke.musico.ACTION_PLAY";
    public static final String ACTION_PAUSE = "me.prashantshirke.musico.ACTION_PAUSE";
    public static final String ACTION_NEXT = "me.prashantshirke.musico.ACTION_NEXT";
    public static final String ACTION_PREV = "me.prashantshirke.musico.ACTION_PREV";

    private static volatile boolean sIsPlaying = false;
    private static MediaPlaybackService running;

    static boolean updateRunning(Intent intent) {
        if (running == null) return false;
        running.applyUpdate(intent);
        return true;
    }

    public static boolean isServicePlaying() {
        return sIsPlaying;
    }

    private MediaSessionCompat mediaSession;
    private PowerManager.WakeLock wakeLock;
    private WifiManager.WifiLock wifiLock;
    private final BroadcastReceiver noisyReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            MediaControlsPlugin.emitAction("pause", 0);
        }
    };
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    private String currentTitle = "Musico";
    private String currentArtist = "";
    private String currentAlbum = "";
    private volatile String currentCoverUrl = "";
    private volatile Bitmap currentBitmap = null;
    private long currentDurationMs = 0;
    private long currentPositionMs = 0;
    private boolean isPlaying = false;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();

        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Musico::PlaybackWakeLock");
            wakeLock.setReferenceCounted(false);
        }

        WifiManager wifi = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        if (wifi != null) {
            wifiLock = wifi.createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "Musico::PlaybackWifiLock");
            wifiLock.setReferenceCounted(false);
        }

        ContextCompat.registerReceiver(this, noisyReceiver,
                new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY), ContextCompat.RECEIVER_NOT_EXPORTED);

        mediaSession = new MediaSessionCompat(this, "MusicoMediaSession");
        mediaSession.setCallback(new MediaSessionCompat.Callback() {
            @Override
            public void onPlay() {
                MediaControlsPlugin.emitAction("play", 0);
            }

            @Override
            public void onPause() {
                MediaControlsPlugin.emitAction("pause", 0);
            }

            @Override
            public void onSkipToNext() {
                MediaControlsPlugin.emitAction("next", 0);
            }

            @Override
            public void onSkipToPrevious() {
                MediaControlsPlugin.emitAction("previous", 0);
            }

            @Override
            public void onSeekTo(long pos) {
                MediaControlsPlugin.emitAction("seek", pos);
            }
        });
        mediaSession.setActive(true);
        running = this;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent == null ? null : intent.getAction();
        if (ACTION_UPDATE.equals(action)) {
            applyUpdate(intent);
            return START_NOT_STICKY;
        }

        updateSessionAndNotification();
        if (ACTION_PLAY.equals(action)) MediaControlsPlugin.emitAction("play", 0);
        else if (ACTION_PAUSE.equals(action)) MediaControlsPlugin.emitAction("pause", 0);
        else if (ACTION_NEXT.equals(action)) MediaControlsPlugin.emitAction("next", 0);
        else if (ACTION_PREV.equals(action)) MediaControlsPlugin.emitAction("previous", 0);
        else stopSelf();
        return START_NOT_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        stopSelf();
        super.onTaskRemoved(rootIntent);
    }

    private void applyUpdate(Intent intent) {
        String title = intent.getStringExtra("title");
        String artist = intent.getStringExtra("artist");
        String album = intent.getStringExtra("album");
        String coverUrl = intent.getStringExtra("coverUrl");
        boolean playing = intent.getBooleanExtra("isPlaying", false);
        long durationMs = intent.getLongExtra("durationMs", 0);
        long positionMs = intent.getLongExtra("positionMs", 0);

        if (title != null) currentTitle = title;
        if (artist != null) currentArtist = artist;
        if (album != null) currentAlbum = album;
        isPlaying = playing;
        sIsPlaying = playing;
        currentDurationMs = Math.max(0, durationMs);
        currentPositionMs = Math.max(0, positionMs);

        if (isPlaying) {
            if (wakeLock != null) wakeLock.acquire(4 * 60 * 60 * 1000L);
            if (wifiLock != null) wifiLock.acquire();
        } else {
            releaseLocks();
        }

        boolean artworkChanged = coverUrl != null && !coverUrl.isEmpty() && !coverUrl.equals(currentCoverUrl);
        if (artworkChanged) {
            currentCoverUrl = coverUrl;
            currentBitmap = null;
        }
        updateSessionAndNotification();
        if (artworkChanged) loadArtworkAsync(coverUrl);
    }

    private void releaseLocks() {
        if (wakeLock != null && wakeLock.isHeld()) wakeLock.release();
        if (wifiLock != null && wifiLock.isHeld()) wifiLock.release();
    }

    private void loadArtworkAsync(String urlStr) {
        executor.execute(() -> {
            try {
                URL url = new URL(urlStr);
                HttpURLConnection conn = (HttpURLConnection) url.openConnection();
                conn.setConnectTimeout(5000);
                conn.setReadTimeout(5000);
                conn.setDoInput(true);
                conn.connect();
                try (InputStream input = conn.getInputStream()) {
                    Bitmap bmp = BitmapFactory.decodeStream(input);
                    if (bmp != null && urlStr.equals(currentCoverUrl)) {
                        ContextCompat.getMainExecutor(this).execute(() -> {
                            if (running != this || !urlStr.equals(currentCoverUrl)) return;
                            currentBitmap = bmp;
                            updateSessionAndNotification();
                        });
                    }
                }
            } catch (Exception ignored) {
            }
        });
    }

    private void updateSessionAndNotification() {
        int stateCode = isPlaying ? PlaybackStateCompat.STATE_PLAYING : PlaybackStateCompat.STATE_PAUSED;
        long actions = PlaybackStateCompat.ACTION_PLAY
                | PlaybackStateCompat.ACTION_PAUSE
                | PlaybackStateCompat.ACTION_PLAY_PAUSE
                | PlaybackStateCompat.ACTION_SKIP_TO_NEXT
                | PlaybackStateCompat.ACTION_SKIP_TO_PREVIOUS
                | PlaybackStateCompat.ACTION_SEEK_TO;

        mediaSession.setPlaybackState(new PlaybackStateCompat.Builder()
                .setActions(actions)
                .setState(stateCode, currentPositionMs, isPlaying ? 1.0f : 0f)
                .build());

        MediaMetadataCompat.Builder meta = new MediaMetadataCompat.Builder()
                .putString(MediaMetadataCompat.METADATA_KEY_TITLE, currentTitle)
                .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, currentArtist)
                .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, currentAlbum)
                .putLong(MediaMetadataCompat.METADATA_KEY_DURATION, currentDurationMs);
        if (currentBitmap != null) {
            meta.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, currentBitmap);
        }
        mediaSession.setMetadata(meta.build());

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(
                this, 0, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);

        PendingIntent prevIntent = serviceIntent(ACTION_PREV, 1);
        PendingIntent playPauseIntent = serviceIntent(isPlaying ? ACTION_PAUSE : ACTION_PLAY, 2);
        PendingIntent nextIntent = serviceIntent(ACTION_NEXT, 3);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_music)
                .setContentTitle(currentTitle)
                .setContentText(currentArtist)
                .setSubText(currentAlbum)
                .setContentIntent(contentIntent)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOnlyAlertOnce(true)
                .setShowWhen(false)
                .setOngoing(isPlaying)
                .addAction(android.R.drawable.ic_media_previous, "Previous", prevIntent)
                .addAction(
                        isPlaying ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                        isPlaying ? "Pause" : "Play",
                        playPauseIntent
                )
                .addAction(android.R.drawable.ic_media_next, "Next", nextIntent)
                .setStyle(new MediaStyle()
                        .setMediaSession(mediaSession.getSessionToken())
                        .setShowActionsInCompactView(0, 1, 2));

        if (currentBitmap != null) {
            builder.setLargeIcon(currentBitmap);
        }

        Notification notification = builder.build();
        startForeground(NOTIFICATION_ID, notification);
    }

    private PendingIntent serviceIntent(String action, int requestCode) {
        Intent intent = new Intent(this, MediaPlaybackService.class);
        intent.setAction(action);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            return PendingIntent.getForegroundService(this, requestCode, intent, flags);
        }
        return PendingIntent.getService(this, requestCode, intent, flags);
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Now Playing",
                    NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Playback controls and lock-screen media notification");
            channel.setShowBadge(false);
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    @Override
    public void onDestroy() {
        sIsPlaying = false;
        running = null;
        releaseLocks();
        unregisterReceiver(noisyReceiver);
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
        }
        executor.shutdownNow();
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
