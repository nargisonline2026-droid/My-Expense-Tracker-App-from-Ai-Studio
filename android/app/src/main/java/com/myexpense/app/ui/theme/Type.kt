package com.myexpense.app.ui.theme

import androidx.compose.material3.Typography
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.googlefonts.Font
import androidx.compose.ui.text.googlefonts.GoogleFont
import androidx.compose.ui.unit.sp
import com.myexpense.app.R

// =========================================================================
// 1. Google Fonts Provider & Setup (Poppins & Inter Font Families)
// =========================================================================

/**
 * Google Fonts provider configuration for downloading fonts during runtime safely.
 * Falling back gracefully to system default Sans-Serif if network is unavailable.
 */
private val fontProvider = GoogleFont.Provider(
    providerAuthority = "com.google.android.gms.fonts",
    providerPackage = "com.google.android.gms",
    certificates = R.array.com_google_android_gms_fonts_certs
)

/**
 * Primary Font Family: "Poppins"
 * A highly polished, clean geometric Sans-Serif with outstanding legibility of numbers and headings.
 */
val PoppinsFontFamily = FontFamily(
    Font(googleFont = GoogleFont("Poppins"), fontProvider = fontProvider, weight = FontWeight.W300),
    Font(googleFont = GoogleFont("Poppins"), fontProvider = fontProvider, weight = FontWeight.W400), // Regular
    Font(googleFont = GoogleFont("Poppins"), fontProvider = fontProvider, weight = FontWeight.W500), // Medium
    Font(googleFont = GoogleFont("Poppins"), fontProvider = fontProvider, weight = FontWeight.W600), // Semi-Bold
    Font(googleFont = GoogleFont("Poppins"), fontProvider = fontProvider, weight = FontWeight.W700), // Bold
    Font(googleFont = GoogleFont("Poppins"), fontProvider = fontProvider, weight = FontWeight.W800)  // Extra-Bold
)

/**
 * Secondary Font Family: "Inter"
 * A professional, high-performance Sans-Serif optimized for body details and crisp tiny UI labels.
 */
val InterFontFamily = FontFamily(
    Font(googleFont = GoogleFont("Inter"), fontProvider = fontProvider, weight = FontWeight.W300),
    Font(googleFont = GoogleFont("Inter"), fontProvider = fontProvider, weight = FontWeight.W400), // Regular
    Font(googleFont = GoogleFont("Inter"), fontProvider = fontProvider, weight = FontWeight.W500), // Medium
    Font(googleFont = GoogleFont("Inter"), fontProvider = fontProvider, weight = FontWeight.W600), // Semi-Bold
    Font(googleFont = GoogleFont("Inter"), fontProvider = fontProvider, weight = FontWeight.W700), // Bold
    Font(googleFont = GoogleFont("Inter"), fontProvider = fontProvider, weight = FontWeight.W800)  // Extra-Bold
)

// Fallback FontFamily using system defaults
val SystemSansFallbackFontFamily = FontFamily.SansSerif

// =========================================================================
// 2. Material 3 Compliant Typography System
// =========================================================================

val AppTypography = Typography(
    // ---------------------------------------------------------------------
    // Display Sizing & Headline Sizing (Display / Large Balances)
    // ---------------------------------------------------------------------
    displayMedium = TextStyle(
        fontFamily = PoppinsFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 32.sp,
        lineHeight = 38.sp,
        letterSpacing = (-0.5).sp
    ),
    
    headlineLarge = TextStyle(
        fontFamily = PoppinsFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 32.sp,
        lineHeight = 38.sp,
        letterSpacing = (-0.5).sp
    ),

    // ---------------------------------------------------------------------
    // Title Sizing (App Bars, Screen Titles, & Cards)
    // ---------------------------------------------------------------------
    titleLarge = TextStyle(
        fontFamily = PoppinsFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 22.sp,
        lineHeight = 28.sp,
        letterSpacing = 0.sp
    ),
    
    titleMedium = TextStyle(
        fontFamily = PoppinsFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 18.sp,
        lineHeight = 24.sp,
        letterSpacing = 0.15.sp
    ),
    
    titleSmall = TextStyle(
        fontFamily = PoppinsFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp,
        letterSpacing = 0.1.sp
    ),

    // ---------------------------------------------------------------------
    // Body Sizing (Standard Body Text)
    // ---------------------------------------------------------------------
    bodyLarge = TextStyle(
        fontFamily = InterFontFamily, // Inter is outstanding for regular multi-line UI text
        fontWeight = FontWeight.Normal,
        fontSize = 16.sp,
        lineHeight = 24.sp,
        letterSpacing = 0.5.sp
    ),
    
    bodyMedium = TextStyle(
        fontFamily = InterFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
        letterSpacing = 0.25.sp
    ),
    
    bodySmall = TextStyle(
        fontFamily = InterFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 12.sp,
        lineHeight = 16.sp,
        letterSpacing = 0.4.sp
    ),

    // ---------------------------------------------------------------------
    // Label Sizing (Buttons, Captions & Small Meta Texts)
    // ---------------------------------------------------------------------
    labelLarge = TextStyle(
        fontFamily = PoppinsFontFamily, // Poppins is very beautiful for elegant buttons
        fontWeight = FontWeight.Medium,
        fontSize = 14.sp,
        lineHeight = 20.sp,
        letterSpacing = 0.1.sp
    ),
    
    labelSmall = TextStyle(
        fontFamily = InterFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 12.sp,
        lineHeight = 16.sp,
        letterSpacing = 0.5.sp
    )
)

// =========================================================================
// 3. Financial App Specifics: Tabular Figures (Monospaced Numbers)
// =========================================================================

/**
 * Extension property to convert any Compose TextStyle to use Tabular Figures ("tnum").
 *
 * Why this is crucial for Financial Apps:
 * Regular proportional numbers have variable widths (e.g. '1' is narrower than '8').
 * In lists of transactions, budgets, or counters, proportional numbers cause visual
 * shaking (jitter) when updated and misalign decimal points vertically.
 *
 * Applying fontFeatureSettings "tnum" sets all digits to exact equal-width columns.
 *
 * Usage in UI:
 * ```
 * Text(
 *     text = "$12,450.80",
 *     style = MaterialTheme.typography.displayMedium.toTabularFigures() // Align perfectly
 * )
 * ```
 */
fun TextStyle.toTabularFigures(): TextStyle {
    return this.copy(fontFeatureSettings = "tnum")
}

/**
 * Pre-configured financial number text styles for direct use in layouts.
 */
object FinancialStyles {
    /**
     * Large dashboard balance display featuring tabular figures and tight letter spacing.
     */
    val BalanceDisplay = AppTypography.displayMedium.copy(
        fontFeatureSettings = "tnum",
        fontWeight = FontWeight.Bold,
        fontSize = 32.sp,
        lineHeight = 38.sp,
        letterSpacing = (-0.5).sp
    )

    /**
     * Standard transaction amount keeping numeric layouts clean and aligned.
     */
    val TransactionAmount = AppTypography.bodyLarge.copy(
        fontFeatureSettings = "tnum",
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp
    )

    /**
     * Smaller budget indicators or meta stats requiring tabular columns.
     */
    val MicroFinancialStats = AppTypography.bodySmall.copy(
        fontFeatureSettings = "tnum",
        fontWeight = FontWeight.Medium,
        fontSize = 12.sp,
        lineHeight = 16.sp
    )
}
