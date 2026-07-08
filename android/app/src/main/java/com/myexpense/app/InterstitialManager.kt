package com.myexpense.app

import android.app.Activity
import android.os.Handler
import android.os.Looper
import android.util.Log
import com.applovin.mediation.MaxAd
import com.applovin.mediation.MaxAdListener
import com.applovin.mediation.MaxError
import com.applovin.mediation.ads.MaxInterstitialAd
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.interstitial.InterstitialAd
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback
import kotlin.math.pow

class InterstitialManager(
    private val activity: Activity,
    private val configManager: RemoteAdsConfigManager
) {
    private var admobInterstitial: InterstitialAd? = null
    private var applovinInterstitial: MaxInterstitialAd? = null
    
    private var actionCounter = 0
    private var lastShowTime: Long = 0
    private var isLoading = false
    
    private var retryAttempt = 0
    private val handler = Handler(Looper.getMainLooper())

    companion object {
        private const val TAG = "InterstitialManager"
    }

    init {
        // Initial load (never show on launch, but pre-load for future actions)
        loadInterstitial()
    }

    /**
     * Loads the interstitial ad based on the active network in the remote configuration.
     * Implements an exponential backoff retry mechanism for network stability.
     */
    fun loadInterstitial() {
        val config = configManager.currentConfig
        if (!config.isAdsEnabled || !config.interstitialEnabled || isLoading) return

        if (config.adNetwork.equals("admob", ignoreCase = true)) {
            if (admobInterstitial != null) return // Already loaded
            isLoading = true
            val adRequest = AdRequest.Builder().build()
            
            InterstitialAd.load(
                activity,
                config.admobInterstitialUnitId,
                adRequest,
                object : InterstitialAdLoadCallback() {
                    override fun onAdLoaded(ad: InterstitialAd) {
                        admobInterstitial = ad
                        isLoading = false
                        retryAttempt = 0
                        Log.d(TAG, "AdMob Interstitial loaded successfully.")
                        
                        ad.fullScreenContentCallback = object : FullScreenContentCallback() {
                            override fun onAdDismissedFullScreenContent() {
                                admobInterstitial = null
                                Log.d(TAG, "AdMob Interstitial dismissed.")
                                loadInterstitial() // Pre-load next
                            }

                            override fun onAdFailedToShowFullScreenContent(error: com.google.android.gms.ads.AdError) {
                                admobInterstitial = null
                                Log.e(TAG, "AdMob Interstitial failed to show: ${error.message}")
                                loadInterstitial()
                            }
                        }
                    }

                    override fun onAdFailedToLoad(error: LoadAdError) {
                        admobInterstitial = null
                        isLoading = false
                        Log.w(TAG, "AdMob Interstitial failed to load: ${error.message}. Retrying...")
                        scheduleRetry()
                    }
                }
            )
        } else if (config.adNetwork.equals("applovin", ignoreCase = true)) {
            if (applovinInterstitial != null && applovinInterstitial!!.isReady) return // Already ready
            isLoading = true
            
            if (applovinInterstitial == null) {
                applovinInterstitial = MaxInterstitialAd(config.applovinInterstitialUnitId, activity)
                applovinInterstitial!!.setListener(object : MaxAdListener {
                    override fun onAdLoaded(ad: MaxAd) {
                        isLoading = false
                        retryAttempt = 0
                        Log.d(TAG, "AppLovin Interstitial loaded successfully.")
                    }

                    override fun onAdLoadFailed(adUnitId: String, error: MaxError) {
                        isLoading = false
                        Log.w(TAG, "AppLovin Interstitial failed to load: ${error.message}. Retrying...")
                        scheduleRetry()
                    }

                    override fun onAdDisplayed(ad: MaxAd) {}
                    override fun onAdHidden(ad: MaxAd) {
                        Log.d(TAG, "AppLovin Interstitial hidden.")
                        loadInterstitial() // Preload next
                    }

                    override fun onAdClicked(ad: MaxAd) {}
                    override fun onAdDisplayFailed(ad: MaxAd, error: MaxError) {
                        Log.e(TAG, "AppLovin Interstitial display failed: ${error.message}")
                        loadInterstitial()
                    }
                })
            }
            applovinInterstitial?.loadAd()
        }
    }

    private fun scheduleRetry() {
        retryAttempt++
        val delayMillis = (2.0.pow(retryAttempt.toDouble()).toLong() * 1000).coerceAtMost(60000)
        handler.postDelayed({
            loadInterstitial()
        }, delayMillis)
    }

    /**
     * Attempts to show an interstitial ad on action.
     * Strictly validates frequency and cooldown timer constraints to protect User Experience.
     */
    fun showInterstitialOnAction(onAdCompleted: () -> Unit) {
        val config = configManager.currentConfig
        
        if (!config.isAdsEnabled || !config.interstitialEnabled) {
            onAdCompleted()
            return
        }

        actionCounter++
        
        // 1. Check action counter / frequency constraint
        if (actionCounter < config.interstitialFrequency) {
            Log.d(TAG, "Action counter ($actionCounter) is less than required frequency (${config.interstitialFrequency}). Skipping ad.")
            onAdCompleted()
            return
        }

        // 2. Check cooldown constraint
        val currentTime = System.currentTimeMillis()
        if (currentTime - lastShowTime < config.cooldownTime) {
            Log.d(TAG, "Cooldown time has not elapsed. Skipping ad.")
            onAdCompleted()
            return
        }

        // Reset frequency action counter
        actionCounter = 0

        activity.runOnUiThread {
            try {
                if (config.adNetwork.equals("admob", ignoreCase = true) && admobInterstitial != null) {
                    lastShowTime = System.currentTimeMillis()
                    admobInterstitial?.show(activity)
                } else if (config.adNetwork.equals("applovin", ignoreCase = true) && applovinInterstitial != null && applovinInterstitial!!.isReady) {
                    lastShowTime = System.currentTimeMillis()
                    applovinInterstitial?.showAd()
                } else {
                    Log.d(TAG, "Interstitial ad is not ready yet. Skipping without interruption.")
                    onAdCompleted()
                    loadInterstitial() // Trigger preload in case it failed before
                    return@runOnUiThread
                }
                
                // Immediately callback so the UI flow doesn't block if there is any handler issues
                onAdCompleted()
            } catch (e: Exception) {
                Log.e(TAG, "Error showing Interstitial ad safely: ", e)
                onAdCompleted()
            }
        }
    }

    fun destroy() {
        handler.removeCallbacksAndMessages(null)
        admobInterstitial = null
        applovinInterstitial?.destroy()
        applovinInterstitial = null
    }
}
