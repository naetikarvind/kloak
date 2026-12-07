package com.kloak.mobile.ui

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.provider.Settings
import android.view.autofill.AutofillManager
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.lifecycleScope
import com.journeyapps.barcodescanner.ScanContract
import com.journeyapps.barcodescanner.ScanOptions
import com.kloak.mobile.crypto.TotpEngine
import com.kloak.mobile.data.MobileVaultRepository
import com.kloak.mobile.models.VaultItem
import com.kloak.mobile.sync.LanSyncClient
import com.kloak.mobile.sync.VaultMerge
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.security.SecureRandom
import java.util.UUID

private val BgObsidian = Color(0xFF09090C)
private val CardDark = Color(0xFF15151E)
private val AccentPurple = Color(0xFF6D4AFF)
private val AccentEmerald = Color(0xFF10B981)
private val AccentAmber = Color(0xFFF59E0B)
private val AccentRose = Color(0xFFF43F5E)

class MainActivity : FragmentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val repo = MobileVaultRepository.getInstance(applicationContext)
        val lanClient = LanSyncClient.getInstance(applicationContext)
        lanClient.startDiscovery()

        if (intent?.data?.scheme == "kloak-pair") {
            val uriStr = intent.data.toString()
            lifecycleScope.launch { lanClient.pairWithUriString(uriStr) }
        }

        if (lanClient.state.value.pairedMac != null) {
            lifecycleScope.launch { lanClient.syncNow() }
        }

        setContent {
            MaterialTheme(
                colorScheme = darkColorScheme(
                    primary = AccentPurple,
                    background = BgObsidian,
                    surface = CardDark,
                    onBackground = Color.White,
                    onSurface = Color.White
                )
            ) {
                KloakAndroidRoot(
                    repo = repo,
                    lanClient = lanClient,
                    onRequestBiometric = { promptBiometricUnlock(repo) }
                )
            }
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        if (intent.data?.scheme == "kloak-pair") {
            val lanClient = LanSyncClient.getInstance(applicationContext)
            lifecycleScope.launch { lanClient.pairWithUriString(intent.data.toString()) }
        }
    }

    private fun promptBiometricUnlock(repo: MobileVaultRepository) {
        val executor = ContextCompat.getMainExecutor(this)
        val prompt = BiometricPrompt(
            this,
            executor,
            object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    lifecycleScope.launch { repo.unlockWithBiometricKey() }
                }
            }
        )
        val info = BiometricPrompt.PromptInfo.Builder()
            .setTitle("Unlock Kloak Vault")
            .setSubtitle("Authenticate to access your offline vault")
            .setNegativeButtonText("Master Password")
            .build()
        prompt.authenticate(info)
    }
}

@Composable
private fun KloakAndroidRoot(
    repo: MobileVaultRepository,
    lanClient: LanSyncClient,
    onRequestBiometric: () -> Unit
) {
    val vaultState by repo.state.collectAsState()
    val lanState by lanClient.state.collectAsState()
    var activeTab by remember { mutableIntStateOf(0) }
    var showLanSheet by remember { mutableStateOf(false) }

    LaunchedEffect(vaultState.hasVault, vaultState.isUnlocked) {
        if (vaultState.hasVault && !vaultState.isUnlocked && repo.hasBiometricKeyAvailable()) {
            onRequestBiometric()
        }
    }

    if (!vaultState.isUnlocked) {
        UnlockScreen(
            hasVault = vaultState.hasVault,
            hasBiometricKey = repo.hasBiometricKeyAvailable(),
            pairedMacName = lanState.pairedMac?.deviceName,
            error = vaultState.error,
            onUnlockPassword = { pw -> repo.unlock(pw) },
            onCreateVault = { pw -> repo.createLocalVault(pw) },
            onRequestBiometric = onRequestBiometric,
            onOpenPairing = { showLanSheet = true }
        )
        if (showLanSheet) {
            ModalBottomSheetContainer(onDismiss = { showLanSheet = false }) {
                LanSyncScreen(repo = repo, lanClient = lanClient)
            }
        }
    } else {
        Scaffold(
            containerColor = BgObsidian,
            bottomBar = {
                NavigationBar(containerColor = CardDark) {
                    NavigationBarItem(
                        selected = activeTab == 0,
                        onClick = { activeTab = 0 },
                        icon = { Icon(Icons.Default.Lock, contentDescription = "Vault") },
                        label = { Text("Vault") }
                    )
                    NavigationBarItem(
                        selected = activeTab == 1,
                        onClick = { activeTab = 1 },
                        icon = { Icon(Icons.Default.Casino, contentDescription = "Generator") },
                        label = { Text("Generator") }
                    )
                    NavigationBarItem(
                        selected = activeTab == 2,
                        onClick = { activeTab = 2 },
                        icon = { Icon(Icons.Default.Wifi, contentDescription = "LAN Sync") },
                        label = { Text("LAN Sync") }
                    )
                }
            }
        ) { padding ->
            Box(modifier = Modifier.padding(padding).fillMaxSize()) {
                when (activeTab) {
                    0 -> VaultScreen(repo = repo, lanClient = lanClient)
                    1 -> GeneratorScreen()
                    2 -> LanSyncScreen(repo = repo, lanClient = lanClient)
                }
            }
        }
    }
}

