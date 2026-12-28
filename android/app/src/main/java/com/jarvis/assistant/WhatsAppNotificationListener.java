package com.jarvis.assistant;

import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import android.content.Intent;
import android.app.Notification;
import android.os.Bundle;
import android.text.TextUtils;

public class WhatsAppNotificationListener
        extends NotificationListenerService {

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (!"com.whatsapp".equals(sbn.getPackageName())) {
            return;
        }

        Notification notification = sbn.getNotification();
        if (notification == null || notification.extras == null) {
            return;
        }

        Bundle extras = notification.extras;

        CharSequence title = extras.getCharSequence(
            Notification.EXTRA_TITLE
        );

        CharSequence text = extras.getCharSequence(
            Notification.EXTRA_BIG_TEXT
        );

        if (TextUtils.isEmpty(text)) {
            text = extras.getCharSequence(Notification.EXTRA_TEXT);
        }

        if (TextUtils.isEmpty(title) && TextUtils.isEmpty(text)) {
            return;
        }

        Intent intent = new Intent(
            "com.jarvis.assistant.WHATSAPP_NOTIFICATION"
        );

        intent.setPackage(getPackageName());
        intent.putExtra("title", title == null ? "" : title.toString());
        intent.putExtra("text", text == null ? "" : text.toString());

        sendBroadcast(intent);
    }
}
