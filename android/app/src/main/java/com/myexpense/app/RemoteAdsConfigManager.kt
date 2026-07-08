package com.myexpense.app

import android.content.Context
import android.content.SharedPreferences
import android.util.Log
import com.google.firebase.firestore.FirebaseFirestore

data class RemoteAdsConfig(
    val isAdsEnabled: Boolean = true,
    val bannerEnabled: Boolean = true,
    val interstitialEnabled: Boolean = true,
    val rewardedEnabled: Boolean = true,
    val bannerPosition: String = "bottom", // "top" or "bottom"
    val interstitialFrequency: Int = 3, // show every X actions/clicks
    val cooldownTime: Long = 30000L, // 30 seconds cooldown
    val adMode: String = "test", // "test" or "real"
    val adNetwork: String = "admob", // "admob" or "applovin"
    val admobBannerUnitId: String = "ca-app-pub-3940256099942544/6300978111", // Test Banner ID
    val admobInterstitialUnitId: String = "ca-app-pub-3940256099942544/1033173712", // Test Interstitial ID
    val admobRewardedUnitId: String = "ca-app-pub-3940256099942544/5224354917", // Test Rewarded ID
    val applovinBannerUnitId: String = "YOUR_APPLOVIN_BANNER_ID",
    val applovinInterstitialUnitId: String = "YOUR_APPLOVIN_INTERSTITIAL_ID",
    val applovinRewardedUnitId: String = "YOUR_APPLOVIN_REWARDED_ID",
    val maintenanceMode: Boolean = false
)

class RemoteAdsConfigManager private constructor(context: Context) {
    private val sharedPrefs: SharedPreferences = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private val firestore = FirebaseFirestore.getInstance()
    
    @Volatile
    var currentConfig: RemoteAdsConfig = loadFromCache()
        private set

    companion object {
        private const val PREFS_NAME = "remote_ads_config_prefs"
        private const val TAG = "RemoteAdsConfigManager"
        
        @Volatile
        private var instance: RemoteAdsConfigManager? = null

        fun getInstance(context: Context): RemoteAdsConfigManager {
            return instance ?: synchronized(this) {
                instance ?: RemoteAdsConfigManager(context.applicationContext).also { instance = it }
            }
        }
    }

    init {
        // Automatically fetch latest config from Firestore on initialization
        fetchAndCacheConfig()
    }

    /**
     * Fetches the latest configuration from Firebase Firestore.
     * If the query fails, it preserves and falls back to the local cached config.
     */
    fun fetchAndCacheConfig(onComplete: ((RemoteAdsConfig) -> Unit)? = null) {
        firestore.collection("app_settings")
            .document("ads_config")
            .get()
            .addOnSuccessListener { document ->
                if (document != null && document.exists()) {
                    try {
                        val config = RemoteAdsConfig(
                            isAdsEnabled = document.getBoolean("isAdsEnabled") ?: currentConfig.isAdsEnabled,
                            bannerEnabled = document.getBoolean("bannerEnabled") ?: currentConfig.bannerEnabled,
                            interstitialEnabled = document.getBoolean("interstitialEnabled") ?: currentConfig.interstitialEnabled,
                            rewardedEnabled = document.getBoolean("rewardedEnabled") ?: currentConfig.rewardedEnabled,
                            bannerPosition = document.getString("bannerPosition") ?: currentConfig.bannerPosition,
                            interstitialFrequency = document.getLong("interstitialFrequency")?.toInt() ?: currentConfig.interstitialFrequency,
                            cooldownTime = document.getLong("cooldownTime") ?: currentConfig.cooldownTime,
                            adMode = document.getString("adMode") ?: currentConfig.adMode,
                            adNetwork = document.getString("adNetwork") ?: currentConfig.adNetwork,
                            admobBannerUnitId = document.getString("admobBannerUnitId") ?: currentConfig.admobBannerUnitId,
                            admobInterstitialUnitId = document.getString("admobInterstitialUnitId") ?: currentConfig.admobInterstitialUnitId,
                            admobRewardedUnitId = document.getString("admobRewardedUnitId") ?: currentConfig.admobRewardedUnitId,
                            applovinBannerUnitId = document.getString("applovinBannerUnitId") ?: currentConfig.applovinBannerUnitId,
                            applovinInterstitialUnitId = document.getString("applovinInterstitialUnitId") ?: currentConfig.applovinInterstitialUnitId,
                            applovinRewardedUnitId = document.getString("applovinRewardedUnitId") ?: currentConfig.applovinRewardedUnitId,
                            maintenanceMode = document.getBoolean("maintenanceMode") ?: currentConfig.maintenanceMode
                        )
                        currentConfig = config
                        saveToCache(config)
                        Log.d(TAG, "Successfully fetched and cached ads configuration: $config")
                        onComplete?.invoke(config)
                    } catch (e: Exception) {
                        Log.e(TAG, "Error parsing Firestore ads config document", e)
                        onComplete?.invoke(currentConfig)
                    }
                } else {
                    Log.d(TAG, "No ads_config document found in Firestore, using cached/default config")
                    onComplete?.invoke(currentConfig)
                }
            }
            .addOnFailureListener { exception ->
                Log.w(TAG, "Failed to fetch remote ads config from Firestore. Using cached fallback.", exception)
                onComplete?.invoke(currentConfig)
            }
    }

