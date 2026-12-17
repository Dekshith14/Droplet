package com.droplet.app

import android.content.Context
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class DropletWidgetModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "DropletWidget"

  @ReactMethod
  fun updateWidget(streak: Int, todayDone: Boolean, levelsCsv: String) {
    val ctx = reactApplicationContext
    ctx.getSharedPreferences("droplet_widget", Context.MODE_PRIVATE)
      .edit()
      .putInt("streak", streak)
      .putBoolean("todayDone", todayDone)
      .putString("levels", levelsCsv)
      .apply()
    DropletWidgetProvider.updateAll(ctx)
  }
}
