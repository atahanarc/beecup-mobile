package co.beecup.news

import android.content.Context
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// A single public topic, never individual accounts or orders.
// Registration tokens stay inside the Android Firebase SDK.
class BeeNewsModule : Module() {
  private val topic = "beecup-menu-tr"
  private val prefs get() = requireNotNull(appContext.reactContext)
    .getSharedPreferences("bee-news", Context.MODE_PRIVATE)

  override fun definition() = ModuleDefinition {
    Name("BeeNews")

    Function("ready") {
      runCatching { FirebaseApp.getInstance() }.isSuccess
    }

    Function("enabled") { prefs.getBoolean("subscribed", false) }

    AsyncFunction("setEnabled") { enabled: Boolean, promise: Promise ->
      val messaging = FirebaseMessaging.getInstance()
      val settings = prefs
      val task = if (enabled) messaging.subscribeToTopic(topic)
                 else messaging.unsubscribeFromTopic(topic)
      task.addOnCompleteListener { result ->
        if (result.isSuccessful) {
          messaging.isAutoInitEnabled = enabled
          settings.edit().putBoolean("subscribed", enabled).apply()
          promise.resolve(enabled)
        } else {
          promise.reject("ERR_BEE_NEWS", "Topic update failed", result.exception)
        }
      }
    }
  }
}
