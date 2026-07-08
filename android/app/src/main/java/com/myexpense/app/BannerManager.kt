package com.myexpense.app

import android.app.Activity
import android.util.Log
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.widget.FrameLayout
import com.applovin.mediation.ads.MaxAdView
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView

class BannerManager(
    private val activity: Activity,
    private val configManager: RemoteAdsConfigManager
) {
    private var admobAdView: AdView? = null
    private var applovinMaxAdView: MaxAdView? = null
    private var bannerContainer: FrameLayout? = null

    companion object {
        private const val TAG = "BannerManager"
    }

    /**
     * Shows a banner ad based on the current remote configuration.
     * Creates a container at the top or bottom of the window without overlapping the UI content.
     */
    fun showBanner() {
        val config = configManager.currentConfig
        
        if (!config.isAdsEnabled || !config.bannerEnabled) {
            hideBanner()
            return
        }

        activity.runOnUiThread {
            try {
                setupBannerContainer(config.bannerPosition)
                
                if (config.adNetwork.equals("admob", ignoreCase = true)) {
                    loadAdMobBanner(config)
                } else if (config.adNetwork.equals("applovin", ignoreCase = true)) {
                    loadAppLovinBanner(config)
                }
            } catch (e: Exception) {
                Log.e(TAG, "Failed to load and show banner ad safely: ", e)
            }
        }
    }

    private fun setupBannerContainer(position: String) {
        if (bannerContainer == null) {
            bannerContainer = FrameLayout(activity)
            val rootLayout = activity.findViewById<ViewGroup>(android.R.id.content)
            
            val layoutParams = FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            )
            layoutParams.gravity = if (position.equals("top", ignoreCase = true)) Gravity.TOP else Gravity.BOTTOM
            
            rootLayout.addView(bannerContainer, layoutParams)
        } else {
            // Update position in case it changed dynamically
            val layoutParams = bannerContainer?.layoutParams as? FrameLayout.LayoutParams
            if (layoutParams != null) {
                val newGravity = if (position.equals("top", ignoreCase = true)) Gravity.TOP else Gravity.BOTTOM
                if (layoutParams.gravity != newGravity) {
                    layoutParams.gravity = newGravity
                    bannerContainer?.layoutParams = layoutParams
                }
            }
        }
        bannerContainer?.visibility = View.VISIBLE
    }

    private fun loadAdMobBanner(config: RemoteAdsConfig) {
        // Destroy existing AppLovin banner
        destroyAppLovinBanner()

        if (admobAdView == null) {
            val adUnitId = if (config.adMode.equals("test", ignoreCase = true)) {
                config.admobBannerUnitId // Using standard test/configured test ID
            } else {
                config.admobBannerUnitId // or live ID
            }
            
            admobAdView = AdView(activity).apply {
                this.adUnitId = adUnitId
                setAdSize(AdSize.BANNER)
            }
            
            bannerContainer?.removeAllViews()
            bannerContainer?.addView(admobAdView)
        }

        val adRequest = AdRequest.Builder().build()
        admobAdView?.loadAd(adRequest)
        Log.d(TAG, "AdMob banner requested/loaded.")
    }

    private fun loadAppLovinBanner(config: RemoteAdsConfig) {
        // Destroy existing AdMob banner
        destroyAdMobBanner()

        if (applovinMaxAdView == null) {
            val adUnitId = config.applovinBannerUnitId
            applovinMaxAdView = MaxAdView(adUnitId, activity).apply {
                setExtraParameter("adaptive_banner", "true")
            }
            bannerContainer?.removeAllViews()
            bannerContainer?.addView(applovinMaxAdView)
        }

        applovinMaxAdView?.loadAd()
        Log.d(TAG, "AppLovin MAX banner requested/loaded.")
    }

    /**
     * Hides the banner container and releases resources safely.
     */
    fun hideBanner() {
        activity.runOnUiThread {
            bannerContainer?.visibility = View.GONE
            bannerContainer?.removeAllViews()
        }
    }

    private fun destroyAdMobBanner() {
        admobAdView?.let {
            it.destroy()
            admobAdView = null
        }
    }

    private fun destroyAppLovinBanner() {
        applovinMaxAdView?.let {
            it.destroy()
            applovinMaxAdView = null
        }
    }

    /**
     * Call in activity lifecycle's onDestroy to prevent memory leaks.
     */
    fun destroy() {
        activity.runOnUiThread {
            destroyAdMobBanner()
            destroyAppLovinBanner()
            bannerContainer?.let { container ->
                val rootLayout = activity.findViewById<ViewGroup>(android.R.id.content)
                rootLayout.removeView(container)
                bannerContainer = null
            }
        }
    }
}
