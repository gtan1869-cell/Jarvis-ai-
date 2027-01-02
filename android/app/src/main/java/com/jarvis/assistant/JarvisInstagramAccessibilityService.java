package com.jarvis.assistant;

import android.accessibilityservice.AccessibilityService;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

public class JarvisInstagramAccessibilityService extends AccessibilityService {

    private static volatile JarvisInstagramAccessibilityService instance;
    private static final String INSTAGRAM = "com.instagram.android";

    private static final Set<String> SAFE_LABELS = new HashSet<>(Arrays.asList(
        "home", "search", "reels", "profile", "explore",
        "back", "close", "menu"
    ));

    @Override
    public void onServiceConnected() {
        super.onServiceConnected();
        instance = this;
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        // No event text is collected, stored, or transmitted.
    }

    @Override
    public void onInterrupt() {
    }

    @Override
    public void onDestroy() {
        if (instance == this) {
            instance = null;
        }
        super.onDestroy();
    }

    public static boolean isConnected() {
        return instance != null;
    }

    public static boolean clickSafeNavigation(String requested) {
        JarvisInstagramAccessibilityService service = instance;

        if (service == null || requested == null) {
            return false;
        }

        String wanted = requested.trim().toLowerCase(Locale.ROOT);

        if (!SAFE_LABELS.contains(wanted)) {
            return false;
        }

        AccessibilityNodeInfo root = service.getRootInActiveWindow();

        if (root == null) {
            return false;
        }

        try {
            if (root.getPackageName() == null ||
                !INSTAGRAM.contentEquals(root.getPackageName())) {
                return false;
            }

            return clickNode(root, wanted);
        } finally {
            root.recycle();
        }
    }

    private static boolean clickNode(
        AccessibilityNodeInfo node,
        String wanted
    ) {
        return clickNode(node, wanted, null);
    }

    private static boolean clickNode(
        AccessibilityNodeInfo node,
        String wanted,
        AccessibilityNodeInfo parent
    ) {
        if (node == null) {
            return false;
        }

        CharSequence text = node.getText();
        CharSequence description = node.getContentDescription();

        boolean matches =
            (text != null &&
             wanted.equalsIgnoreCase(text.toString().trim())) ||
            (description != null &&
             wanted.equalsIgnoreCase(description.toString().trim()));

        if (matches) {
            if (node.isClickable() && node.isEnabled() &&
                node.performAction(AccessibilityNodeInfo.ACTION_CLICK)) {
                return true;
            }

            if (parent != null && parent.isClickable() && parent.isEnabled() &&
                parent.performAction(AccessibilityNodeInfo.ACTION_CLICK)) {
                return true;
            }
        }

        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo child = node.getChild(i);

            if (child == null) {
                continue;
            }

            try {
                if (clickNode(child, wanted, node)) {
                    return true;
                }
            } finally {
                child.recycle();
            }
        }

        return false;
    }
}
