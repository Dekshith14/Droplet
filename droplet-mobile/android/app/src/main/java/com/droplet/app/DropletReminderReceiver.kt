package com.droplet.app

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale

class DropletReminderReceiver : BroadcastReceiver() {

  override fun onReceive(context: Context, intent: Intent?) {
    val action = intent?.action ?: return
    val pendingResult = goAsync()
    val pm = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
    val wakeLock = try {
      pm?.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "droplet:reminder_wl")?.apply {
        acquire(6000L)
      }
    } catch (_: Throwable) {
      null
    }

    try {
      ensureChannel(context)
      when (action) {
        ACTION_FIRE_REMINDER -> handleFireGoal(context, intent)
        ACTION_FIRE_WEEKLY_RECAP -> handleFireWeeklyRecap(context)
        ACTION_MARK_DONE -> handleMarkDone(context, intent)
        ACTION_DISMISS -> {
          val notifId = intent.getIntExtra(EXTRA_NOTIF_ID, 0)
          if (notifId != 0) {
            NotificationManagerCompat.from(context).cancel(notifId)
          }
        }
        Intent.ACTION_BOOT_COMPLETED,
        Intent.ACTION_MY_PACKAGE_REPLACED,
        Intent.ACTION_TIME_CHANGED,
        Intent.ACTION_TIMEZONE_CHANGED,
        "android.intent.action.QUICKBOOT_POWERON",
        "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED" -> {
          rescheduleAllFromPrefs(context)
        }
      }
    } finally {
      try {
        if (wakeLock?.isHeld == true) wakeLock.release()
      } catch (_: Throwable) {
      }
      pendingResult.finish()
    }
  }

  private fun handleFireGoal(context: Context, intent: Intent) {
    val goalId = intent.getStringExtra(EXTRA_GOAL_ID) ?: return
    val title = intent.getStringExtra(EXTRA_GOAL_TITLE) ?: "your daily goal"
    val timeHHMM = intent.getStringExtra(EXTRA_GOAL_TIME) ?: "19:00"
    val offset = intent.getIntExtra(EXTRA_OFFSET_MINS, 0)

    // Always advance alarm to tomorrow natively (100% offline, zero JS needed)
    scheduleNextGoalOffset(context, goalId, title, timeHHMM, offset, minAheadMs = 20_000L)

    // Verify goal reminder is still enabled in local prefs
    val reminders = loadReminders(context)
    val active = reminders.firstOrNull { it.goalId == goalId && it.enabled } ?: return

    // Skip remaining countdowns for today only if user already tapped Mark Done on an earlier offset today
    val today = todayISO()
    val donePrefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    if (donePrefs.getString("done_today_$goalId", "") == today) {
      return
    }

    val cleanTitle = active.title.trim().ifEmpty { "your daily goal" }
    val (heading, body) = buildPersonalizedCopy(cleanTitle, offset)
    val notifId = requestCodeFor(goalId, offset)
    val isExactTime = offset == 0

    postReminderNotification(
      context = context,
      notifId = notifId,
      heading = heading,
      body = body,
      goalId = goalId,
      persistent = isExactTime,
      includeActions = true
    )
  }

  private fun handleFireWeeklyRecap(context: Context) {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    if (!prefs.getBoolean(KEY_WEEKLY_ENABLED, false)) return
    val day = prefs.getString(KEY_WEEKLY_DAY, "friday") ?: "friday"
    val time = prefs.getString(KEY_WEEKLY_TIME, "17:00") ?: "17:00"

    scheduleNextWeeklyRecap(context, day, time, minAheadMs = 60_000L)

    postReminderNotification(
      context = context,
      notifId = WEEKLY_RECAP_NOTIF_ID,
      heading = "Time for your weekly recap",
      body = "Review your week's wins, challenges, and goal consistency in Droplet.",
      goalId = null,
      persistent = false,
      includeActions = false
    )
  }

  private fun handleMarkDone(context: Context, intent: Intent) {
    val goalId = intent.getStringExtra(EXTRA_GOAL_ID) ?: "__daily__"
    val today = todayISO()
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    prefs.edit().putString("done_today_$goalId", today).apply()

    // Record for JS reconciliation on next app open
    val pendingRaw = prefs.getString(KEY_PENDING_DONE, "[]") ?: "[]"
    val arr = try {
      JSONArray(pendingRaw)
    } catch (_: Throwable) {
      JSONArray()
    }
    arr.put(JSONObject().apply {
      put("dateISO", today)
      put("goalId", goalId)
    })
    prefs.edit().putString(KEY_PENDING_DONE, arr.toString()).apply()

    // Update Android Home Screen Widget immediately
    val widgetPrefs = context.getSharedPreferences("droplet_widget", Context.MODE_PRIVATE)
    widgetPrefs.edit().putBoolean("todayDone", true).apply()
    DropletWidgetProvider.updateAll(context)

    // Dismiss all active notification cards for this goal
    val nm = NotificationManagerCompat.from(context)
    for (offset in REMINDER_OFFSETS) {
      nm.cancel(requestCodeFor(goalId, offset))
    }
  }

  companion object {
    const val CHANNEL_ID = "goal-reminders"
    const val PREFS_NAME = "droplet_native_reminders"
    const val KEY_REMINDERS_JSON = "reminders_json"
    const val KEY_WEEKLY_ENABLED = "weekly_enabled"
    const val KEY_WEEKLY_DAY = "weekly_day"
    const val KEY_WEEKLY_TIME = "weekly_time"
    const val KEY_PENDING_DONE = "pending_done_json"

    const val ACTION_FIRE_REMINDER = "com.droplet.app.ACTION_FIRE_REMINDER"
    const val ACTION_FIRE_WEEKLY_RECAP = "com.droplet.app.ACTION_FIRE_WEEKLY_RECAP"
    const val ACTION_MARK_DONE = "com.droplet.app.ACTION_MARK_DONE"
    const val ACTION_DISMISS = "com.droplet.app.ACTION_DISMISS"

    const val EXTRA_GOAL_ID = "goalId"
    const val EXTRA_GOAL_TITLE = "goalTitle"
    const val EXTRA_GOAL_TIME = "goalTime"
    const val EXTRA_OFFSET_MINS = "offsetMins"
    const val EXTRA_NOTIF_ID = "notifId"

    val REMINDER_OFFSETS = intArrayOf(10, 5, 2, 1, 0)
    private const val WEEKLY_RECAP_REQ_CODE = 88991
    private const val WEEKLY_RECAP_NOTIF_ID = 88992
    private const val TEST_NOTIF_ID = 88999

    data class StoredReminder(
      val goalId: String,
      val title: String,
      val time: String,
      val enabled: Boolean
    )

    private fun todayISO(): String =
      SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())

    fun requestCodeFor(goalId: String, offset: Int): Int {
      val hash = "${goalId}_${offset}".hashCode()
      return (hash and 0x3FFFFFFF) + 1000
    }

    fun ensureChannel(context: Context) {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
      val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager ?: return
      if (nm.getNotificationChannel(CHANNEL_ID) != null) return
      val soundUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
      val channel = NotificationChannel(
        CHANNEL_ID,
        "Goal Reminders",
        NotificationManager.IMPORTANCE_HIGH
      ).apply {
        description = "Offline countdown & goal reminder alerts"
        enableLights(true)
        lightColor = 0xFFEA580C.toInt()
        enableVibration(true)
        vibrationPattern = longArrayOf(0L, 220L, 120L, 220L)
        lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
        setSound(
          soundUri,
          AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
        )
      }
      nm.createNotificationChannel(channel)
    }

    fun buildPersonalizedCopy(title: String, offsetMins: Int): Pair<String, String> {
      val cleanTitle = title.trim().ifEmpty { "your daily goal" }
      return when (offsetMins) {
        10 -> "$cleanTitle in 10 minutes" to "10 min heads-up: get ready to lock in on \"$cleanTitle\"."
        5 -> "$cleanTitle in 5 minutes" to "5 minutes left — wrap up and prepare for \"$cleanTitle\"."
        2 -> "$cleanTitle in 2 minutes" to "Almost time! 2 minutes until \"$cleanTitle\"."
        1 -> "$cleanTitle in 1 minute" to "1 minute to go — time to start \"$cleanTitle\"."
        else -> "Time for $cleanTitle" to "Your scheduled goal \"$cleanTitle\" is active now. Stay consistent!"
      }
    }

    private fun parseTimeHHMM(timeHHMM: String): Pair<Int, Int> {
      val parts = timeHHMM.split(":")
      val h = parts.getOrNull(0)?.toIntOrNull()?.coerceIn(0, 23) ?: 19
      val m = parts.getOrNull(1)?.toIntOrNull()?.coerceIn(0, 59) ?: 0
      return h to m
    }

    private fun parseWeekday(day: String): Int = when (day.lowercase(Locale.US)) {
      "sunday" -> Calendar.SUNDAY
      "monday" -> Calendar.MONDAY
      "tuesday" -> Calendar.TUESDAY
      "wednesday" -> Calendar.WEDNESDAY
      "thursday" -> Calendar.THURSDAY
      "friday" -> Calendar.FRIDAY
      "saturday" -> Calendar.SATURDAY
      else -> Calendar.FRIDAY
    }

    fun saveRemindersAndReschedule(context: Context, remindersJson: String) {
      val prev = loadReminders(context)
      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      prefs.edit().putString(KEY_REMINDERS_JSON, remindersJson).apply()
      val next = loadReminders(context)

      // Cancel alarms only for previously known goals (never wipe already-delivered taskbar notifications!)
      val nextIds = next.map { it.goalId }.toSet()
      for (old in prev) {
        if (!old.enabled || !nextIds.contains(old.goalId)) {
          cancelGoalAlarms(context, old.goalId)
        }
      }
      for (rem in next) {
        if (!rem.enabled) {
          cancelGoalAlarms(context, rem.goalId)
        } else {
          for (offset in REMINDER_OFFSETS) {
            scheduleNextGoalOffset(context, rem.goalId, rem.title, rem.time, offset, minAheadMs = 1_500L)
          }
        }
      }
    }

    fun saveWeeklyAndReschedule(context: Context, enabled: Boolean, day: String, timeHHMM: String) {
      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      prefs.edit()
        .putBoolean(KEY_WEEKLY_ENABLED, enabled)
        .putString(KEY_WEEKLY_DAY, day)
        .putString(KEY_WEEKLY_TIME, timeHHMM)
        .apply()
      if (!enabled) {
        cancelWeeklyAlarm(context)
      } else {
        scheduleNextWeeklyRecap(context, day, timeHHMM, minAheadMs = 1_500L)
      }
    }

    fun rescheduleAllFromPrefs(context: Context) {
      ensureChannel(context)
      val reminders = loadReminders(context)
      for (rem in reminders) {
        if (rem.enabled) {
          for (offset in REMINDER_OFFSETS) {
            scheduleNextGoalOffset(context, rem.goalId, rem.title, rem.time, offset, minAheadMs = 1_500L)
          }
        }
      }
      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      if (prefs.getBoolean(KEY_WEEKLY_ENABLED, false)) {
        val day = prefs.getString(KEY_WEEKLY_DAY, "friday") ?: "friday"
        val time = prefs.getString(KEY_WEEKLY_TIME, "17:00") ?: "17:00"
        scheduleNextWeeklyRecap(context, day, time, minAheadMs = 1_500L)
      }
    }

    private fun loadReminders(context: Context): List<StoredReminder> {
      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      val raw = prefs.getString(KEY_REMINDERS_JSON, "[]") ?: "[]"
      val list = mutableListOf<StoredReminder>()
      try {
        val arr = JSONArray(raw)
        for (i in 0 until arr.length()) {
          val obj = arr.optJSONObject(i) ?: continue
          val goalId = obj.optString("goalId", "")
          if (goalId.isEmpty()) continue
          list.add(
            StoredReminder(
              goalId = goalId,
              title = obj.optString("title", "Daily goal"),
              time = obj.optString("time", "19:00"),
              enabled = obj.optBoolean("enabled", false)
            )
          )
        }
      } catch (_: Throwable) {
      }
      return list
    }

    private fun cancelGoalAlarms(context: Context, goalId: String) {
      val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
      for (offset in REMINDER_OFFSETS) {
        val intent = Intent(context, DropletReminderReceiver::class.java).apply {
          action = ACTION_FIRE_REMINDER
        }
        val pi = PendingIntent.getBroadcast(
          context,
          requestCodeFor(goalId, offset),
          intent,
          PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
        )
        if (pi != null) {
          am.cancel(pi)
          pi.cancel()
        }
      }
    }

    private fun cancelWeeklyAlarm(context: Context) {
      val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
      val intent = Intent(context, DropletReminderReceiver::class.java).apply {
        action = ACTION_FIRE_WEEKLY_RECAP
      }
      val pi = PendingIntent.getBroadcast(
        context,
        WEEKLY_RECAP_REQ_CODE,
        intent,
        PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
      )
      if (pi != null) {
        am.cancel(pi)
        pi.cancel()
      }
    }

    private fun scheduleExactAlarmCompat(context: Context, triggerAtMs: Long, firePi: PendingIntent) {
      val am = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
      try {
        val showIntent = Intent(Intent.ACTION_VIEW, Uri.parse("droplet:///")).apply {
          setPackage(context.packageName)
        }
        val showPi = PendingIntent.getActivity(
          context,
          99001,
          showIntent,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        // AlarmClock fires reliably at exact minute offline even in OEM Doze / deep sleep
        am.setAlarmClock(AlarmManager.AlarmClockInfo(triggerAtMs, showPi), firePi)
      } catch (_: SecurityException) {
        try {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, firePi)
          } else {
            am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMs, firePi)
          }
        } catch (_: SecurityException) {
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, firePi)
          } else {
            am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, firePi)
          }
        }
      }
    }

    private fun scheduleNextGoalOffset(
      context: Context,
      goalId: String,
      title: String,
      timeHHMM: String,
      offset: Int,
      minAheadMs: Long
    ) {
      val (hour, minute) = parseTimeHHMM(timeHHMM)
      val nowMs = System.currentTimeMillis()
      val cal = Calendar.getInstance().apply {
        set(Calendar.HOUR_OF_DAY, hour)
        set(Calendar.MINUTE, minute)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
        add(Calendar.MINUTE, -offset)
      }
      if (cal.timeInMillis <= nowMs + minAheadMs) {
        cal.add(Calendar.DAY_OF_YEAR, 1)
      }

      val intent = Intent(context, DropletReminderReceiver::class.java).apply {
        action = ACTION_FIRE_REMINDER
        putExtra(EXTRA_GOAL_ID, goalId)
        putExtra(EXTRA_GOAL_TITLE, title)
        putExtra(EXTRA_GOAL_TIME, timeHHMM)
        putExtra(EXTRA_OFFSET_MINS, offset)
      }
      val pi = PendingIntent.getBroadcast(
        context,
        requestCodeFor(goalId, offset),
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      scheduleExactAlarmCompat(context, cal.timeInMillis, pi)
    }

    private fun scheduleNextWeeklyRecap(
      context: Context,
      day: String,
      timeHHMM: String,
      minAheadMs: Long
    ) {
      val (hour, minute) = parseTimeHHMM(timeHHMM)
      val targetDow = parseWeekday(day)
      val nowMs = System.currentTimeMillis()
      val cal = Calendar.getInstance().apply {
        set(Calendar.DAY_OF_WEEK, targetDow)
        set(Calendar.HOUR_OF_DAY, hour)
        set(Calendar.MINUTE, minute)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
      }
      if (cal.timeInMillis <= nowMs + minAheadMs) {
        cal.add(Calendar.WEEK_OF_YEAR, 1)
      }

      val intent = Intent(context, DropletReminderReceiver::class.java).apply {
        action = ACTION_FIRE_WEEKLY_RECAP
      }
      val pi = PendingIntent.getBroadcast(
        context,
        WEEKLY_RECAP_REQ_CODE,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
      scheduleExactAlarmCompat(context, cal.timeInMillis, pi)
    }

    fun postTestNotification(context: Context, goalTitle: String) {
      ensureChannel(context)
      val (heading, body) = buildPersonalizedCopy(goalTitle, 0)
      postReminderNotification(
        context = context,
        notifId = TEST_NOTIF_ID,
        heading = heading,
        body = body,
        goalId = "__daily__",
        persistent = true,
        includeActions = true
      )
    }

    fun postReminderNotification(
      context: Context,
      notifId: Int,
      heading: String,
      body: String,
      goalId: String?,
      persistent: Boolean,
      includeActions: Boolean
    ) {
      val openIntent = Intent(Intent.ACTION_VIEW, Uri.parse("droplet:///")).apply {
        setPackage(context.packageName)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
      }
      val openPi = PendingIntent.getActivity(
        context,
        notifId,
        openIntent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )

      val builder = NotificationCompat.Builder(context, CHANNEL_ID)
        .setSmallIcon(R.drawable.ic_droplet_notif)
        .setColor(0xFFEA580C.toInt())
        .setContentTitle(heading)
        .setContentText(body)
        .setStyle(NotificationCompat.BigTextStyle().bigText(body))
        .setPriority(NotificationCompat.PRIORITY_MAX)
        .setCategory(NotificationCompat.CATEGORY_REMINDER)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setDefaults(NotificationCompat.DEFAULT_ALL)
        .setContentIntent(openPi)
        // Never vanish automatically when tapped or after goal time passes
        .setAutoCancel(false)
        .setOngoing(persistent)
        .setOnlyAlertOnce(false)

      if (includeActions && goalId != null) {
        val doneIntent = Intent(context, DropletReminderReceiver::class.java).apply {
          action = ACTION_MARK_DONE
          putExtra(EXTRA_GOAL_ID, goalId)
          putExtra(EXTRA_NOTIF_ID, notifId)
        }
        val donePi = PendingIntent.getBroadcast(
          context,
          notifId + 500000,
          doneIntent,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        builder.addAction(0, "Mark Done", donePi)

        val dismissIntent = Intent(context, DropletReminderReceiver::class.java).apply {
          action = ACTION_DISMISS
          putExtra(EXTRA_NOTIF_ID, notifId)
        }
        val dismissPi = PendingIntent.getBroadcast(
          context,
          notifId + 700000,
          dismissIntent,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        builder.addAction(0, "Dismiss", dismissPi)
      }

      try {
        NotificationManagerCompat.from(context).notify(notifId, builder.build())
      } catch (_: SecurityException) {
      }
    }
  }
}
