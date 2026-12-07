package com.kloak.mobile.autofill

import com.kloak.mobile.models.VaultItem
import java.net.URI

object DomainMatcher {
    private val multiPartTlds = setOf(
        "co.uk", "com.au", "co.jp", "co.nz", "co.za", "com.br", "com.mx",
        "com.ar", "com.sg", "co.in", "net.au", "org.uk", "gov.uk", "edu.au", "ac.uk"
    )

    private val ecosystems = listOf(
        setOf("google.com", "youtube.com", "gmail.com", "googlemail.com", "android.com", "google.co.in", "google.co.uk"),
        setOf("microsoft.com", "live.com", "outlook.com", "office.com", "microsoftonline.com", "xbox.com"),
        setOf("apple.com", "icloud.com", "me.com"),
        setOf("facebook.com", "fb.com", "instagram.com", "threads.net", "whatsapp.com"),
        setOf("twitter.com", "x.com"),
        setOf("amazon.com", "amazon.in", "amazon.co.uk", "aws.amazon.com")
    )

    fun extractHost(urlOrHost: String?): String? {
        val raw = urlOrHost?.trim().orEmpty()
        if (raw.isEmpty()) return null
        val candidate = if (raw.contains("://")) raw else "https://$raw"
        val host = runCatching { URI(candidate).host?.lowercase() }.getOrNull()
        return host?.split(":")?.firstOrNull()?.takeIf { it.isNotEmpty() }
            ?: raw.lowercase().split("/").firstOrNull()?.split(":")?.firstOrNull()?.takeIf { it.isNotEmpty() }
    }

    fun registrableDomain(urlOrHost: String?): String? {
        val h = extractHost(urlOrHost) ?: return null
        val parts = h.split(".").filter { it.isNotEmpty() }
        if (parts.size < 2) return h
        val lastTwo = parts.takeLast(2).joinToString(".")
        return if (parts.size >= 3 && multiPartTlds.contains(lastTwo)) {
            parts.takeLast(3).joinToString(".")
        } else {
            lastTwo
        }
    }

    fun scoreMatch(targetDomain: String?, appPackage: String?, item: VaultItem): Int {
        if (item.trashed) return 0
        if (item.type != "login" && item.type != "email_alias") return 0

        val tHost = extractHost(targetDomain)
        val tRd = registrableDomain(tHost)
        val pkgLower = appPackage?.lowercase().orEmpty()

        var best = 0
        for (url in item.urls) {
            val iHost = extractHost(url) ?: continue
            if (tHost != null && iHost == tHost) {
                best = maxOf(best, 100)
                continue
            }
            val iRd = registrableDomain(iHost)
            if (tRd != null && iRd != null && iRd == tRd) {
                best = maxOf(best, 85)
                continue
            }
            if (tRd != null && iRd != null) {
                if (ecosystems.any { it.contains(tRd) && it.contains(iRd) }) {
                    best = maxOf(best, 78)
                    continue
                }
            }
            // Match Android reverse-domain package IDs (e.g. com.github.android -> github.com)
            if (iRd != null) {
                val brand = iRd.substringBefore(".")
                if (brand.length >= 3 && pkgLower.contains(brand)) {
                    best = maxOf(best, 74)
                }
            }
        }

        if (best == 0 && !pkgLower.isEmpty()) {
            val titleToken = item.title.lowercase().replace(Regex("[^a-z0-9]"), "")
            if (titleToken.length >= 3 && pkgLower.contains(titleToken)) {
                best = 65
            }
        }

        if (best > 0 && item.favorite) {
            best += 15
        }
        return best
    }

    fun rankForContext(targetDomain: String?, appPackage: String?, items: List<VaultItem>): List<Pair<VaultItem, Int>> {
        return items
            .filter { !it.trashed && (!it.username.isNullOrEmpty() || !it.password.isNullOrEmpty()) }
            .map { it to scoreMatch(targetDomain, appPackage, it) }
            .sortedWith(
                compareByDescending<Pair<VaultItem, Int>> { it.second }
                    .thenByDescending { it.first.favorite }
                    .thenBy { it.first.title.lowercase() }
            )
    }
}
