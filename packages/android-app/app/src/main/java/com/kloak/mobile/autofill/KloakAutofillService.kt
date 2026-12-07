package com.kloak.mobile.autofill

import android.app.PendingIntent
import android.app.assist.AssistStructure
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.CancellationSignal
import android.service.autofill.*
import android.text.InputType
import android.view.View
import android.view.autofill.AutofillId
import android.view.autofill.AutofillValue
import android.widget.RemoteViews
import com.kloak.mobile.R
import com.kloak.mobile.crypto.TotpEngine
import com.kloak.mobile.data.MobileVaultRepository
import com.kloak.mobile.models.VaultItem
import com.kloak.mobile.sync.LanSyncClient
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch

data class ParsedFormFields(
    val usernameIds: List<AutofillId>,
    val passwordIds: List<AutofillId>,
    val webDomain: String?,
    val appPackage: String?
) {
    val allTargetIds: List<AutofillId> get() = (usernameIds + passwordIds).distinct()
}

object AssistStructureParser {
    fun parse(structure: AssistStructure): ParsedFormFields {
        val usernames = ArrayList<AutofillId>()
        val passwords = ArrayList<AutofillId>()
        var webDomain: String? = null
        val appPackage: String? = structure.activityComponent?.packageName

        for (i in 0 until structure.windowNodeCount) {
            val root = structure.getWindowNodeAt(i).rootViewNode
            val foundDomain = traverse(root, usernames, passwords)
            if (webDomain == null && foundDomain != null) {
                webDomain = foundDomain
            }
        }
        return ParsedFormFields(usernames, passwords, webDomain, appPackage)
    }

    private fun traverse(
        node: AssistStructure.ViewNode,
        usernames: MutableList<AutofillId>,
        passwords: MutableList<AutofillId>
    ): String? {
        var discoveredDomain: String? = node.webDomain?.takeIf { it.isNotBlank() }

        val autofillId = node.autofillId
        if (autofillId != null) {
            val hints = node.autofillHints?.map { it.lowercase() }.orEmpty()
            val hintText = node.hint?.lowercase().orEmpty()
            val idEntry = node.idEntry?.lowercase().orEmpty()
            val inputType = node.inputType
            val isPasswordInput = isPasswordInputType(inputType)

            when {
                hints.any { it.contains("password") } || isPasswordInput ||
                    idEntry.contains("password") || hintText.contains("password") -> {
                    passwords.add(autofillId)
                }
                hints.any {
                    it.contains("username") || it.contains("email") || it.contains("phone")
                } || idEntry.contains("email") || idEntry.contains("user") ||
                    hintText.contains("email") || hintText.contains("username") -> {
                    usernames.add(autofillId)
                }
            }
        }

        for (c in 0 until node.childCount) {
            val childDomain = traverse(node.getChildAt(c), usernames, passwords)
            if (discoveredDomain == null && childDomain != null) {
                discoveredDomain = childDomain
            }
        }
        return discoveredDomain
    }

    private fun isPasswordInputType(inputType: Int): Boolean {
        val variation = inputType and InputType.TYPE_MASK_VARIATION
        val cls = inputType and InputType.TYPE_MASK_CLASS
        return cls == InputType.TYPE_CLASS_TEXT && (
            variation == InputType.TYPE_TEXT_VARIATION_PASSWORD ||
                variation == InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD ||
                variation == InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
            )
    }
}

class KloakAutofillService : AutofillService() {
    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onFillRequest(
        request: FillRequest,
        cancellationSignal: CancellationSignal,
        callback: FillCallback
    ) {
        val structure = request.fillContexts.lastOrNull()?.structure
        if (structure == null) {
            callback.onSuccess(null)
            return
        }

        val parsed = AssistStructureParser.parse(structure)
        if (parsed.allTargetIds.isEmpty()) {
            callback.onSuccess(null)
            return
        }

        val repo = MobileVaultRepository.getInstance(applicationContext)
        val state = repo.state.value

        val responseBuilder = FillResponse.Builder()
        if (!state.isUnlocked) {
            val authIntent = Intent(this, AutofillAuthActivity::class.java).apply {
                putExtra(AutofillAuthActivity.EXTRA_DOMAIN, parsed.webDomain)
                putExtra(AutofillAuthActivity.EXTRA_PACKAGE, parsed.appPackage)
                putParcelableArrayListExtra(AutofillAuthActivity.EXTRA_USER_IDS, ArrayList(parsed.usernameIds))
                putParcelableArrayListExtra(AutofillAuthActivity.EXTRA_PASS_IDS, ArrayList(parsed.passwordIds))
            }
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_MUTABLE
            val pendingIntent = PendingIntent.getActivity(this, 1001, authIntent, flags)
            val authPresentation = RemoteViews(packageName, R.layout.autofill_dataset_row).apply {
                setTextViewText(R.id.autofill_title, "Unlock Kloak Vault")
                setTextViewText(R.id.autofill_subtitle, "Tap to unlock with Biometrics or Master Password")
            }
            responseBuilder.setAuthentication(
                parsed.allTargetIds.toTypedArray(),
                pendingIntent.intentSender,
                authPresentation
            )
            callback.onSuccess(responseBuilder.build())
            return
        }

        val ranked = DomainMatcher.rankForContext(parsed.webDomain, parsed.appPackage, state.items)
        val topSuggestions = ranked.filter { it.second > 0 }.ifEmpty { ranked.take(5) }.take(8)

        for ((item, _) in topSuggestions) {
            buildDataset(this, parsed, item)?.let { responseBuilder.addDataset(it) }
        }

        // Support OS Save Password prompt on login/signup forms
        if (parsed.passwordIds.isNotEmpty()) {
            val saveType = SaveInfo.SAVE_DATA_TYPE_USERNAME or SaveInfo.SAVE_DATA_TYPE_PASSWORD
            val saveBuilder = SaveInfo.Builder(saveType, parsed.passwordIds.toTypedArray())
            if (parsed.usernameIds.isNotEmpty()) {
                saveBuilder.setOptionalIds(parsed.usernameIds.toTypedArray())
            }
            responseBuilder.setSaveInfo(saveBuilder.build())
        }

        if (topSuggestions.isEmpty() && parsed.passwordIds.isEmpty()) {
            callback.onSuccess(null)
        } else {
            callback.onSuccess(responseBuilder.build())
        }
    }