@Composable
private fun ModalBottomSheetContainer(onDismiss: () -> Unit, content: @Composable () -> Unit) {
    Surface(modifier = Modifier.fillMaxSize(), color = BgObsidian) {
        Column {
            Row(
                modifier = Modifier.fillMaxWidth().padding(12.dp),
                horizontalArrangement = Arrangement.End
            ) {
                TextButton(onClick = onDismiss) { Text("Done") }
            }
            content()
        }
    }
}

@Composable
private fun UnlockScreen(
    hasVault: Boolean,
    hasBiometricKey: Boolean,
    pairedMacName: String?,
    error: String?,
    onUnlockPassword: suspend (String) -> Boolean,
    onCreateVault: suspend (String) -> Result<Unit>,
    onRequestBiometric: () -> Unit,
    onOpenPairing: () -> Unit
) {
    val scope = rememberCoroutineScope()
    var pw by remember { mutableStateOf("") }
    var confirmPw by remember { mutableStateOf("") }
    var creatingLocal by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(BgObsidian)
            .padding(24.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.Center,
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Surface(
            color = AccentPurple.copy(alpha = 0.2f),
            shape = RoundedCornerShape(20.dp),
            modifier = Modifier.size(72.dp)
        ) {
            Box(contentAlignment = Alignment.Center) {
                Icon(Icons.Default.Shield, contentDescription = null, tint = AccentPurple, modifier = Modifier.size(38.dp))
            }
        }
        Spacer(Modifier.height(16.dp))
        Text("Kloak Mobile", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
        Spacer(Modifier.height(6.dp))
        Text(
            if (hasVault) "Offline Vault + Android System AutoFill" else "Pair with Kloak Mac via LAN QR or initialize locally",
            color = Color(0xFF9CA3AF)
        )
        Spacer(Modifier.height(24.dp))

        Card(colors = CardDefaults.cardColors(containerColor = CardDark), shape = RoundedCornerShape(16.dp)) {
            Column(modifier = Modifier.padding(18.dp).fillMaxWidth()) {
                if (hasVault && !creatingLocal) {
                    OutlinedTextField(
                        value = pw,
                        onValueChange = { pw = it },
                        label = { Text("Master Password") },
                        visualTransformation = PasswordVisualTransformation(),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(Modifier.height(12.dp))
                    Button(
                        onClick = { scope.launch { if (onUnlockPassword(pw)) pw = "" } },
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Unlock Vault") }
                    if (hasBiometricKey) {
                        Spacer(Modifier.height(8.dp))
                        OutlinedButton(onClick = onRequestBiometric, modifier = Modifier.fillMaxWidth()) {
                            Icon(Icons.Default.Fingerprint, contentDescription = null)
                            Spacer(Modifier.width(8.dp))
                            Text("Unlock with Biometrics")
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                    TextButton(onClick = onOpenPairing, modifier = Modifier.align(Alignment.CenterHorizontally)) {
                        Text("LAN Sync & Mac Pairing")
                    }
                } else if (creatingLocal) {
                    OutlinedTextField(
                        value = pw,
                        onValueChange = { pw = it },
                        label = { Text("New Master Password (8+ chars)") },
                        visualTransformation = PasswordVisualTransformation(),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(Modifier.height(10.dp))
                    OutlinedTextField(
                        value = confirmPw,
                        onValueChange = { confirmPw = it },
                        label = { Text("Confirm Master Password") },
                        visualTransformation = PasswordVisualTransformation(),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(Modifier.height(12.dp))
                    Button(
                        enabled = pw.length >= 8 && pw == confirmPw,
                        onClick = { scope.launch { onCreateVault(pw) } },
                        modifier = Modifier.fillMaxWidth()
                    ) { Text("Initialize Vault") }
                    TextButton(onClick = { creatingLocal = false }) { Text("Back") }
                } else {
                    Button(onClick = onOpenPairing, modifier = Modifier.fillMaxWidth()) {
                        Icon(Icons.Default.QrCodeScanner, contentDescription = null)
                        Spacer(Modifier.width(8.dp))
                        Text("Pair with Mac via QR / LAN")
                    }
                    Spacer(Modifier.height(10.dp))
                    OutlinedButton(onClick = { creatingLocal = true }, modifier = Modifier.fillMaxWidth()) {
                        Text("Create Standalone Offline Vault")
                    }
                }
            }
        }

        error?.let {
            Spacer(Modifier.height(12.dp))
            Text(it, color = AccentRose)
        }
        pairedMacName?.let {
            Spacer(Modifier.height(12.dp))
            Text("Paired with $it", color = AccentEmerald, style = MaterialTheme.typography.bodySmall)
        }
    }
}

@Composable
private fun VaultScreen(repo: MobileVaultRepository, lanClient: LanSyncClient) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val state by repo.state.collectAsState()
    val lanState by lanClient.state.collectAsState()

    var query by remember { mutableStateOf("") }
    var filterTab by remember { mutableIntStateOf(0) } // 0=All, 1=Fav, 2=2FA, 3=Trash
    var selectedItem by remember { mutableStateOf<VaultItem?>(null) }
    var editingItem by remember { mutableStateOf<VaultItem?>(null) }
    var showAddDialog by remember { mutableStateOf(false) }

    val filtered = remember(state.items, query, filterTab) {
        val base = state.items.filter { item ->
            when (filterTab) {
                1 -> !item.trashed && item.favorite
                2 -> !item.trashed && !item.totpSecret.isNullOrBlank()
                3 -> item.trashed
                else -> !item.trashed
            }
        }
        val q = query.trim().lowercase()
        if (q.isEmpty()) base else base.filter { item ->
            item.title.lowercase().contains(q) ||
                (item.username ?: "").lowercase().contains(q) ||
                item.urls.any { it.lowercase().contains(q) }
        }
    }

    Column(modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp)) {
        Spacer(Modifier.height(12.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text("Kloak (${filtered.size})", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
            Row {
                IconButton(onClick = { showAddDialog = true }) { Icon(Icons.Default.Add, contentDescription = "Add") }
                IconButton(onClick = { repo.lock() }) { Icon(Icons.Default.Lock, contentDescription = "Lock") }
            }
        }

        if (state.metadata.hasPendingChanges) {
            Card(
                colors = CardDefaults.cardColors(containerColor = AccentAmber.copy(alpha = 0.16f)),
                modifier = Modifier.fillMaxWidth().padding(vertical = 6.dp)
            ) {
                Row(
                    modifier = Modifier.padding(10.dp).fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Offline edits pending LAN sync", color = AccentAmber, style = MaterialTheme.typography.bodySmall)
                    if (lanState.pairedMac != null) {
                        TextButton(onClick = { scope.launch { lanClient.syncNow() } }) { Text("Sync Now") }
                    }
                }
            }
        }

        OutlinedTextField(
            value = query,
            onValueChange = { query = it },
            placeholder = { Text("Search logins, emails, URLs...") },
            leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
            singleLine = true,
            modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)
        )

        val tabs = listOf("All", "Favorites", "2FA", "Trash")
        TabRow(selectedTabIndex = filterTab, containerColor = BgObsidian) {
            tabs.forEachIndexed { idx, label ->
                Tab(selected = filterTab == idx, onClick = { filterTab = idx }, text = { Text(label) })
            }
        }

        Spacer(Modifier.height(8.dp))
        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.weight(1f)) {
            items(filtered, key = { it.id }) { item ->
                Card(
                    colors = CardDefaults.cardColors(containerColor = CardDark),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().clickable { selectedItem = item }
                ) {
                    Row(
                        modifier = Modifier.padding(14.dp).fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.title, fontWeight = FontWeight.SemiBold)
                            Text(
                                item.username ?: item.urls.firstOrNull() ?: item.type,
                                color = Color(0xFF9CA3AF),
                                style = MaterialTheme.typography.bodySmall
                            )
                        }
                        if (!item.totpSecret.isNullOrBlank()) {
                            Text("2FA", color = AccentEmerald, fontWeight = FontWeight.Bold, modifier = Modifier.padding(end = 8.dp))
                        }
                        if (!item.password.isNullOrBlank()) {
                            IconButton(onClick = { copyText(context, "Password", item.password) }) {
                                Icon(Icons.Default.ContentCopy, contentDescription = "Copy", tint = AccentPurple)
                            }
                        }
                    }
                }
            }
        }
    }

    selectedItem?.let { item ->
        ItemDetailDialog(
            item = state.items.firstOrNull { it.id == item.id } ?: item,
            onDismiss = { selectedItem = null },
            onEdit = {
                editingItem = it
                selectedItem = null
            },
            onTrashOrDelete = { target ->
                if (target.trashed) repo.deletePermanently(target.id) else repo.moveToTrash(target.id)
                if (lanState.pairedMac != null) scope.launch { lanClient.syncNow() }
                selectedItem = null
            }
        )
    }

    if (showAddDialog || editingItem != null) {
        AddEditItemDialog(
            existing = editingItem,
            onDismiss = {
                showAddDialog = false
                editingItem = null
            },
            onSave = { saved ->
                repo.saveItem(saved)
                if (lanState.pairedMac != null) scope.launch { lanClient.syncNow() }
                showAddDialog = false
                editingItem = null
            }
        )
    }
}

@Composable
private fun ItemDetailDialog(
    item: VaultItem,
    onDismiss: () -> Unit,
    onEdit: (VaultItem) -> Unit,
    onTrashOrDelete: (VaultItem) -> Unit
) {
    val context = LocalContext.current
    var revealPw by remember { mutableStateOf(false) }
    var totpTick by remember { mutableIntStateOf(0) }
    LaunchedEffect(item.id) {
        while (true) {
            delay(1000)
            totpTick++
        }
    }
    val totpRes = remember(item.totpSecret, totpTick) {
        item.totpSecret?.takeIf { it.isNotBlank() }?.let { TotpEngine.generate(it) }
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = CardDark,
        title = { Text(item.title, fontWeight = FontWeight.Bold) },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                item.username?.takeIf { it.isNotBlank() }?.let { user ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("USERNAME", style = MaterialTheme.typography.labelSmall, color = Color(0xFF9CA3AF))
                            Text(user)
                        }
                        IconButton(onClick = { copyText(context, "Username", user) }) {
                            Icon(Icons.Default.ContentCopy, contentDescription = "Copy")
                        }
                    }
                }
                item.password?.takeIf { it.isNotBlank() }?.let { pw ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text("PASSWORD", style = MaterialTheme.typography.labelSmall, color = Color(0xFF9CA3AF))
                            Text(if (revealPw) pw else "•".repeat(minOf(16, maxOf(8, pw.length))), fontFamily = FontFamily.Monospace)
                        }
                        Row {
                            IconButton(onClick = { revealPw = !revealPw }) {
                                Icon(if (revealPw) Icons.Default.VisibilityOff else Icons.Default.Visibility, contentDescription = "Reveal")
                            }
                            IconButton(onClick = { copyText(context, "Password", pw) }) {
                                Icon(Icons.Default.ContentCopy, contentDescription = "Copy")
                            }
                        }
                    }
                }
                totpRes?.let { res ->
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Column {
                            Text("2FA CODE (${res.secondsRemaining}s)", style = MaterialTheme.typography.labelSmall, color = AccentEmerald)
                            Text(res.token, style = MaterialTheme.typography.headlineSmall, fontFamily = FontFamily.Monospace, color = AccentEmerald)
                        }
                        Button(onClick = { copyText(context, "2FA Code", res.token) }) { Text("Copy") }
                    }
                }
                if (item.urls.isNotEmpty()) {
                    Text(item.urls.joinToString("\n"), color = Color(0xFF60A5FA), style = MaterialTheme.typography.bodySmall)
                }
            }
        },
        confirmButton = {
            Row {
                TextButton(onClick = { onTrashOrDelete(item) }) {
                    Text(if (item.trashed) "Delete" else "Trash", color = AccentRose)
                }
                TextButton(onClick = { onEdit(item) }) { Text("Edit") }
                Button(onClick = onDismiss) { Text("Close") }
            }
        }
    )
}

