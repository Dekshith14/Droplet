package com.droplet.app

import android.content.Context
import android.os.Handler
import android.os.Looper
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class DropletReminderModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "DropletReminder"

  @ReactMethod
  fun syncReminders(remindersJson: String, promise: Promise) {
    try {
      DropletReminderReceiver.ensureChannel(reactApplicationContext)
      DropletReminderReceiver.saveRemindersAndReschedule(reactApplicationContext, remindersJson)
      promise.resolve(true)
    } catch (t: Throwable) {
      promise.reject("REMINDER_SYNC_ERR", t)
    }
  }

  @ReactMethod
  fun syncWeeklyRecap(enabled: Boolean, day: String, timeHHMM: String, promise: Promise) {
    try {
      DropletReminderReceiver.ensureChannel(reactApplicationContext)
      DropletReminderReceiver.saveWeeklyAndReschedule(
        reactApplicationContext,
        enabled,
        day,
        timeHHMM
      )
      promise.resolve(true)
    } catch (t: Throwable) {
      promise.reject("WEEKLY_SYNC_ERR", t)
    }
  }

  @ReactMethod
  fun sendTestNotification(goalTitle: String, promise: Promise) {
    try {
      val ctx = reactApplicationContext
      Handler(Looper.getMainLooper()).postDelayed({
        DropletReminderReceiver.postTestNotification(ctx, goalTitle)
      }, 2000L)
      promise.resolve(true)
    } catch (t: Throwable) {
      promise.reject("TEST_NOTIF_ERR", t)
    }
  }

  @ReactMethod
  fun consumePendingDoneDates(promise: Promise) {
    try {
      val prefs = reactApplicationContext.getSharedPreferences(
        DropletReminderReceiver.PREFS_NAME,
        Context.MODE_PRIVATE
      )
      val raw = prefs.getString(DropletReminderReceiver.KEY_PENDING_DONE, "[]") ?: "[]"
      if (raw != "[]") {
        prefs.edit().putString(DropletReminderReceiver.KEY_PENDING_DONE, "[]").apply()
      }
      promise.resolve(raw)
    } catch (t: Throwable) {
      promise.resolve("[]")
    }
  }
}