    private fun saveToCache(config: RemoteAdsConfig) {
        sharedPrefs.edit().apply {
            putBoolean("isAdsEnabled", config.isAdsEnabled)
            putBoolean("bannerEnabled", config.bannerEnabled)
            putBoolean("interstitialEnabled", config.interstitialEnabled)
            putBoolean("rewardedEnabled", config.rewardedEnabled)
            putString("bannerPosition", config.bannerPosition)
            putInt("interstitialFrequency", config.interstitialFrequency)
            putLong("cooldownTime", config.cooldownTime)
            putString("adMode", config.adMode)
            putString("adNetwork", config.adNetwork)
            putString("admobBannerUnitId", config.admobBannerUnitId)
            putString("admobInterstitialUnitId", config.admobInterstitialUnitId)
            putString("admobRewardedUnitId", config.admobRewardedUnitId)
            putString("applovinBannerUnitId", config.applovinBannerUnitId)
            putString("applovinInterstitialUnitId", config.applovinInterstitialUnitId)
            putString("applovinRewardedUnitId", config.applovinRewardedUnitId)
            putBoolean("maintenanceMode", config.maintenanceMode)
            apply()
        }
    }

    private fun loadFromCache(): RemoteAdsConfig {
        return RemoteAdsConfig(
            isAdsEnabled = sharedPrefs.getBoolean("isAdsEnabled", true),
            bannerEnabled = sharedPrefs.getBoolean("bannerEnabled", true),
            interstitialEnabled = sharedPrefs.getBoolean("interstitialEnabled", true),
            rewardedEnabled = sharedPrefs.getBoolean("rewardedEnabled", true),
            bannerPosition = sharedPrefs.getString("bannerPosition", "bottom") ?: "bottom",
            interstitialFrequency = sharedPrefs.getInt("interstitialFrequency", 3),
            cooldownTime = sharedPrefs.getLong("cooldownTime", 30000L),
            adMode = sharedPrefs.getString("adMode", "test") ?: "test",
            adNetwork = sharedPrefs.getString("adNetwork", "admob") ?: "admob",
            admobBannerUnitId = sharedPrefs.getString("admobBannerUnitId", "ca-app-pub-3940256099942544/6300978111") ?: "ca-app-pub-3940256099942544/6300978111",
            admobInterstitialUnitId = sharedPrefs.getString("admobInterstitialUnitId", "ca-app-pub-3940256099942544/1033173712") ?: "ca-app-pub-3940256099942544/1033173712",
            admobRewardedUnitId = sharedPrefs.getString("admobRewardedUnitId", "ca-app-pub-3940256099942544/5224354917") ?: "ca-app-pub-3940256099942544/5224354917",
            applovinBannerUnitId = sharedPrefs.getString("applovinBannerUnitId", "YOUR_APPLOVIN_BANNER_ID") ?: "YOUR_APPLOVIN_BANNER_ID",
            applovinInterstitialUnitId = sharedPrefs.getString("applovinInterstitialUnitId", "YOUR_APPLOVIN_INTERSTITIAL_ID") ?: "YOUR_APPLOVIN_INTERSTITIAL_ID",
            applovinRewardedUnitId = sharedPrefs.getString("applovinRewardedUnitId", "YOUR_APPLOVIN_REWARDED_ID") ?: "YOUR_APPLOVIN_REWARDED_ID",
            maintenanceMode = sharedPrefs.getBoolean("maintenanceMode", false)
        )
    }
}