@Composable
private fun AddEditItemDialog(
    existing: VaultItem?,
    onDismiss: () -> Unit,
    onSave: (VaultItem) -> Unit
) {
    var title by remember { mutableStateOf(existing?.title ?: "") }
    var username by remember { mutableStateOf(existing?.username ?: "") }
    var password by remember { mutableStateOf(existing?.password ?: "") }
    var url by remember { mutableStateOf(existing?.urls?.firstOrNull() ?: "") }
    var totp by remember { mutableStateOf(existing?.totpSecret ?: "") }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = CardDark,
        title = { Text(if (existing == null) "Add Login" else "Edit Login") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Title") })
                OutlinedTextField(value = username, onValueChange = { username = it }, label = { Text("Username / Email") })
                OutlinedTextField(value = password, onValueChange = { password = it }, label = { Text("Password") })
                OutlinedTextField(value = url, onValueChange = { url = it }, label = { Text("Website URL") })
                OutlinedTextField(value = totp, onValueChange = { totp = it }, label = { Text("2FA TOTP Secret (optional)") })
            }
        },
        confirmButton = {
            Button(
                enabled = title.trim().isNotEmpty(),
                onClick = {
                    val now = VaultMerge.nowIso()
                    val cleanUrl = url.trim().let { u ->
                        when {
                            u.isEmpty() -> null
                            u.contains("://") -> u
                            else -> "https://$u"
                        }
                    }
                    val urls = listOfNotNull(cleanUrl) + (existing?.urls?.drop(1) ?: emptyList())
                    val next = (existing ?: VaultItem(
                        id = UUID.randomUUID().toString().lowercase(),
                        type = "login",
                        title = title.trim(),
                        createdAt = now,
                        updatedAt = now
                    )).copy(
                        title = title.trim(),
                        username = username.trim().ifEmpty { null },
                        password = password.ifEmpty { null },
                        urls = urls,
                        totpSecret = totp.trim().ifEmpty { null },
                        updatedAt = now
                    )
                    onSave(next)
                }
            ) { Text("Save") }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Cancel") }
        }
    )
}

