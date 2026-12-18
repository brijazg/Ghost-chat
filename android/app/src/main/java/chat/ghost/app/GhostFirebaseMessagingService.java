package chat.ghost.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;

public final class GhostFirebaseMessagingService extends FirebaseMessagingService {
    private static final String CHANNEL_ID = "ghostchat_messages";

    @Override
    public void onNewToken(String token) {
        super.onNewToken(token);
        getSharedPreferences("ghostchat-fcm", MODE_PRIVATE)
                .edit()
                .putString("token", token)
                .apply();
        Log.i("GhostChat", "FCM device token refreshed");
    }

    @Override
    public void onMessageReceived(RemoteMessage message) {
        super.onMessageReceived(message);
        // Never show message text or sender metadata from a push payload.
        // The encrypted mailbox is fetched only after the user opens and unlocks the vault.
        showGenericNotification();
    }

    private void showGenericNotification() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) return;
        NotificationManager manager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (manager == null) return;

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "New messages",
                    NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Alerts that a new encrypted Ghost Chat message is waiting.");
            manager.createNotificationChannel(channel);
        }

        Intent launch = new Intent(this, MainActivity.class);
        launch.setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pending = PendingIntent.getActivity(
                this,
                4102,
                launch,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);
        Notification notification = builder
                .setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle("Ghost Chat")
                .setContentText("You have a new encrypted message.")
                .setAutoCancel(true)
                .setCategory(Notification.CATEGORY_MESSAGE)
                .setPriority(Notification.PRIORITY_HIGH)
                .setContentIntent(pending)
                .build();
        manager.notify(4103, notification);
    }
}
