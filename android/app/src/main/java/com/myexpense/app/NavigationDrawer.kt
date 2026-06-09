package com.myexpense.app

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.launch

// ==========================================
// Theme Colors & Constants
// ==========================================
val TrustBlue = Color(0xFF2962FF)       // Main BRAND color - used for Active item highlights & header gradient start
val VibrantPurple = Color(0xFF7C4DFF)   // Active energetic purple used for header gradient end
val VibrantCyan = Color(0xFF00E5FF)     // Fresh cyan accent for design highlights
val PearlAsh = Color(0xFFF2F4F7)        // Safe, eye-friendly light grey for the overall drawer background
val ActiveTextAndIcon = Color(0xFFFFFFFF) // High contrast pure white text/icons for selected state
val PrimaryBlack = Color(0xFF1E293B)    // Charcoal black for standard unselected item text
val InactiveIconColor = Color(0xFF9E82FF)// Faded, soft purple-cyan for inactive icons to keep it colorful but clean
val SeparatorColor = Color(0xFFE0E0E0)  // Light gray separator

/**
 * Navigation Item Schema defining the structure of each menu item.
 */
data class NavigationItem(
    val title: String,
    val icon: ImageVector,
    val identifier: String
)

/**
 * Main application layout container showing the integration of the custom
 * ModalNavigationDrawer, TopAppBar, and dynamic screen content.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MyExpenseNavigationDrawerApp() {
    val drawerState = rememberDrawerState(initialValue = DrawerValue.Closed)
    val coroutineScope = rememberCoroutineScope()
    
    // Track the active selected screen
    var selectedItemIdentifier by remember { mutableStateOf("dashboard") }

    // Navigation Menu items partitioned structurally as requested
    val menuItems = listOf(
        NavigationItem("Dashboard", Icons.Default.Home, "dashboard"),
        NavigationItem("Transactions", Icons.Default.List, "transactions"),
        NavigationItem("Budgets", Icons.Default.ShoppingCart, "budgets"),
        NavigationItem("Categories", Icons.Default.Menu, "categories"),
        NavigationItem("Reports", Icons.Default.Star, "reports")
    )

    // Separate item
    val settingsItem = NavigationItem("Settings", Icons.Default.Settings, "settings")
    val logoutItem = NavigationItem("Logout", Icons.Default.ExitToApp, "logout")

    // The drawer wrapper
    ModalNavigationDrawer(
        drawerState = drawerState,
        gesturesEnabled = true,
        drawerContent = {
            ModalDrawerSheet(
                drawerContainerColor = PearlAsh,
                modifier = Modifier
                    .width(320.dp)
                    .fillMaxHeight()
            ) {
                Column(
                    modifier = Modifier.fillMaxSize()
                ) {
                    // 1. DRAWER HEADER (High-vibrancy Gradient using Trust Blue & Purple)
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(
                                brush = Brush.horizontalGradient(
                                    colors = listOf(TrustBlue, VibrantPurple)
                                )
                            )
                            .padding(top = 48.dp, start = 24.dp, end = 24.dp, bottom = 24.dp)
                    ) {
                        Column {
                            // Custom circular container for App Logo
                            Box(
                                modifier = Modifier
                                    .size(56.dp)
                                    .clip(CircleShape)
                                    .background(Color.White.copy(alpha = 0.2f))
                                    .padding(12.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Default.Add, // Stand-in logo icon
                                    contentDescription = "MyExpense Logo",
                                    tint = Color.White,
                                    modifier = Modifier.size(32.dp)
                                )
                            }
                            
                            Spacer(modifier = Modifier.height(16.dp))
                            
                            // App Name
                            Text(
                                text = "MyExpense",
                                fontSize = 22.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color.White,
                                letterSpacing = (-0.5).sp
                            )
                            
                            Spacer(modifier = Modifier.height(4.dp))
                            
                            // User Email (Dynamic Mock Data)
                            Text(
                                text = "nargis.online2026@gmail.com",
                                fontSize = 13.sp,
                                color = Color.White.copy(alpha = 0.85f),
                                overflow = TextOverflow.Ellipsis,
                                maxLines = 1
                            )
                        }
                    }

                    // 2. MAIN DRAWER MENU ITEMS (Scrollable body)
                    LazyColumn(
                        modifier = Modifier
                            .weight(1f)
                            .padding(horizontal = 12.dp, vertical = 16.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        // Standard items block: Dashboard, Transactions, Budgets, Categories, Reports
                        items(menuItems.size) { index ->
                            val item = menuItems[index]
                            val isSelected = selectedItemIdentifier == item.identifier
                            
                            NavigationDrawerItem(
                                label = {
                                    Text(
                                        text = item.title,
                                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                        fontSize = 15.sp
                                    )
                                },
                                selected = isSelected,
                                onClick = {
                                    selectedItemIdentifier = item.identifier
                                    coroutineScope.launch { drawerState.close() }
                                },
                                icon = {
                                    Icon(
                                        imageVector = item.icon,
                                        contentDescription = item.title,
                                        modifier = Modifier.size(20.dp)
                                    )
                                },
                                colors = NavigationDrawerItemDefaults.colors(
                                    selectedContainerColor = TrustBlue,
                                    selectedIconColor = ActiveTextAndIcon,
                                    selectedTextColor = ActiveTextAndIcon,
                                    unselectedContainerColor = Color.Transparent,
                                    unselectedIconColor = InactiveIconColor, // Subtle colorful inactive icon
                                    unselectedTextColor = PrimaryBlack
                                ),
                                shape = RoundedCornerShape(16.dp),
                                modifier = Modifier.height(48.dp)
                            )
                        }

                        // Subtle, light-gray separator between main items and settings
                        item {
                            Spacer(modifier = Modifier.height(8.dp))
                            HorizontalDivider(
                                color = SeparatorColor,
                                thickness = 1.dp,
                                modifier = Modifier.padding(horizontal = 12.dp)
                            )
                            Spacer(modifier = Modifier.height(8.dp))
                        }

                        // Settings Item
                        item {
                            val isSelected = selectedItemIdentifier == settingsItem.identifier
                            NavigationDrawerItem(
                                label = {
                                    Text(
                                        text = settingsItem.title,
                                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                        fontSize = 15.sp
                                    )
                                },
                                selected = isSelected,
                                onClick = {
                                    selectedItemIdentifier = settingsItem.identifier
                                    coroutineScope.launch { drawerState.close() }
                                },
                                icon = {
                                    Icon(
                                        imageVector = settingsItem.icon,
                                        contentDescription = settingsItem.title,
                                        modifier = Modifier.size(20.dp)
                                    )
                                },
                                colors = NavigationDrawerItemDefaults.colors(
                                    selectedContainerColor = TrustBlue,
                                    selectedIconColor = ActiveTextAndIcon,
                                    selectedTextColor = ActiveTextAndIcon,
                                    unselectedContainerColor = Color.Transparent,
                                    unselectedIconColor = InactiveIconColor,
                                    unselectedTextColor = PrimaryBlack
                                ),
                                shape = RoundedCornerShape(16.dp),
                                modifier = Modifier.height(48.dp)
                            )
                        }
                    }

                    // 3. DRAWER FOOTER (Subtle separator & Logout pinned to the bottom)
                    Column(
                        modifier = Modifier
                            .padding(horizontal = 12.dp, vertical = 16.dp)
                    ) {
                        HorizontalDivider(
                            color = SeparatorColor,
                            thickness = 1.dp,
                            modifier = Modifier.padding(horizontal = 12.dp, bottom = 12.dp)
                        )
                        
                        NavigationDrawerItem(
                            label = {
                                Text(
                                    text = logoutItem.title,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 15.sp
                                )
                            },
                            selected = false,
                            onClick = {
                                // Close drawer and handle user logout action
                                coroutineScope.launch { drawerState.close() }
                            },
                            icon = {
                                Icon(
                                    imageVector = logoutItem.icon,
                                    contentDescription = logoutItem.title,
                                    tint = Color(0xFFEF4444), // Highly visible alert red for logout
                                    modifier = Modifier.size(20.dp)
                                )
                            },
                            colors = NavigationDrawerItemDefaults.colors(
                                unselectedContainerColor = Color.Transparent,
                                unselectedTextColor = Color(0xFFEF4444)
                            ),
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier.height(48.dp)
                        )
                    }
                }
            }
        }
    ) {
        // 4. MAIN SCAFFOLD INTEGRATION WITH TOPAPPBAR
        Scaffold(
            topBar = {
                TopAppBar(
                    title = {
                        Text(
                            text = when (selectedItemIdentifier) {
                                "dashboard" -> "Dashboard"
                                "transactions" -> "Transactions"
                                "budgets" -> "Budgets"
                                "categories" -> "Categories"
                                "reports" -> "Reports"
                                "settings" -> "Settings"
                                else -> "MyExpense"
                            },
                            fontWeight = FontWeight.Bold,
                            color = PrimaryBlack
                        )
                    },
                    navigationIcon = {
                        IconButton(
                            onClick = {
                                coroutineScope.launch { drawerState.open() }
                            }
                        ) {
                            Icon(
                                imageVector = Icons.Default.Menu,
                                contentDescription = "Open Navigation Menu",
                                tint = PrimaryBlack
                            )
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = PearlAsh
                    )
                )
            }
        ) { paddingValues ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(paddingValues)
                    .background(PureWhite),
                contentAlignment = Alignment.Center
            ) {
                // Stand-in screen content showing dynamic selection
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    Icon(
                        imageVector = when (selectedItemIdentifier) {
                            "dashboard" -> Icons.Default.Home
                            "transactions" -> Icons.Default.List
                            "budgets" -> Icons.Default.ShoppingCart
                            "categories" -> Icons.Default.Menu
                            "reports" -> Icons.Default.Star
                            "settings" -> Icons.Default.Settings
                            else -> Icons.Default.Info
                        },
                        contentDescription = "Active Feature Screen Icon",
                        tint = TrustBlue,
                        modifier = Modifier.size(64.dp)
                    )
                    Spacer(modifier = Modifier.height(16.dp))
                    Text(
                        text = "Viewing ${selectedItemIdentifier.replaceFirstChar { it.uppercase() }} Screen",
                        fontSize = 18.sp,
                        fontWeight = FontWeight.SemiBold,
                        color = PrimaryBlack
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Real-time sync to nargis.online2026@gmail.com",
                        fontSize = 13.sp,
                        color = LightGray
                    )
                }
            }
        }
    }
}
