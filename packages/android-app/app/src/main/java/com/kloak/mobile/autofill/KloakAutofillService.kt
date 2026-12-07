package com.kloak.mobile.autofill

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.app.assist.AssistStructure
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import android.os.Build
import android.os.CancellationSignal
import android.service.autofill.*
import android.text.InputType
import android.view.autofill.AutofillId
import android.view.autofill.AutofillValue
import android.widget.RemoteViews
import androidx.annotation.RequiresApi
import androidx.autofill.inline.UiVersions
import androidx.autofill.inline.v1.InlineSuggestionUi
import com.kloak.mobile.R
import com.kloak.mobile.crypto.TotpEngine
import com.kloak.mobile.data.MobileVaultRepository
import com.kloak.mobile.models.VaultItem
import com.kloak.mobile.sync.LanSyncClient
import com.kloak.mobile.ui.MainActivity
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

        val inlineReq = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            request.inlineSuggestionsRequest
        } else null
        val inlineSpecs = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            inlineReq?.inlinePresentationSpecs.orEmpty()
        } else emptyList()
        val maxInlineCount = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            inlineReq?.maxSuggestionCount ?: 0
        } else 0

        val attributionPendingIntent = PendingIntent.getActivity(
            this,
            2001,
            Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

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
                setTextViewText(R.id.autofill_title, "Unlock Kloak")
                setTextViewText(R.id.autofill_subtitle, "Tap to unlock with Biometrics or Password")
            }

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && inlineSpecs.isNotEmpty() && maxInlineCount > 0) {
                val inlineAuth = buildInlinePresentation(
                    context = this,
                    spec = inlineSpecs[0],
                    attribution = attributionPendingIntent,
                    title = "Unlock Kloak",
                    subtitle = "Biometrics / Password"
                )
                setResponseAuth(responseBuilder, parsed.allTargetIds.toTypedArray(), pendingIntent, authPresentation, inlineAuth)
            } else {
                @Suppress("DEPRECATION")
                responseBuilder.setAuthentication(
                    parsed.allTargetIds.toTypedArray(),
                    pendingIntent.intentSender,
                    authPresentation
                )
            }
            callback.onSuccess(responseBuilder.build())
            return
        }

        val ranked = DomainMatcher.rankForContext(parsed.webDomain, parsed.appPackage, state.items)
        val matched = ranked.filter { it.second > 0 }.ifEmpty { ranked.take(5) }
        val limit = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && maxInlineCount > 0) {
            minOf(matched.size, maxInlineCount, 8)
        } else {
            minOf(matched.size, 8)
        }
        val topSuggestions = matched.take(limit)

        topSuggestions.forEachIndexed { idx, (item, _) ->
            val inlinePresentation = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && inlineSpecs.isNotEmpty()) {
                val spec = inlineSpecs[minOf(idx, inlineSpecs.lastIndex)]
                buildInlinePresentationForItem(this, spec, attributionPendingIntent, item)
            } else null

            buildDataset(this, parsed, item, inlinePresentation)?.let {
                responseBuilder.addDataset(it)
            }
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

    @RequiresApi(Build.VERSION_CODES.R)
    private fun setResponseAuth(
        builder: FillResponse.Builder,
        ids: Array<AutofillId>,
        pendingIntent: PendingIntent,
        menuPresentation: RemoteViews,
        inlinePresentation: InlinePresentation?
    ) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val presBuilder = Presentations.Builder().setMenuPresentation(menuPresentation)
            if (inlinePresentation != null) {
                presBuilder.setInlinePresentation(inlinePresentation)
            }
            builder.setAuthentication(ids, pendingIntent.intentSender, presBuilder.build())
        } else {
            @Suppress("DEPRECATION")
            builder.setAuthentication(ids, pendingIntent.intentSender, menuPresentation, inlinePresentation)
        }
    }

    companion object {
        @SuppressLint("RestrictedApi")
        @RequiresApi(Build.VERSION_CODES.R)
        fun buildInlinePresentationForItem(
            context: Context,
            spec: android.widget.inline.InlinePresentationSpec,
            attribution: PendingIntent,
            item: VaultItem
        ): InlinePresentation? {
            val totp = item.totpSecret?.takeIf { it.isNotBlank() }?.let { TotpEngine.generate(it)?.token }
            val userPart = item.username ?: item.urls.firstOrNull().orEmpty()
            val subtitle = if (totp != null) {
                if (userPart.isNotEmpty()) "$userPart • 2FA $totp" else "2FA $totp"
            } else {
                userPart
            }
            return buildInlinePresentation(
                context = context,
                spec = spec,
                attribution = attribution,
                title = item.title,
                subtitle = subtitle
            )
        }

        @SuppressLint("RestrictedApi")
        @RequiresApi(Build.VERSION_CODES.R)
        fun buildInlinePresentation(
            context: Context,
            spec: android.widget.inline.InlinePresentationSpec,
            attribution: PendingIntent,
            title: String,
            subtitle: String? = null
        ): InlinePresentation? {
            val supportedVersions = spec.style.let { UiVersions.getVersions(it) }
            if (!supportedVersions.contains(UiVersions.INLINE_UI_VERSION_1)) {
                return null
            }
            val contentBuilder = InlineSuggestionUi.newContentBuilder(attribution)
                .setTitle(title)
                .setContentDescription(if (subtitle.isNullOrBlank()) title else "$title $subtitle")
                .setStartIcon(Icon.createWithResource(context, R.drawable.ic_kloak_shield))
            if (!subtitle.isNullOrBlank()) {
                contentBuilder.setSubtitle(subtitle)
            }
            return InlinePresentation(contentBuilder.build().slice, spec, false)
        }

        fun buildDataset(
            context: Context,
            parsed: ParsedFormFields,
            item: VaultItem,
            inlinePresentation: InlinePresentation? = null,
            copyTotpNow: Boolean = false
        ): Dataset? {
            val totpToken = item.totpSecret?.takeIf { it.isNotBlank() }?.let { TotpEngine.generate(it)?.token }
            val subtitleText = buildString {
                append(item.username ?: item.urls.firstOrNull().orEmpty())
                if (totpToken != null) {
                    if (isNotEmpty()) append(" • ")
                    append("2FA $totpToken")
                }
            }

            val menuPresentation = RemoteViews(context.packageName, R.layout.autofill_dataset_row).apply {
                setTextViewText(R.id.autofill_title, item.title)
                setTextViewText(R.id.autofill_subtitle, subtitleText)
            }

            val username = item.username.orEmpty()
            val password = item.password.orEmpty()

            val dataset = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                val presBuilder = Presentations.Builder().setMenuPresentation(menuPresentation)
                if (inlinePresentation != null) {
                    presBuilder.setInlinePresentation(inlinePresentation)
                }
                val presentations = presBuilder.build()
                val builder = Dataset.Builder(presentations)
                var hasField = false
                for (id in parsed.usernameIds) {
                    if (username.isNotEmpty()) {
                        builder.setField(id, Field.Builder().setValue(AutofillValue.forText(username)).build())
                        hasField = true
                    }
                }
                for (id in parsed.passwordIds) {
                    if (password.isNotEmpty()) {
                        builder.setField(id, Field.Builder().setValue(AutofillValue.forText(password)).build())
                        hasField = true
                    }
                }
                if (!hasField) return null
                builder.build()
            } else {
                @Suppress("DEPRECATION")
                val builder = Dataset.Builder()
                @Suppress("DEPRECATION")
                var hasField = false
                for (id in parsed.usernameIds) {
                    if (username.isNotEmpty()) {
                        @Suppress("DEPRECATION")
                        builder.setValue(id, AutofillValue.forText(username), menuPresentation)
                        hasField = true
                    }
                }
                for (id in parsed.passwordIds) {
                    if (password.isNotEmpty()) {
                        @Suppress("DEPRECATION")
                        builder.setValue(id, AutofillValue.forText(password), menuPresentation)
                        hasField = true
                    }
                }
                if (!hasField) return null
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && inlinePresentation != null) {
                    @Suppress("DEPRECATION")
                    builder.setInlinePresentation(inlinePresentation)
                }
                builder.build()
            }

            if (copyTotpNow && totpToken != null) {
                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
                cm?.setPrimaryClip(ClipData.newPlainText("Kloak 2FA Code", totpToken))
            }
            return dataset
        }
    }
}
