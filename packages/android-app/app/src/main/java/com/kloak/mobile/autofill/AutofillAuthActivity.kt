package com.kloak.mobile.autofill

import android.app.Activity
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.service.autofill.Dataset
import android.service.autofill.FillResponse
import android.view.autofill.AutofillId
import android.view.autofill.AutofillManager
import androidx.activity.compose.setContent
import androidx.biometric.BiometricPrompt
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.lifecycleScope
import com.kloak.mobile.data.MobileVaultRepository
import com.kloak.mobile.models.VaultItem
import kotlinx.coroutines.launch

class AutofillAuthActivity : FragmentActivity() {
    companion object {
        const val EXTRA_DOMAIN = "kloak_domain"
        const val EXTRA_PACKAGE = "kloak_package"
        const val EXTRA_USER_IDS = "kloak_user_ids"
        const val EXTRA_PASS_IDS = "kloak_pass_ids"
    }

    private lateinit var parsedFields: ParsedFormFields

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val userIds = readParcelableIds(EXTRA_USER_IDS)
        val passIds = readParcelableIds(EXTRA_PASS_IDS)
        parsedFields = ParsedFormFields(
            usernameIds = userIds,
            passwordIds = passIds,
            webDomain = intent.getStringExtra(EXTRA_DOMAIN),
            appPackage = intent.getStringExtra(EXTRA_PACKAGE)
        )

        val repo = MobileVaultRepository.getInstance(applicationContext)

        if (!repo.state.value.isUnlocked && repo.hasBiometricKeyAvailable()) {
            triggerBiometricPrompt(repo)
        }

        setContent {
            val vaultState by repo.state.collectAsState()
            var password by remember { mutableStateOf("") }
            var query by remember { mutableStateOf("") }

            Surface(
                modifier = Modifier.fillMaxSize().background(Color(0xFF09090C)),
                color = Color(0xFF09090C),
                contentColor = Color.White
            ) {
                Column(modifier = Modifier.fillMaxSize().padding(20.dp)) {
                    Text("Kloak AutoFill", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Spacer(Modifier.height(4.dp))
                    Text(
                        parsedFields.webDomain ?: parsedFields.appPackage ?: "Select credential",
                        color = Color(0xFF9CA3AF),
                        style = MaterialTheme.typography.bodySmall
                    )
                    Spacer(Modifier.height(16.dp))

                    if (!vaultState.isUnlocked) {
                        OutlinedTextField(
                            value = password,
                            onValueChange = { password = it },
                            label = { Text("Master Password") },
                            visualTransformation = PasswordVisualTransformation(),
                            modifier = Modifier.fillMaxWidth()
                        )
                        Spacer(Modifier.height(12.dp))
                        Button(
                            onClick = { lifecycleScope.launch { repo.unlock(password) } },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text("Unlock")
                        }
                        if (repo.hasBiometricKeyAvailable()) {
                            Spacer(Modifier.height(8.dp))
                            OutlinedButton(
                                onClick = { triggerBiometricPrompt(repo) },
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Text("Use Biometrics")
                            }
                        }
                        vaultState.error?.let {
                            Spacer(Modifier.height(8.dp))
                            Text(it, color = Color(0xFFF43F5E))
                        }
                    } else {
                        OutlinedTextField(
                            value = query,
                            onValueChange = { query = it },
                            label = { Text("Search credentials...") },
                            modifier = Modifier.fillMaxWidth()
                        )
                        Spacer(Modifier.height(12.dp))
                        val ranked = remember(vaultState.items, query) {
                            val base = DomainMatcher.rankForContext(parsedFields.webDomain, parsedFields.appPackage, vaultState.items)
                            val q = query.trim().lowercase()
                            if (q.isEmpty()) base else base.filter { (item, _) ->
                                item.title.lowercase().contains(q) ||
                                    (item.username ?: "").lowercase().contains(q) ||
                                    item.urls.any { it.lowercase().contains(q) }
                            }
                        }
                        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(ranked, key = { it.first.id }) { (item, score) ->
                                Card(
                                    colors = CardDefaults.cardColors(containerColor = Color(0xFF171720)),
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.fillMaxWidth().clickable { selectCredential(item) }
                                ) {
                                    Column(modifier = Modifier.padding(14.dp)) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text(item.title, fontWeight = FontWeight.SemiBold, color = Color.White)
                                            if (score >= 75) {
                                                Text("Match", color = Color(0xFF10B981), fontWeight = FontWeight.Bold)
                                            }
                                        }
                                        Text(item.username ?: item.urls.firstOrNull().orEmpty(), color = Color(0xFF9CA3AF))
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    private fun triggerBiometricPrompt(repo: MobileVaultRepository) {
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
            .setTitle("Unlock Kloak AutoFill")
            .setSubtitle("Verify to fill offline credentials")
            .setNegativeButtonText("Use Master Password")
            .build()
        prompt.authenticate(info)
    }

    private fun selectCredential(item: VaultItem) {
        val dataset: Dataset? = KloakAutofillService.buildDataset(this, parsedFields, item, copyTotpNow = true)
        if (dataset != null) {
            val response = FillResponse.Builder().addDataset(dataset).build()
            val reply = Intent().apply {
                putExtra(AutofillManager.EXTRA_AUTHENTICATION_RESULT, response)
            }
            setResult(Activity.RESULT_OK, reply)
        } else {
            setResult(Activity.RESULT_CANCELED)
        }
        finish()
    }

    @Suppress("DEPRECATION")
    private fun readParcelableIds(key: String): List<AutofillId> {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            intent.getParcelableArrayListExtra(key, AutofillId::class.java) ?: emptyList()
        } else {
            intent.getParcelableArrayListExtra<AutofillId>(key) ?: emptyList()
        }
    }
}
