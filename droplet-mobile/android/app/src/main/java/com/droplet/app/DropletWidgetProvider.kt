package com.droplet.app

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.widget.RemoteViews

class DropletWidgetProvider : AppWidgetProvider() {

  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    for (appWidgetId in appWidgetIds) {
      updateAppWidget(context, appWidgetManager, appWidgetId)
    }
  }

  companion object {
    private val SQUARE_IDS = intArrayOf(
      R.id.sq_0, R.id.sq_1, R.id.sq_2, R.id.sq_3, R.id.sq_4, R.id.sq_5, R.id.sq_6
    )
    private val LEVEL_COLORS = intArrayOf(
      Color.parseColor("#F5EBE0"),
      Color.parseColor("#FED7AA"),
      Color.parseColor("#FB923C"),
      Color.parseColor("#EA580C"),
      Color.parseColor("#9A3412")
    )

    fun updateAll(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val ids = manager.getAppWidgetIds(ComponentName(context, DropletWidgetProvider::class.java))
      for (id in ids) {
        updateAppWidget(context, manager, id)
      }
    }

    private fun deepLinkIntent(context: Context, uri: String, reqCode: Int): PendingIntent {
      val intent = Intent(Intent.ACTION_VIEW, Uri.parse(uri)).apply {
        setPackage(context.packageName)
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
      }
      return PendingIntent.getActivity(
        context,
        reqCode,
        intent,
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
      )
    }

    fun updateAppWidget(
      context: Context,
      appWidgetManager: AppWidgetManager,
      appWidgetId: Int
    ) {
      val prefs = context.getSharedPreferences("droplet_widget", Context.MODE_PRIVATE)
      val streak = prefs.getInt("streak", 0)
      val todayDone = prefs.getBoolean("todayDone", false)
      val levelsRaw = prefs.getString("levels", "0,0,0,0,0,0,0") ?: "0,0,0,0,0,0,0"
      val levels = levelsRaw.split(",").map { it.trim().toIntOrNull()?.coerceIn(0, 4) ?: 0 }

      val views = RemoteViews(context.packageName, R.layout.droplet_widget)
      views.setTextViewText(R.id.widget_streak, "${streak}d streak")
      views.setTextViewText(
        R.id.widget_status,
        if (todayDone) "Logged today" else "Tap Mic or + to log"
      )

      for (i in SQUARE_IDS.indices) {
        val lvl = levels.getOrElse(i) { 0 }
        views.setInt(SQUARE_IDS[i], "setBackgroundColor", LEVEL_COLORS[lvl])
      }

      views.setOnClickPendingIntent(R.id.widget_root, deepLinkIntent(context, "droplet:///", 10))
      views.setOnClickPendingIntent(
        R.id.widget_btn_mic,
        deepLinkIntent(context, "droplet:///?action=record", 11)
      )
      views.setOnClickPendingIntent(
        R.id.widget_btn_log,
        deepLinkIntent(context, "droplet:///?action=log", 12)
      )

      appWidgetManager.updateAppWidget(appWidgetId, views)
    }
  }
}
