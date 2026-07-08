package com.myexpense.app

import android.app.Activity
import android.util.Log
import com.applovin.sdk.AppLovinSdk
import com.google.android.gms.ads.MobileAds

class AdManager private constructor(private val activity: Activity) {
    val configManager: RemoteAdsConfigManager = RemoteAdsConfigManager.getInstance(activity)
    val bannerManager = BannerManager(activity, configManager)
    val interstitialManager = InterstitialManager(activity, configManager)
    val rewardedManager = RewardedManager(activity, configManager)

    companion object {
        private const val TAG = "AdManager"
        
        @Volatile
        private var instance: AdManager? = null

        fun getInstance(activity: Activity): AdManager {
            return instance ?: synchronized(this) {
                instance ?: AdManager(activity).also { instance = it }
            }
        }
    }

    init {
        initializeSdks()
    }

    private fun initializeSdks() {
        // 1. Initialize Google Mobile Ads SDK
        try {
            MobileAds.initialize(activity) { status ->
                Log.d(TAG, "Google Mobile Ads SDK initialized: $status")
                // Pre-load interstitial and rewarded after initialization completes
                interstitialManager.loadInterstitial()
                rewardedManager.loadRewardedAd()
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to initialize Google Mobile Ads SDK", e)
        }

        // 2. Initialize AppLovin MAX SDK
        try {
            val sdk = AppLovinSdk.getInstance(activity)
            sdk.mediationProvider = "max"
            sdk.initializeSdk { configuration ->
                Log.d(TAG, "AppLovin MAX SDK initialized.")
                // Pre-load interstitial and rewarded after initialization completes
                interstitialManager.loadInterstitial()
                rewardedManager.loadRewardedAd()
            }
        } catch (e: Exception) {
            Log.e(TAG, "Failed to initialize AppLovin MAX SDK", e)
        }
    }

    /**
     * Trigger showing banner ad on the active view.
     */
    fun showBanner() {
        bannerManager.showBanner()
    }

    /**
     * Hide banner ad.
     */
    fun hideBanner() {
        bannerManager.hideBanner()
    }

    /**
     * Trigger interstitial on action clicks (safely checking cooldowns).
     */
    fun showInterstitialOnAction(onAdCompleted: () -> Unit) {
        interstitialManager.showInterstitialOnAction(onAdCompleted)
    }

    /**
     * Trigger rewarded ad.
     */
    fun showRewardedAd(onRewardEarned: () -> Unit, onAdClosed: () -> Unit) {
        rewardedManager.showRewardedAd(onRewardEarned, onAdClosed)
    }

    /**
     * Call on Activity onDestroy to release all references.
     */
    fun destroy() {
        bannerManager.destroy()
        interstitialManager.destroy()
        rewardedManager.destroy()
        instance = null
    }
}