@Composable
private fun GeneratorScreen() {
    val context = LocalContext.current
    var length by remember { mutableFloatStateOf(20f) }
    var upper by remember { mutableStateOf(true) }
    var digits by remember { mutableStateOf(true) }
    var symbols by remember { mutableStateOf(true) }
    var password by remember { mutableStateOf("") }

    fun regenerate() {
        val lower = "abcdefghijkmnopqrstuvwxyz"
        var pool = lower
        if (upper) pool += "ABCDEFGHJKLMNPQRSTUVWXYZ"
        if (digits) pool += "23456789"
        if (symbols) pool += "!@#$%^&*-_=+"
        val rng = SecureRandom()
        password = (0 until length.toInt()).map { pool[rng.nextInt(pool.length)] }.joinToString("")
    }

    LaunchedEffect(Unit) { regenerate() }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Text("Password Generator", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        Card(colors = CardDefaults.cardColors(containerColor = CardDark), shape = RoundedCornerShape(16.dp)) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(password, fontFamily = FontFamily.Monospace, style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(12.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedButton(onClick = { regenerate() }, modifier = Modifier.weight(1f)) { Text("Regenerate") }
                    Button(onClick = { copyText(context, "Generated Password", password) }, modifier = Modifier.weight(1f)) {
                        Text("Copy")
                    }
                }
            }
        }
        Card(colors = CardDefaults.cardColors(containerColor = CardDark), shape = RoundedCornerShape(16.dp)) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text("Length: ${length.toInt()}")
                Slider(value = length, onValueChange = { length = it; regenerate() }, valueRange = 10f..48f)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Uppercase (A-Z)")
                    Switch(checked = upper, onCheckedChange = { upper = it; regenerate() })
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Digits (0-9)")
                    Switch(checked = digits, onCheckedChange = { digits = it; regenerate() })
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Symbols (!@#$%)")
                    Switch(checked = symbols, onCheckedChange = { symbols = it; regenerate() })
                }
            }
        }
    }
}

