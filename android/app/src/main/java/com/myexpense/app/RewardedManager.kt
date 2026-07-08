package com.myexpense.app

import android.app.Activity
import android.os.Handler
import android.os.Looper
import android.util.Log
import com.applovin.mediation.MaxAd
import com.applovin.mediation.MaxError
import com.applovin.mediation.MaxReward
import com.applovin.mediation.MaxRewardedAdListener
import com.applovin.mediation.ads.MaxRewardedAd
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.FullScreenContentCallback
import com.google.android.gms.ads.LoadAdError
import com.google.android.gms.ads.OnUserEarnedRewardListener
import com.google.android.gms.ads.rewarded.RewardedAd
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback
import kotlin.math.pow

class RewardedManager(
    private val activity: Activity,
    private val configManager: RemoteAdsConfigManager
) {
    private var admobRewarded: RewardedAd? = null
    private var applovinRewarded: MaxRewardedAd? = null
    
    private var isLoading = false
    private var retryAttempt = 0
    private val handler = Handler(Looper.getMainLooper())

    companion object {
        private const val TAG = "RewardedManager"
    }

    init {
        loadRewardedAd()
    }

    /**
     * Loads the rewarded ad based on the active network in the remote configuration.
     * Implements robust exponential backoff.
     */
    fun loadRewardedAd() {
        val config = configManager.currentConfig
        if (!config.isAdsEnabled || !config.rewardedEnabled || isLoading) return

        if (config.adNetwork.equals("admob", ignoreCase = true)) {
            if (admobRewarded != null) return
            isLoading = true
            val adRequest = AdRequest.Builder().build()
            
            RewardedAd.load(
                activity,
                config.admobRewardedUnitId,
                adRequest,
                object : RewardedAdLoadCallback() {
                    override fun onAdLoaded(ad: RewardedAd) {
                        admobRewarded = ad
                        isLoading = false
                        retryAttempt = 0
                        Log.d(TAG, "AdMob Rewarded ad loaded successfully.")
                        
                        ad.fullScreenContentCallback = object : FullScreenContentCallback() {
                            override fun onAdDismissedFullScreenContent() {
                                admobRewarded = null
                                Log.d(TAG, "AdMob Rewarded ad dismissed.")
                                loadRewardedAd() // Pre-load next
                            }

                            override fun onAdFailedToShowFullScreenContent(error: com.google.android.gms.ads.AdError) {
                                admobRewarded = null
                                Log.e(TAG, "AdMob Rewarded ad failed to show: ${error.message}")
                                loadRewardedAd()
                            }
                        }
                    }

                    override fun onAdFailedToLoad(error: LoadAdError) {
                        admobRewarded = null
                        isLoading = false
                        Log.w(TAG, "AdMob Rewarded ad failed to load: ${error.message}. Retrying...")
                        scheduleRetry()
                    }
                }
            )
        } else if (config.adNetwork.equals("applovin", ignoreCase = true)) {
            if (applovinRewarded != null && applovinRewarded!!.isReady) return
            isLoading = true
            
            if (applovinRewarded == null) {
                applovinRewarded = MaxRewardedAd(config.applovinRewardedUnitId, activity)
                applovinRewarded!!.setListener(object : MaxRewardedAdListener {
                    private var hasEarnedReward = false

                    override fun onAdLoaded(ad: MaxAd) {
                        isLoading = false
                        retryAttempt = 0
                        Log.d(TAG, "AppLovin Rewarded ad loaded successfully.")
                    }

                    override fun onAdLoadFailed(adUnitId: String, error: MaxError) {
                        isLoading = false
                        Log.w(TAG, "AppLovin Rewarded ad failed to load: ${error.message}. Retrying...")
                        scheduleRetry()
                    }

                    override fun onAdDisplayed(ad: MaxAd) {
                        hasEarnedReward = false
                    }
                    
                    override fun onAdHidden(ad: MaxAd) {
                        Log.d(TAG, "AppLovin Rewarded ad hidden.")
                        loadRewardedAd() // Preload next
                    }

                    override fun onAdClicked(ad: MaxAd) {}
                    override fun onAdDisplayFailed(ad: MaxAd, error: MaxError) {
                        Log.e(TAG, "AppLovin Rewarded display failed: ${error.message}")
                        loadRewardedAd()
                    }

                    override fun onUserEarnedReward(ad: MaxAd, reward: MaxReward) {
                        hasEarnedReward = true
                        Log.d(TAG, "AppLovin Rewarded user earned reward: ${reward.amount} ${reward.label}")
                    }
                })
            }
            applovinRewarded?.loadAd()
        }
    }

    private fun scheduleRetry() {
        retryAttempt++
        val delayMillis = (2.0.pow(retryAttempt.toDouble()).toLong() * 1000).coerceAtMost(60000)
        handler.postDelayed({
            loadRewardedAd()
        }, delayMillis)
    }

    /**
     * Shows a rewarded ad. Rewards the user ONLY after successful view completion.
     */
    fun showRewardedAd(onRewardEarned: () -> Unit, onAdClosed: () -> Unit) {
        val config = configManager.currentConfig
        
        if (!config.isAdsEnabled || !config.rewardedEnabled) {
            onAdClosed()
            return
        }

        activity.runOnUiThread {
            try {
                if (config.adNetwork.equals("admob", ignoreCase = true) && admobRewarded != null) {
                    admobRewarded?.show(activity, OnUserEarnedRewardListener { rewardItem ->
                        Log.d(TAG, "AdMob Rewarded earned: ${rewardItem.amount} ${rewardItem.type}")
                        onRewardEarned()
                    })
                    admobRewarded?.fullScreenContentCallback = object : FullScreenContentCallback() {
                        override fun onAdDismissedFullScreenContent() {
                            admobRewarded = null
                            onAdClosed()
                            loadRewardedAd()
                        }
                    }
                } else if (config.adNetwork.equals("applovin", ignoreCase = true) && applovinRewarded != null && applovinRewarded!!.isReady) {
                    applovinRewarded?.setListener(object : MaxRewardedAdListener {
                        private var hasEarnedReward = false

                        override fun onAdLoaded(ad: MaxAd) {}
                        override fun onAdLoadFailed(adUnitId: String, error: MaxError) {}
                        override fun onAdDisplayed(ad: MaxAd) {
                            hasEarnedReward = false
                        }
                        
                        override fun onAdHidden(ad: MaxAd) {
                            if (hasEarnedReward) {
                                onRewardEarned()
                            }
                            onAdClosed()
                            loadRewardedAd()
                        }

                        override fun onAdClicked(ad: MaxAd) {}
                        override fun onAdDisplayFailed(ad: MaxAd, error: MaxError) {
                            onAdClosed()
                            loadRewardedAd()
                        }

                        override fun onUserEarnedReward(ad: MaxAd, reward: MaxReward) {
                            hasEarnedReward = true
                        }
                    })
                    applovinRewarded?.showAd()
                } else {
                    Log.d(TAG, "Rewarded ad is not ready yet.")
                    onAdClosed()
                    loadRewardedAd()
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error showing Rewarded ad safely: ", e)
                onAdClosed()
            }
        }
    }

    fun destroy() {
        handler.removeCallbacksAndMessages(null)
        admobRewarded = null
        applovinRewarded?.destroy()
        applovinRewarded = null
    }
}