    override fun onSaveRequest(request: SaveRequest, callback: SaveCallback) {
        val structure = request.fillContexts.lastOrNull()?.structure
        if (structure == null) {
            callback.onFailure("No form data")
            return
        }

        val repo = MobileVaultRepository.getInstance(applicationContext)
        if (!repo.state.value.isUnlocked) {
            callback.onFailure("Unlock Kloak first to save new credentials")
            return
        }

        var capturedUser: String? = null
        var capturedPass: String? = null
        var webDomain: String? = null
        val pkgName = structure.activityComponent?.packageName

        for (w in 0 until structure.windowNodeCount) {
            val root = structure.getWindowNodeAt(w).rootViewNode
            extractSubmittedValues(root) { kind, text, domain ->
                if (webDomain == null && !domain.isNullOrBlank()) webDomain = domain
                if (kind == "pass" && !text.isNullOrBlank()) capturedPass = text
                if (kind == "user" && !text.isNullOrBlank()) capturedUser = text
            }
        }

        if (!capturedPass.isNullOrBlank()) {
            val title = webDomain ?: pkgName?.substringAfterLast(".")?.replaceFirstChar { it.uppercase() } ?: "Saved Account"
            val url = webDomain?.let { if (it.contains("://")) it else "https://$it" }
            repo.upsertCapturedCredential(title, capturedUser, capturedPass, url)
            serviceScope.launch {
                LanSyncClient.getInstance(applicationContext).syncNow()
            }
            callback.onSuccess()
        } else {
            callback.onFailure("No password captured")
        }
    }

    private fun extractSubmittedValues(
        node: AssistStructure.ViewNode,
        onFound: (kind: String, value: String?, domain: String?) -> Unit
    ) {
        val domain = node.webDomain
        val hints = node.autofillHints?.map { it.lowercase() }.orEmpty()
        val valueText = node.autofillValue?.takeIf { it.isText }?.textValue?.toString()
            ?: node.text?.toString()
        val idEntry = node.idEntry?.lowercase().orEmpty()
        val cls = node.inputType and InputType.TYPE_MASK_CLASS
        val variation = node.inputType and InputType.TYPE_MASK_VARIATION
        val isPassword = cls == InputType.TYPE_CLASS_TEXT && (
            variation == InputType.TYPE_TEXT_VARIATION_PASSWORD ||
                variation == InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD ||
                variation == InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD
            )

        if (!valueText.isNullOrBlank()) {
            when {
                isPassword || hints.any { it.contains("password") } || idEntry.contains("password") ->
                    onFound("pass", valueText, domain)
                hints.any { it.contains("user") || it.contains("email") } || idEntry.contains("user") || idEntry.contains("email") ->
                    onFound("user", valueText, domain)
            }
        } else if (!domain.isNullOrBlank()) {
            onFound("meta", null, domain)
        }

        for (i in 0 until node.childCount) {
            extractSubmittedValues(node.getChildAt(i), onFound)
        }
    }

    companion object {
        fun buildDataset(context: Context, parsed: ParsedFormFields, item: VaultItem): Dataset? {
            val builder = Dataset.Builder()
            var hasField = false
            val presentation = RemoteViews(context.packageName, R.layout.autofill_dataset_row).apply {
                setTextViewText(R.id.autofill_title, item.title)
                val totpBadge = if (!item.totpSecret.isNullOrBlank()) " • 2FA" else ""
                setTextViewText(R.id.autofill_subtitle, (item.username ?: item.urls.firstOrNull().orEmpty()) + totpBadge)
            }

            val username = item.username.orEmpty()
            val password = item.password.orEmpty()

            for (id in parsed.usernameIds) {
                if (username.isNotEmpty()) {
                    builder.setValue(id, AutofillValue.forText(username), presentation)
                    hasField = true
                }
            }
            for (id in parsed.passwordIds) {
                if (password.isNotEmpty()) {
                    builder.setValue(id, AutofillValue.forText(password), presentation)
                    hasField = true
                }
            }
            if (!hasField) return null

            // Opportunistically copy live TOTP code to clipboard for matched 2FA accounts
            if (!item.totpSecret.isNullOrBlank()) {
                TotpEngine.generate(item.totpSecret)?.let { res ->
                    val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
                    cm?.setPrimaryClip(ClipData.newPlainText("Kloak 2FA Code", res.token))
                }
            }
            return builder.build()
        }
    }
}