@Composable
private fun LanSyncScreen(repo: MobileVaultRepository, lanClient: LanSyncClient) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val lanState by lanClient.state.collectAsState()
    val vaultState by repo.state.collectAsState()
    var uriInput by remember { mutableStateOf("") }

    val qrLauncher = rememberLauncherForActivityResult(ScanContract()) { result ->
        val contents = result.contents ?: return@rememberLauncherForActivityResult
        uriInput = contents
        scope.launch { lanClient.pairWithUriString(contents) }
    }

    Column(
        modifier = Modifier.fillMaxSize().padding(16.dp).verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text("LAN Sync & System AutoFill", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)

        Card(colors = CardDefaults.cardColors(containerColor = CardDark), shape = RoundedCornerShape(16.dp)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("PAIRED MAC", style = MaterialTheme.typography.labelSmall, color = Color(0xFF9CA3AF))
                val mac = lanState.pairedMac
                if (mac != null) {
                    Text(mac.deviceName, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                    Text("${mac.hosts.joinToString(", ")}:${mac.port}", fontFamily = FontFamily.Monospace, color = Color(0xFF9CA3AF))
                    vaultState.metadata.lastSyncSummary?.let { Text(it, color = AccentEmerald, style = MaterialTheme.typography.bodySmall) }
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Button(
                            enabled = !lanState.isSyncing,
                            onClick = { scope.launch { lanClient.syncNow() } },
                            modifier = Modifier.weight(1f)
                        ) { Text(if (lanState.isSyncing) "Syncing..." else "Sync Now") }
                        OutlinedButton(onClick = { lanClient.unpair() }) { Text("Unpair", color = AccentRose) }
                    }
                } else {
                    Text("Not paired yet. On Mac open Kloak -> Settings -> Sync & Accounts -> Pair Phone.")
                }
                lanState.errorMessage?.let { Text(it, color = AccentRose, style = MaterialTheme.typography.bodySmall) }
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = CardDark), shape = RoundedCornerShape(16.dp)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("PAIR WITH MAC", style = MaterialTheme.typography.labelSmall, color = Color(0xFF9CA3AF))
                Button(
                    onClick = {
                        val opts = ScanOptions().apply {
                            setPrompt("Scan Kloak Desktop Pairing QR")
                            setBeepEnabled(false)
                            setOrientationLocked(true)
                        }
                        qrLauncher.launch(opts)
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Default.QrCodeScanner, contentDescription = null)
                    Spacer(Modifier.width(8.dp))
                    Text("Scan Mac QR Code")
                }
                OutlinedTextField(
                    value = uriInput,
                    onValueChange = { uriInput = it },
                    label = { Text("Paste kloak-pair:// link") },
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedButton(
                    enabled = uriInput.trim().isNotEmpty() && !lanState.isSyncing,
                    onClick = { scope.launch { lanClient.pairWithUriString(uriInput) } },
                    modifier = Modifier.fillMaxWidth()
                ) { Text("Connect Using Pairing Link") }
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = CardDark), shape = RoundedCornerShape(16.dp)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("DISCOVERED ON LOCAL WI-FI", style = MaterialTheme.typography.labelSmall, color = Color(0xFF9CA3AF))
                if (lanState.discoveredMacs.isEmpty()) {
                    Text("Listening for _kloak-sync._tcp via mDNS/NSD...", color = Color(0xFF9CA3AF), style = MaterialTheme.typography.bodySmall)
                } else {
                    lanState.discoveredMacs.forEach { d ->
                        Text("${d.serviceName} (${d.host ?: "resolving"}:${d.port})", color = AccentEmerald)
                    }
                }
            }
        }

        Card(colors = CardDefaults.cardColors(containerColor = CardDark), shape = RoundedCornerShape(16.dp)) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text("ANDROID SYSTEM AUTOFILL & SECURITY", style = MaterialTheme.typography.labelSmall, color = Color(0xFF9CA3AF))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text("Biometric Offline Unlock")
                    Switch(checked = vaultState.metadata.biometricsEnabled, onCheckedChange = { repo.setBiometricsEnabled(it) })
                }
                val afm = context.getSystemService(AutofillManager::class.java)
                val isEnabled = afm?.hasEnabledAutofillServices() == true
                Text(
                    if (isEnabled) "Kloak AutoFill is active system-wide." else "Enable Kloak as your Android Autofill Service to fill credentials across Chrome and all apps offline.",
                    color = if (isEnabled) AccentEmerald else Color(0xFF9CA3AF),
                    style = MaterialTheme.typography.bodySmall
                )
                Button(
                    onClick = {
                        val intent = Intent(Settings.ACTION_REQUEST_SET_AUTOFILL_SERVICE).apply {
                            data = Uri.parse("package:${context.packageName}")
                        }
                        runCatching { context.startActivity(intent) }
                    },
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text(if (isEnabled) "Autofill Settings" else "Enable Android System AutoFill")
                }
            }
        }
    }
}

private fun copyText(context: Context, label: String, text: String) {
    val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
    cm?.setPrimaryClip(ClipData.newPlainText(label, text))
}
