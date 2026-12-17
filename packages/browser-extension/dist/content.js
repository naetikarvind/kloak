"use strict";
(() => {
  // src/service-domain-service.ts
  var KNOWN_SERVICES = [
    // ── Tech Giants & Core Ecosystems ──
    {
      id: "google",
      displayName: "Google",
      category: "cloud",
      primaryUrl: "https://accounts.google.com",
      primaryDomain: "accounts.google.com",
      domains: [
        "accounts.google.com",
        "google.com",
        "gmail.com",
        "drive.google.com",
        "docs.google.com",
        "sheets.google.com",
        "slides.google.com",
        "calendar.google.com",
        "meet.google.com",
        "photos.google.com",
        "cloud.google.com",
        "console.cloud.google.com"
      ],
      aliases: ["gmail", "googlemail", "gsuite", "google workspace", "google account"]
    },
    {
      id: "microsoft",
      displayName: "Microsoft",
      category: "cloud",
      primaryUrl: "https://login.microsoftonline.com",
      primaryDomain: "login.microsoftonline.com",
      domains: [
        "login.microsoftonline.com",
        "microsoft.com",
        "account.live.com",
        "outlook.com",
        "office.com",
        "office365.com",
        "onedrive.live.com",
        "teams.microsoft.com",
        "portal.azure.com",
        "azure.com",
        "live.com",
        "hotmail.com",
        "msn.com",
        "bing.com"
      ],
      aliases: ["outlook", "hotmail", "office", "office365", "o365", "azure", "live", "msn", "teams"]
    },
    {
      id: "apple",
      displayName: "Apple",
      category: "cloud",
      primaryUrl: "https://appleid.apple.com",
      primaryDomain: "appleid.apple.com",
      domains: [
        "appleid.apple.com",
        "icloud.com",
        "apple.com",
        "developer.apple.com",
        "music.apple.com",
        "tv.apple.com"
      ],
      aliases: ["icloud", "apple id", "appleid", "itunes", "apple developer"]
    },
    {
      id: "amazon",
      displayName: "Amazon",
      category: "entertainment",
      primaryUrl: "https://amazon.com",
      primaryDomain: "amazon.com",
      domains: [
        "amazon.com",
        "primevideo.com",
        "audible.com",
        "kindle.com"
      ],
      aliases: ["prime video", "primevideo", "audible"]
    },
    {
      id: "aws",
      displayName: "AWS",
      category: "cloud",
      primaryUrl: "https://console.aws.amazon.com",
      primaryDomain: "console.aws.amazon.com",
      domains: [
        "console.aws.amazon.com",
        "aws.amazon.com",
        "signin.aws.amazon.com"
      ],
      aliases: ["amazon web services", "aws console", "amazon aws"]
    },
    {
      id: "youtube",
      displayName: "YouTube",
      category: "entertainment",
      primaryUrl: "https://youtube.com",
      primaryDomain: "youtube.com",
      domains: [
        "youtube.com",
        "music.youtube.com",
        "studio.youtube.com",
        "youtu.be"
      ],
      aliases: ["yt", "youtube music", "yt music"]
    },
    {
      id: "meta",
      displayName: "Meta (Facebook)",
      category: "social",
      primaryUrl: "https://facebook.com",
      primaryDomain: "facebook.com",
      domains: [
        "facebook.com",
        "fb.com",
        "meta.com",
        "messenger.com"
      ],
      aliases: ["facebook", "fb", "messenger"]
    },
    {
      id: "instagram",
      displayName: "Instagram",
      category: "social",
      primaryUrl: "https://instagram.com",
      primaryDomain: "instagram.com",
      domains: [
        "instagram.com",
        "threads.net"
      ],
      aliases: ["insta", "ig", "threads"]
    },
    {
      id: "whatsapp",
      displayName: "WhatsApp",
      category: "social",
      primaryUrl: "https://web.whatsapp.com",
      primaryDomain: "web.whatsapp.com",
      domains: [
        "web.whatsapp.com",
        "whatsapp.com"
      ],
      aliases: ["wa", "whatsapp web"]
    },
    {
      id: "twitter",
      displayName: "X (Twitter)",
      category: "social",
      primaryUrl: "https://x.com",
      primaryDomain: "x.com",
      domains: ["x.com", "twitter.com"],
      aliases: ["x", "twitter", "tweetdeck"]
    },
    // ── Developer Platforms & DevOps ──
    {
      id: "github",
      displayName: "GitHub",
      category: "developer",
      primaryUrl: "https://github.com",
      primaryDomain: "github.com",
      domains: ["github.com", "gist.github.com", "github.dev", "copilot.github.com"],
      aliases: ["gh", "copilot", "gist"]
    },
    {
      id: "gitlab",
      displayName: "GitLab",
      category: "developer",
      primaryUrl: "https://gitlab.com",
      primaryDomain: "gitlab.com",
      domains: ["gitlab.com"],
      aliases: []
    },
    {
      id: "bitbucket",
      displayName: "Bitbucket",
      category: "developer",
      primaryUrl: "https://bitbucket.org",
      primaryDomain: "bitbucket.org",
      domains: ["bitbucket.org"],
      aliases: []
    },
    {
      id: "atlassian",
      displayName: "Atlassian",
      category: "productivity",
      primaryUrl: "https://id.atlassian.com",
      primaryDomain: "id.atlassian.com",
      domains: [
        "id.atlassian.com",
        "atlassian.com",
        "jira.atlassian.com",
        "confluence.atlassian.com",
        "trello.com",
        "bitbucket.org"
      ],
      aliases: ["jira", "confluence", "trello"]
    },
    {
      id: "vercel",
      displayName: "Vercel",
      category: "developer",
      primaryUrl: "https://vercel.com",
      primaryDomain: "vercel.com",
      domains: ["vercel.com", "vercel.app"],
      aliases: ["zeit"]
    },
    {
      id: "supabase",
      displayName: "Supabase",
      category: "developer",
      primaryUrl: "https://supabase.com",
      primaryDomain: "supabase.com",
      domains: ["supabase.com", "app.supabase.com"],
      aliases: []
    },
    {
      id: "cloudflare",
      displayName: "Cloudflare",
      category: "cloud",
      primaryUrl: "https://dash.cloudflare.com",
      primaryDomain: "dash.cloudflare.com",
      domains: ["dash.cloudflare.com", "cloudflare.com"],
      aliases: ["cf"]
    },
    {
      id: "docker",
      displayName: "Docker",
      category: "developer",
      primaryUrl: "https://hub.docker.com",
      primaryDomain: "hub.docker.com",
      domains: ["hub.docker.com", "docker.com"],
      aliases: ["docker hub"]
    },
    {
      id: "digitalocean",
      displayName: "DigitalOcean",
      category: "cloud",
      primaryUrl: "https://cloud.digitalocean.com",
      primaryDomain: "cloud.digitalocean.com",
      domains: ["cloud.digitalocean.com", "digitalocean.com"],
      aliases: ["do"]
    },
    {
      id: "heroku",
      displayName: "Heroku",
      category: "cloud",
      primaryUrl: "https://dashboard.heroku.com",
      primaryDomain: "dashboard.heroku.com",
      domains: ["dashboard.heroku.com", "heroku.com"],
      aliases: []
    },
    {
      id: "tailscale",
      displayName: "Tailscale",
      category: "tools",
      primaryUrl: "https://login.tailscale.com",
      primaryDomain: "login.tailscale.com",
      domains: ["login.tailscale.com", "tailscale.com"],
      aliases: []
    },
    {
      id: "netlify",
      displayName: "Netlify",
      category: "developer",
      primaryUrl: "https://app.netlify.com",
      primaryDomain: "app.netlify.com",
      domains: ["app.netlify.com", "netlify.com"],
      aliases: []
    },
    {
      id: "railway",
      displayName: "Railway",
      category: "developer",
      primaryUrl: "https://railway.app",
      primaryDomain: "railway.app",
      domains: ["railway.app"],
      aliases: []
    },
    {
      id: "render",
      displayName: "Render",
      category: "developer",
      primaryUrl: "https://dashboard.render.com",
      primaryDomain: "dashboard.render.com",
      domains: ["dashboard.render.com", "render.com"],
      aliases: []
    },
    {
      id: "cursor",
      displayName: "Cursor",
      category: "developer",
      primaryUrl: "https://cursor.com",
      primaryDomain: "cursor.com",
      domains: ["cursor.com"],
      aliases: ["cursor ai"]
    },
    {
      id: "linear",
      displayName: "Linear",
      category: "productivity",
      primaryUrl: "https://linear.app",
      primaryDomain: "linear.app",
      domains: ["linear.app"],
      aliases: []
    },
    {
      id: "npm",
      displayName: "npm",
      category: "developer",
      primaryUrl: "https://npmjs.com",
      primaryDomain: "npmjs.com",
      domains: ["npmjs.com"],
      aliases: ["node package manager"]
    },
    {
      id: "postman",
      displayName: "Postman",
      category: "developer",
      primaryUrl: "https://identity.getpostman.com",
      primaryDomain: "identity.getpostman.com",
      domains: ["identity.getpostman.com", "postman.com", "web.postman.co"],
      aliases: []
    },
    {
      id: "sentry",
      displayName: "Sentry",
      category: "developer",
      primaryUrl: "https://sentry.io",
      primaryDomain: "sentry.io",
      domains: ["sentry.io"],
      aliases: []
    },
    {
      id: "datadog",
      displayName: "Datadog",
      category: "developer",
      primaryUrl: "https://app.datadoghq.com",
      primaryDomain: "app.datadoghq.com",
      domains: ["app.datadoghq.com", "datadoghq.com"],
      aliases: []
    },
    // ── AI & Machine Learning ──
    {
      id: "openai",
      displayName: "OpenAI (ChatGPT)",
      category: "ai",
      primaryUrl: "https://chatgpt.com",
      primaryDomain: "chatgpt.com",
      domains: ["chatgpt.com", "platform.openai.com", "openai.com"],
      aliases: ["chatgpt", "gpt", "dall-e", "openai api"]
    },
    {
      id: "anthropic",
      displayName: "Anthropic (Claude)",
      category: "ai",
      primaryUrl: "https://claude.ai",
      primaryDomain: "claude.ai",
      domains: ["claude.ai", "anthropic.com", "console.anthropic.com"],
      aliases: ["claude", "claude ai", "anthropic api"]
    },
    {
      id: "gemini",
      displayName: "Google Gemini",
      category: "ai",
      primaryUrl: "https://gemini.google.com",
      primaryDomain: "gemini.google.com",
      domains: ["gemini.google.com", "deepmind.google", "ai.google.dev"],
      aliases: ["google gemini", "bard", "deepmind"]
    },
    {
      id: "perplexity",
      displayName: "Perplexity AI",
      category: "ai",
      primaryUrl: "https://perplexity.ai",
      primaryDomain: "perplexity.ai",
      domains: ["perplexity.ai"],
      aliases: ["perplexity"]
    },
    {
      id: "huggingface",
      displayName: "Hugging Face",
      category: "ai",
      primaryUrl: "https://huggingface.co",
      primaryDomain: "huggingface.co",
      domains: ["huggingface.co"],
      aliases: ["hf"]
    },
    {
      id: "midjourney",
      displayName: "Midjourney",
      category: "ai",
      primaryUrl: "https://midjourney.com",
      primaryDomain: "midjourney.com",
      domains: ["midjourney.com"],
      aliases: []
    },
    {
      id: "replicate",
      displayName: "Replicate",
      category: "ai",
      primaryUrl: "https://replicate.com",
      primaryDomain: "replicate.com",
      domains: ["replicate.com"],
      aliases: []
    },
    // ── Privacy & Security ──
    {
      id: "proton",
      displayName: "Proton",
      category: "tools",
      primaryUrl: "https://account.proton.me",
      primaryDomain: "account.proton.me",
      domains: [
        "account.proton.me",
        "proton.me",
        "protonmail.com",
        "protonvpn.com",
        "pass.proton.me",
        "drive.proton.me"
      ],
      aliases: ["protonmail", "proton mail", "proton vpn", "proton pass"]
    },
    {
      id: "kloak",
      displayName: "Kloak",
      category: "tools",
      primaryUrl: "https://naetikarvind.github.io/kloak/",
      primaryDomain: "naetikarvind.github.io",
      domains: ["naetikarvind.github.io", "kloak.app"],
      aliases: ["kloak password manager"]
    },
    {
      id: "bitwarden",
      displayName: "Bitwarden",
      category: "tools",
      primaryUrl: "https://vault.bitwarden.com",
      primaryDomain: "vault.bitwarden.com",
      domains: ["vault.bitwarden.com", "bitwarden.com"],
      aliases: []
    },
    {
      id: "onepassword",
      displayName: "1Password",
      category: "tools",
      primaryUrl: "https://my.1password.com",
      primaryDomain: "my.1password.com",
      domains: ["my.1password.com", "1password.com"],
      aliases: ["1password"]
    },
    {
      id: "lastpass",
      displayName: "LastPass",
      category: "tools",
      primaryUrl: "https://lastpass.com",
      primaryDomain: "lastpass.com",
      domains: ["lastpass.com"],
      aliases: []
    },
    // ── Productivity & Collaboration ──
    {
      id: "notion",
      displayName: "Notion",
      category: "productivity",
      primaryUrl: "https://notion.so",
      primaryDomain: "notion.so",
      domains: ["notion.so", "notion.site"],
      aliases: []
    },
    {
      id: "figma",
      displayName: "Figma",
      category: "productivity",
      primaryUrl: "https://figma.com",
      primaryDomain: "figma.com",
      domains: ["figma.com"],
      aliases: ["figjam"]
    },
    {
      id: "canva",
      displayName: "Canva",
      category: "productivity",
      primaryUrl: "https://canva.com",
      primaryDomain: "canva.com",
      domains: ["canva.com"],
      aliases: []
    },
    {
      id: "slack",
      displayName: "Slack",
      category: "social",
      primaryUrl: "https://slack.com",
      primaryDomain: "slack.com",
      domains: ["slack.com", "app.slack.com"],
      aliases: []
    },
    {
      id: "discord",
      displayName: "Discord",
      category: "social",
      primaryUrl: "https://discord.com",
      primaryDomain: "discord.com",
      domains: ["discord.com", "discord.gg"],
      aliases: []
    },
    {
      id: "zoom",
      displayName: "Zoom",
      category: "productivity",
      primaryUrl: "https://zoom.us",
      primaryDomain: "zoom.us",
      domains: ["zoom.us", "us04web.zoom.us", "us02web.zoom.us"],
      aliases: ["zoom video"]
    },
    {
      id: "dropbox",
      displayName: "Dropbox",
      category: "productivity",
      primaryUrl: "https://dropbox.com",
      primaryDomain: "dropbox.com",
      domains: ["dropbox.com", "paper.dropbox.com"],
      aliases: []
    },
    {
      id: "box",
      displayName: "Box",
      category: "productivity",
      primaryUrl: "https://box.com",
      primaryDomain: "box.com",
      domains: ["box.com", "app.box.com"],
      aliases: []
    },
    {
      id: "miro",
      displayName: "Miro",
      category: "productivity",
      primaryUrl: "https://miro.com",
      primaryDomain: "miro.com",
      domains: ["miro.com", "realtimeboard.com"],
      aliases: []
    },
    {
      id: "airtable",
      displayName: "Airtable",
      category: "productivity",
      primaryUrl: "https://airtable.com",
      primaryDomain: "airtable.com",
      domains: ["airtable.com"],
      aliases: []
    },
    {
      id: "asana",
      displayName: "Asana",
      category: "productivity",
      primaryUrl: "https://app.asana.com",
      primaryDomain: "app.asana.com",
      domains: ["app.asana.com", "asana.com"],
      aliases: []
    },
    {
      id: "monday",
      displayName: "Monday.com",
      category: "productivity",
      primaryUrl: "https://monday.com",
      primaryDomain: "monday.com",
      domains: ["monday.com"],
      aliases: ["monday"]
    },
    {
      id: "clickup",
      displayName: "ClickUp",
      category: "productivity",
      primaryUrl: "https://app.clickup.com",
      primaryDomain: "app.clickup.com",
      domains: ["app.clickup.com", "clickup.com"],
      aliases: []
    },
    {
      id: "loom",
      displayName: "Loom",
      category: "productivity",
      primaryUrl: "https://loom.com",
      primaryDomain: "loom.com",
      domains: ["loom.com"],
      aliases: []
    },
    {
      id: "evernote",
      displayName: "Evernote",
      category: "productivity",
      primaryUrl: "https://evernote.com",
      primaryDomain: "evernote.com",
      domains: ["evernote.com"],
      aliases: []
    },
    {
      id: "adobe",
      displayName: "Adobe Creative Cloud",
      category: "productivity",
      primaryUrl: "https://account.adobe.com",
      primaryDomain: "account.adobe.com",
      domains: ["account.adobe.com", "adobe.com", "creativecloud.adobe.com", "behance.net"],
      aliases: ["adobe", "photoshop", "illustrator", "creative cloud", "behance"]
    },
    {
      id: "salesforce",
      displayName: "Salesforce",
      category: "productivity",
      primaryUrl: "https://login.salesforce.com",
      primaryDomain: "login.salesforce.com",
      domains: ["login.salesforce.com", "salesforce.com", "force.com"],
      aliases: []
    },
    // ── Social, Community & Content ──
    {
      id: "linkedin",
      displayName: "LinkedIn",
      category: "social",
      primaryUrl: "https://linkedin.com",
      primaryDomain: "linkedin.com",
      domains: ["linkedin.com", "learning.linkedin.com", "recruiter.linkedin.com"],
      aliases: []
    },
    {
      id: "reddit",
      displayName: "Reddit",
      category: "social",
      primaryUrl: "https://reddit.com",
      primaryDomain: "reddit.com",
      domains: ["reddit.com", "old.reddit.com"],
      aliases: []
    },
    {
      id: "pinterest",
      displayName: "Pinterest",
      category: "social",
      primaryUrl: "https://pinterest.com",
      primaryDomain: "pinterest.com",
      domains: ["pinterest.com"],
      aliases: []
    },
    {
      id: "tiktok",
      displayName: "TikTok",
      category: "social",
      primaryUrl: "https://tiktok.com",
      primaryDomain: "tiktok.com",
      domains: ["tiktok.com"],
      aliases: []
    },
    {
      id: "telegram",
      displayName: "Telegram",
      category: "social",
      primaryUrl: "https://web.telegram.org",
      primaryDomain: "web.telegram.org",
      domains: ["web.telegram.org", "telegram.org", "t.me"],
      aliases: ["tg"]
    },
    {
      id: "signal",
      displayName: "Signal",
      category: "social",
      primaryUrl: "https://signal.org",
      primaryDomain: "signal.org",
      domains: ["signal.org"],
      aliases: []
    },
    {
      id: "medium",
      displayName: "Medium",
      category: "social",
      primaryUrl: "https://medium.com",
      primaryDomain: "medium.com",
      domains: ["medium.com"],
      aliases: []
    },
    {
      id: "substack",
      displayName: "Substack",
      category: "social",
      primaryUrl: "https://substack.com",
      primaryDomain: "substack.com",
      domains: ["substack.com"],
      aliases: []
    },
    {
      id: "wordpress",
      displayName: "WordPress",
      category: "productivity",
      primaryUrl: "https://wordpress.com",
      primaryDomain: "wordpress.com",
      domains: ["wordpress.com", "wordpress.org"],
      aliases: ["wp"]
    },
    // ── Streaming & Entertainment ──
    {
      id: "netflix",
      displayName: "Netflix",
      category: "entertainment",
      primaryUrl: "https://netflix.com",
      primaryDomain: "netflix.com",
      domains: ["netflix.com"],
      aliases: []
    },
    {
      id: "spotify",
      displayName: "Spotify",
      category: "entertainment",
      primaryUrl: "https://accounts.spotify.com",
      primaryDomain: "accounts.spotify.com",
      domains: ["accounts.spotify.com", "open.spotify.com", "spotify.com"],
      aliases: []
    },
    {
      id: "hotstar",
      displayName: "Disney+ Hotstar",
      category: "entertainment",
      primaryUrl: "https://hotstar.com",
      primaryDomain: "hotstar.com",
      domains: ["hotstar.com", "disneyplus.com"],
      aliases: ["disney", "disney+", "disneyplus", "hotstar"]
    },
    {
      id: "hulu",
      displayName: "Hulu",
      category: "entertainment",
      primaryUrl: "https://hulu.com",
      primaryDomain: "hulu.com",
      domains: ["hulu.com"],
      aliases: []
    },
    {
      id: "max",
      displayName: "Max (HBO)",
      category: "entertainment",
      primaryUrl: "https://max.com",
      primaryDomain: "max.com",
      domains: ["max.com", "hbomax.com"],
      aliases: ["hbo", "hbomax"]
    },
    {
      id: "twitch",
      displayName: "Twitch",
      category: "entertainment",
      primaryUrl: "https://twitch.tv",
      primaryDomain: "twitch.tv",
      domains: ["twitch.tv"],
      aliases: []
    },
    {
      id: "bandlab",
      displayName: "BandLab",
      category: "entertainment",
      primaryUrl: "https://bandlab.com",
      primaryDomain: "bandlab.com",
      domains: ["bandlab.com"],
      aliases: []
    },
    // ── Gaming ──
    {
      id: "steam",
      displayName: "Steam",
      category: "entertainment",
      primaryUrl: "https://steampowered.com",
      primaryDomain: "steampowered.com",
      domains: ["steampowered.com", "steamcommunity.com"],
      aliases: ["valve", "steamcommunity"]
    },
    {
      id: "epicgames",
      displayName: "Epic Games",
      category: "entertainment",
      primaryUrl: "https://store.epicgames.com",
      primaryDomain: "store.epicgames.com",
      domains: ["store.epicgames.com", "epicgames.com", "unrealengine.com"],
      aliases: ["epic", "fortnite", "unreal"]
    },
    {
      id: "playstation",
      displayName: "PlayStation (Sony)",
      category: "entertainment",
      primaryUrl: "https://my.playstation.com",
      primaryDomain: "my.playstation.com",
      domains: ["my.playstation.com", "playstation.com", "sony.com"],
      aliases: ["psn", "sony"]
    },
    {
      id: "xbox",
      displayName: "Xbox",
      category: "entertainment",
      primaryUrl: "https://xbox.com",
      primaryDomain: "xbox.com",
      domains: ["xbox.com"],
      aliases: []
    },
    {
      id: "nintendo",
      displayName: "Nintendo",
      category: "entertainment",
      primaryUrl: "https://accounts.nintendo.com",
      primaryDomain: "accounts.nintendo.com",
      domains: ["accounts.nintendo.com", "nintendo.com"],
      aliases: []
    },
    {
      id: "roblox",
      displayName: "Roblox",
      category: "entertainment",
      primaryUrl: "https://roblox.com",
      primaryDomain: "roblox.com",
      domains: ["roblox.com"],
      aliases: []
    },
    // ── Finance, Payments & Crypto ──
    {
      id: "stripe",
      displayName: "Stripe",
      category: "finance",
      primaryUrl: "https://dashboard.stripe.com",
      primaryDomain: "dashboard.stripe.com",
      domains: ["dashboard.stripe.com", "stripe.com"],
      aliases: []
    },
    {
      id: "paypal",
      displayName: "PayPal",
      category: "finance",
      primaryUrl: "https://paypal.com",
      primaryDomain: "paypal.com",
      domains: ["paypal.com", "paypal.me"],
      aliases: []
    },
    {
      id: "coinbase",
      displayName: "Coinbase",
      category: "finance",
      primaryUrl: "https://coinbase.com",
      primaryDomain: "coinbase.com",
      domains: ["coinbase.com", "pro.coinbase.com"],
      aliases: []
    },
    {
      id: "binance",
      displayName: "Binance",
      category: "finance",
      primaryUrl: "https://binance.com",
      primaryDomain: "binance.com",
      domains: ["binance.com", "binance.us"],
      aliases: []
    },
    {
      id: "kraken",
      displayName: "Kraken",
      category: "finance",
      primaryUrl: "https://kraken.com",
      primaryDomain: "kraken.com",
      domains: ["kraken.com"],
      aliases: []
    },
    {
      id: "robinhood",
      displayName: "Robinhood",
      category: "finance",
      primaryUrl: "https://robinhood.com",
      primaryDomain: "robinhood.com",
      domains: ["robinhood.com"],
      aliases: []
    },
    {
      id: "wise",
      displayName: "Wise",
      category: "finance",
      primaryUrl: "https://wise.com",
      primaryDomain: "wise.com",
      domains: ["wise.com", "transferwise.com"],
      aliases: ["transferwise"]
    },
    {
      id: "revolut",
      displayName: "Revolut",
      category: "finance",
      primaryUrl: "https://revolut.com",
      primaryDomain: "revolut.com",
      domains: ["revolut.com", "app.revolut.com"],
      aliases: []
    },
    {
      id: "chase",
      displayName: "Chase Bank",
      category: "finance",
      primaryUrl: "https://chase.com",
      primaryDomain: "chase.com",
      domains: ["chase.com"],
      aliases: ["chase"]
    },
    {
      id: "bankofamerica",
      displayName: "Bank of America",
      category: "finance",
      primaryUrl: "https://bankofamerica.com",
      primaryDomain: "bankofamerica.com",
      domains: ["bankofamerica.com", "bofa.com"],
      aliases: ["bofa"]
    },
    {
      id: "wellsfargo",
      displayName: "Wells Fargo",
      category: "finance",
      primaryUrl: "https://wellsfargo.com",
      primaryDomain: "wellsfargo.com",
      domains: ["wellsfargo.com"],
      aliases: []
    },
    {
      id: "citi",
      displayName: "Citibank",
      category: "finance",
      primaryUrl: "https://citi.com",
      primaryDomain: "citi.com",
      domains: ["citi.com", "citibank.com"],
      aliases: ["citi"]
    },
    {
      id: "capitalone",
      displayName: "Capital One",
      category: "finance",
      primaryUrl: "https://capitalone.com",
      primaryDomain: "capitalone.com",
      domains: ["capitalone.com"],
      aliases: []
    },
    {
      id: "amex",
      displayName: "American Express",
      category: "finance",
      primaryUrl: "https://americanexpress.com",
      primaryDomain: "americanexpress.com",
      domains: ["americanexpress.com", "amex.com"],
      aliases: ["amex"]
    },
    // ── Commerce & Marketplaces ──
    {
      id: "shopify",
      displayName: "Shopify",
      category: "finance",
      primaryUrl: "https://admin.shopify.com",
      primaryDomain: "admin.shopify.com",
      domains: ["admin.shopify.com", "shopify.com", "myshopify.com"],
      aliases: []
    },
    {
      id: "ebay",
      displayName: "eBay",
      category: "finance",
      primaryUrl: "https://ebay.com",
      primaryDomain: "ebay.com",
      domains: ["ebay.com"],
      aliases: []
    },
    {
      id: "etsy",
      displayName: "Etsy",
      category: "finance",
      primaryUrl: "https://etsy.com",
      primaryDomain: "etsy.com",
      domains: ["etsy.com"],
      aliases: []
    },
    {
      id: "uber",
      displayName: "Uber",
      category: "tools",
      primaryUrl: "https://uber.com",
      primaryDomain: "uber.com",
      domains: ["uber.com", "m.uber.com", "ubereats.com"],
      aliases: ["uber eats"]
    },
    {
      id: "airbnb",
      displayName: "Airbnb",
      category: "tools",
      primaryUrl: "https://airbnb.com",
      primaryDomain: "airbnb.com",
      domains: ["airbnb.com"],
      aliases: []
    },
    {
      id: "booking",
      displayName: "Booking.com",
      category: "tools",
      primaryUrl: "https://booking.com",
      primaryDomain: "booking.com",
      domains: ["booking.com"],
      aliases: ["booking"]
    },
    // ── Browsers & Web Tools ──
    {
      id: "opera",
      displayName: "Opera",
      category: "tools",
      primaryUrl: "https://auth.opera.com",
      primaryDomain: "auth.opera.com",
      domains: ["auth.opera.com", "opera.com"],
      aliases: []
    },
    {
      id: "brave",
      displayName: "Brave",
      category: "tools",
      primaryUrl: "https://brave.com",
      primaryDomain: "brave.com",
      domains: ["brave.com", "search.brave.com"],
      aliases: []
    },
    {
      id: "firefox",
      displayName: "Firefox (Mozilla)",
      category: "tools",
      primaryUrl: "https://accounts.firefox.com",
      primaryDomain: "accounts.firefox.com",
      domains: ["accounts.firefox.com", "mozilla.org", "firefox.com"],
      aliases: ["mozilla"]
    },
    {
      id: "duckduckgo",
      displayName: "DuckDuckGo",
      category: "tools",
      primaryUrl: "https://duckduckgo.com",
      primaryDomain: "duckduckgo.com",
      domains: ["duckduckgo.com"],
      aliases: ["ddg"]
    }
  ];
  function normalizeServiceName(query) {
    return query.toLowerCase().replace(/\s*\([^)]*\)|\s*\[[^\]]*\]/g, "").replace(/[^\w\s.-]/g, "").replace(/\b(login|signin|sign in|account|portal|dashboard|auth|app|inc|llc|official)\b/g, "").trim().replace(/\s+/g, " ");
  }
  function extractCleanDomain(input) {
    let cleaned = input.toLowerCase().trim();
    cleaned = cleaned.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    const prefixes = [
      "www.",
      "app.",
      "mail.",
      "accounts.",
      "account.",
      "login.",
      "signin.",
      "auth.",
      "m.",
      "dashboard.",
      "portal.",
      "api.",
      "sso.",
      "my.",
      "web.",
      "id.",
      "secure.",
      "identity.",
      "admin."
    ];
    for (const p of prefixes) {
      if (cleaned.startsWith(p)) {
        cleaned = cleaned.slice(p.length);
        break;
      }
    }
    return cleaned;
  }
  function resolveServiceDomains(rawTitle) {
    if (!rawTitle) return null;
    const normalized = normalizeServiceName(rawTitle);
    if (!normalized || normalized.length < 2) return null;
    if (rawTitle.includes(".") || rawTitle.startsWith("http://") || rawTitle.startsWith("https://")) {
      const fromUrl = resolveServiceFromUrl(rawTitle);
      if (fromUrl) {
        const match = KNOWN_SERVICES.find((s) => s.id === fromUrl.serviceId);
        if (match) {
          return {
            serviceId: match.id,
            displayName: match.displayName,
            primaryUrl: match.primaryUrl,
            primaryDomain: match.primaryDomain,
            domains: match.domains,
            urls: match.domains.map((d) => `https://${d}`),
            matchType: "url_domain"
          };
        }
      }
      const cleanHost = rawTitle.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
      if (cleanHost.includes(".")) {
        return {
          serviceId: cleanHost.split(".")[0],
          displayName: cleanHost.split(".")[0].charAt(0).toUpperCase() + cleanHost.split(".")[0].slice(1),
          primaryUrl: `https://${cleanHost}`,
          primaryDomain: cleanHost,
          domains: [cleanHost],
          urls: [`https://${cleanHost}`],
          matchType: "url_domain"
        };
      }
    }
    for (const s of KNOWN_SERVICES) {
      if (s.id === normalized || s.displayName.toLowerCase() === normalized) {
        return buildInfo(s, "exact");
      }
      if (s.aliases && s.aliases.some((a) => a.toLowerCase() === normalized)) {
        return buildInfo(s, "alias");
      }
    }
    for (const s of KNOWN_SERVICES) {
      const sId = s.id.toLowerCase();
      const sName = s.displayName.toLowerCase();
      if (normalized.startsWith(sId + " ") || normalized.endsWith(" " + sId) || normalized.startsWith(sName + " ") || normalized.endsWith(" " + sName)) {
        return buildInfo(s, "prefix");
      }
      if (s.aliases) {
        for (const a of s.aliases) {
          const al = a.toLowerCase();
          if (normalized.startsWith(al + " ") || normalized.endsWith(" " + al)) {
            return buildInfo(s, "alias");
          }
        }
      }
    }
    if (normalized.length >= 3) {
      const prefixMatch = KNOWN_SERVICES.find((s) => {
        if (s.id.startsWith(normalized)) return true;
        if (s.displayName.toLowerCase().startsWith(normalized)) return true;
        if (s.aliases && s.aliases.some((a) => a.toLowerCase().startsWith(normalized))) return true;
        return false;
      });
      if (prefixMatch) {
        return buildInfo(prefixMatch, "prefix");
      }
    }
    if (!normalized.includes(" ") && normalized.length >= 3 && /^[a-z0-9-]+$/.test(normalized)) {
      const domain = `${normalized}.com`;
      return {
        serviceId: normalized,
        displayName: normalized.charAt(0).toUpperCase() + normalized.slice(1),
        primaryUrl: `https://${domain}`,
        primaryDomain: domain,
        domains: [domain],
        urls: [`https://${domain}`],
        matchType: "heuristic"
      };
    }
    return null;
  }
  function buildInfo(service, matchType) {
    return {
      serviceId: service.id,
      displayName: service.displayName,
      primaryUrl: service.primaryUrl,
      primaryDomain: service.primaryDomain,
      domains: service.domains,
      urls: service.domains.map((d) => `https://${d}`),
      matchType
    };
  }
  function resolveServiceFromUrl(urlOrHost) {
    if (!urlOrHost) return null;
    const raw = urlOrHost.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    const clean = extractCleanDomain(raw);
    for (const s of KNOWN_SERVICES) {
      if (s.domains.some((d) => d === raw)) {
        return {
          displayName: s.displayName,
          serviceId: s.id,
          domains: s.domains
        };
      }
    }
    for (const s of KNOWN_SERVICES) {
      if (s.domains.some((d) => raw.endsWith("." + d))) {
        return {
          displayName: s.displayName,
          serviceId: s.id,
          domains: s.domains
        };
      }
    }
    for (const s of KNOWN_SERVICES) {
      if (s.domains.some((d) => d === clean || clean.endsWith("." + d))) {
        return {
          displayName: s.displayName,
          serviceId: s.id,
          domains: s.domains
        };
      }
    }
    const namePart = clean.split(".")[0];
    if (namePart && namePart.length >= 2) {
      return {
        displayName: namePart.charAt(0).toUpperCase() + namePart.slice(1),
        serviceId: namePart,
        domains: [clean]
      };
    }
    return null;
  }

  // src/favicon-service.ts
  var PARENT_BRAND_MAP = {
    // ── Microsoft ecosystem ──
    "live.com": "microsoft.com",
    "account.live.com": "microsoft.com",
    "microsoftonline.com": "microsoft.com",
    "outlook.com": "microsoft.com",
    "outlook.live.com": "microsoft.com",
    "hotmail.com": "microsoft.com",
    "office.com": "microsoft.com",
    "office365.com": "microsoft.com",
    "onedrive.com": "microsoft.com",
    "onedrive.live.com": "microsoft.com",
    "sharepoint.com": "microsoft.com",
    "teams.microsoft.com": "microsoft.com",
    "azure.com": "microsoft.com",
    "portal.azure.com": "microsoft.com",
    "dev.azure.com": "microsoft.com",
    "visualstudio.com": "microsoft.com",
    "msn.com": "microsoft.com",
    "bing.com": "microsoft.com",
    "xbox.com": "xbox.com",
    "skype.com": "skype.com",
    // ── Google ecosystem ──
    "gmail.com": "google.com",
    "googlemail.com": "google.com",
    "google.co.in": "google.com",
    "google.co.uk": "google.com",
    "google.co.jp": "google.com",
    "accounts.google.com": "google.com",
    "myaccount.google.com": "google.com",
    "drive.google.com": "google.com",
    "docs.google.com": "google.com",
    "sheets.google.com": "google.com",
    "slides.google.com": "google.com",
    "meet.google.com": "google.com",
    "chat.google.com": "google.com",
    "calendar.google.com": "google.com",
    "photos.google.com": "google.com",
    "maps.google.com": "google.com",
    "translate.google.com": "google.com",
    "cloud.google.com": "google.com",
    "console.cloud.google.com": "google.com",
    "play.google.com": "google.com",
    "firebase.google.com": "google.com",
    "analytics.google.com": "google.com",
    "ads.google.com": "google.com",
    "gemini.google.com": "google.com",
    "colab.research.google.com": "google.com",
    "youtube.com": "youtube.com",
    // ── Apple ecosystem ──
    "icloud.com": "apple.com",
    "appleid.apple.com": "apple.com",
    "developer.apple.com": "apple.com",
    "music.apple.com": "apple.com",
    "tv.apple.com": "apple.com",
    "support.apple.com": "apple.com",
    // ── Meta ecosystem ──
    "facebook.com": "facebook.com",
    "fb.com": "facebook.com",
    "messenger.com": "facebook.com",
    "instagram.com": "instagram.com",
    "threads.net": "instagram.com",
    "whatsapp.com": "whatsapp.com",
    "oculus.com": "meta.com",
    // ── Amazon ecosystem ──
    "aws.amazon.com": "amazon.com",
    "console.aws.amazon.com": "amazon.com",
    "primevideo.com": "amazon.com",
    "kindle.com": "amazon.com",
    "audible.com": "audible.com",
    "twitch.tv": "twitch.tv",
    // ── GitHub / Microsoft Dev ──
    "gist.github.com": "github.com",
    "copilot.github.com": "github.com",
    "github.dev": "github.com",
    "npmjs.com": "npmjs.com",
    // ── Spotify ──
    "accounts.spotify.com": "spotify.com",
    "open.spotify.com": "spotify.com",
    "play.spotify.com": "spotify.com",
    // ── LinkedIn ──
    "learning.linkedin.com": "linkedin.com",
    "recruiter.linkedin.com": "linkedin.com",
    // ── Zoom ──
    "us04web.zoom.us": "zoom.us",
    "us02web.zoom.us": "zoom.us",
    "zoomgov.com": "zoom.us",
    // ── Atlassian ecosystem ──
    "bitbucket.org": "bitbucket.org",
    "trello.com": "trello.com",
    "jira.atlassian.com": "atlassian.com",
    "confluence.atlassian.com": "atlassian.com",
    "id.atlassian.com": "atlassian.com",
    // ── Salesforce ecosystem ──
    "salesforce.com": "salesforce.com",
    "force.com": "salesforce.com",
    "heroku.com": "heroku.com",
    // ── Adobe ecosystem ──
    "creativecloud.adobe.com": "adobe.com",
    "behance.net": "behance.net",
    // ── Proton ecosystem ──
    "protonmail.com": "proton.me",
    "protonvpn.com": "proton.me",
    "proton.me": "proton.me"
  };
  var BRAND_DICTIONARY = {
    github: "github.com",
    copilot: "github.com",
    cursor: "cursor.com",
    gemini: "gemini.google.com",
    "google gemini": "gemini.google.com",
    deepmind: "deepmind.google",
    proton: "proton.me",
    protonmail: "proton.me",
    "proton mail": "proton.me",
    google: "google.com",
    gmail: "google.com",
    "google workspace": "google.com",
    youtube: "youtube.com",
    hotstar: "hotstar.com",
    disney: "hotstar.com",
    "disney+": "hotstar.com",
    disneyplus: "hotstar.com",
    apple: "apple.com",
    icloud: "apple.com",
    "apple card": "apple.com",
    amazon: "amazon.com",
    aws: "aws.amazon.com",
    netflix: "netflix.com",
    spotify: "spotify.com",
    discord: "discord.com",
    slack: "slack.com",
    notion: "notion.so",
    figma: "figma.com",
    dropbox: "dropbox.com",
    openai: "openai.com",
    chatgpt: "openai.com",
    claude: "anthropic.com",
    anthropic: "anthropic.com",
    opera: "opera.com",
    brave: "brave.com",
    firefox: "firefox.com",
    huggingface: "huggingface.co",
    replicate: "replicate.com",
    midjourney: "midjourney.com",
    perplexity: "perplexity.ai",
    twitter: "x.com",
    x: "x.com",
    reddit: "reddit.com",
    linkedin: "linkedin.com",
    facebook: "facebook.com",
    meta: "meta.com",
    instagram: "instagram.com",
    gitlab: "gitlab.com",
    bitbucket: "bitbucket.org",
    atlassian: "atlassian.com",
    stripe: "stripe.com",
    paypal: "paypal.com",
    linear: "linear.app",
    vercel: "vercel.com",
    supabase: "supabase.com",
    tailscale: "tailscale.com",
    docker: "docker.com",
    cloudflare: "cloudflare.com",
    digitalocean: "digitalocean.com",
    heroku: "heroku.com",
    zoom: "zoom.us",
    uber: "uber.com",
    airbnb: "airbnb.com",
    pinterest: "pinterest.com",
    twitch: "twitch.tv",
    steam: "steampowered.com",
    roblox: "roblox.com",
    bandlab: "bandlab.com",
    microsoft: "microsoft.com",
    office: "microsoft.com"
  };
  var BRAND_GRADIENT_PALETTE = [
    ["#4238C9", "#7D3BEC"],
    // Indigo -> Violet
    ["#059669", "#10B981"],
    // Emerald -> Teal
    ["#0384C7", "#38BDF8"],
    // Ocean -> Sky
    ["#BF123D", "#F43F5E"],
    // Crimson -> Rose
    ["#D97706", "#F59E0B"],
    // Amber -> Tangerine
    ["#6E29D9", "#C026D3"],
    // Violet -> Fuchsia
    ["#0D9488", "#06B6D4"],
    // Teal -> Cyan
    ["#1D4ED8", "#6366F1"],
    // Royal -> Indigo
    ["#EA580C", "#FB923C"],
    // Orange -> Coral
    ["#DB2777", "#FB7185"],
    // Pink -> Rose
    ["#15803D", "#34D399"],
    // Forest -> Emerald
    ["#334155", "#64748B"]
    // Slate -> Zinc
  ];
  function cleanDomainHost(host) {
    let domain = host.toLowerCase().trim();
    const commonPrefixes = [
      "www.",
      "app.",
      "mail.",
      "accounts.",
      "account.",
      "login.",
      "signin.",
      "auth.",
      "m.",
      "dashboard.",
      "portal.",
      "api.",
      "sso.",
      "my.",
      "web.",
      "id.",
      "secure.",
      "identity.",
      "member.",
      "user.",
      "users.",
      "ide."
    ];
    for (const prefix of commonPrefixes) {
      if (domain.startsWith(prefix)) {
        domain = domain.slice(prefix.length);
        break;
      }
    }
    return domain;
  }
  function sanitizeTitle(title) {
    return title.replace(/\s*\([^)]*\)|\s*\[[^\]]*\]/g, "").trim();
  }
  function inferDomainFromTitle(title) {
    const clean = sanitizeTitle(title).toLowerCase();
    if (!clean) return null;
    const service = resolveServiceDomains(clean);
    if (service) return service.primaryDomain;
    if (BRAND_DICTIONARY[clean]) return BRAND_DICTIONARY[clean];
    for (const [brand, domain] of Object.entries(BRAND_DICTIONARY)) {
      if (clean === brand || clean.startsWith(brand + " ") || clean.endsWith(" " + brand)) {
        return domain;
      }
    }
    return null;
  }
  function resolveItemDomains(opts) {
    const domains = [];
    const add = (d) => {
      const trimmed = d.toLowerCase().trim();
      if (!trimmed || domains.includes(trimmed)) return;
      domains.push(trimmed);
    };
    const addWithBrandResolution = (rawDomain) => {
      const raw = rawDomain.toLowerCase().trim();
      const clean = cleanDomainHost(raw);
      if (PARENT_BRAND_MAP[raw]) add(PARENT_BRAND_MAP[raw]);
      if (PARENT_BRAND_MAP[clean]) add(PARENT_BRAND_MAP[clean]);
      add(clean);
      if (clean !== raw) add(raw);
    };
    if (opts.domain) {
      addWithBrandResolution(opts.domain);
    }
    if (opts.oauthProvider) {
      const p = opts.oauthProvider.toLowerCase().trim();
      if (p === "google") add("google.com");
      else if (p === "apple") add("apple.com");
      else if (p === "github") add("github.com");
      else if (p === "microsoft") add("microsoft.com");
      else if (p === "slack") add("slack.com");
      else if (p === "discord") add("discord.com");
      else if (p === "facebook") add("facebook.com");
      else if (p === "twitter" || p === "x") add("x.com");
    }
    if (opts.urls && opts.urls.length > 0) {
      for (const u of opts.urls) {
        if (!u || !u.trim()) continue;
        try {
          const parsed = new URL(u.includes("://") ? u : `https://${u}`);
          if (parsed.hostname) {
            addWithBrandResolution(parsed.hostname);
          }
        } catch {
          const parts = u.split("/")[0].split("?")[0];
          if (parts.includes(".")) addWithBrandResolution(parts);
        }
      }
    }
    const title = sanitizeTitle(opts.title || "");
    if (title.includes(".") && !title.includes(" ")) {
      addWithBrandResolution(title);
    }
    const inferred = inferDomainFromTitle(title);
    if (inferred) add(inferred);
    return domains;
  }
  function buildFaviconCandidates(domain) {
    return [
      // Tier 1: Google High-DPI Favicon V2 (128px)
      `https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${domain}&size=128`,
      // Tier 2: Google S2 High-DPI (128px)
      `https://www.google.com/s2/favicons?domain=${domain}&sz=128`,
      // Tier 3: DuckDuckGo Icon
      `https://icons.duckduckgo.com/ip3/${domain}.ico`,
      // Tier 4: Clearbit Logo (128px)
      `https://logo.clearbit.com/${domain}?size=128`,
      // Tier 5: Direct Apple Touch Icon
      `https://${domain}/apple-touch-icon.png`
    ];
  }
  function classifyRenderingStyle(img) {
    try {
      const dim = 64;
      const canvas = document.createElement("canvas");
      canvas.width = dim;
      canvas.height = dim;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return { type: "standard" };
      ctx.clearRect(0, 0, dim, dim);
      ctx.drawImage(img, 0, 0, dim, dim);
      const imgData = ctx.getImageData(0, 0, dim, dim);
      const pixels = imgData.data;
      const cSz = 10;
      const aFade = 40;
      const whiteLow = 210;
      const px = (x, y) => {
        const i = (y * dim + x) * 4;
        return [pixels[i], pixels[i + 1], pixels[i + 2], pixels[i + 3]];
      };
      const cornerOrigins = [
        [0, 0],
        [dim - cSz, 0],
        [0, dim - cSz],
        [dim - cSz, dim - cSz]
      ];
      let nTransparent = 0;
      let nWhite = 0;
      let nTotal = 0;
      const coloredR = [];
      const coloredG = [];
      const coloredB = [];
      for (const [cx, cy] of cornerOrigins) {
        for (let dy = 0; dy < cSz; dy++) {
          for (let dx = 0; dx < cSz; dx++) {
            const [r, g, b, a] = px(cx + dx, cy + dy);
            nTotal++;
            if (a < aFade) {
              nTransparent++;
            } else if (r > whiteLow && g > whiteLow && b > whiteLow) {
              nWhite++;
            } else {
              coloredR.push(r / 255);
              coloredG.push(g / 255);
              coloredB.push(b / 255);
            }
          }
        }
      }
      if (nTotal === 0) return { type: "standard" };
      const transpRatio = nTransparent / nTotal;
      const whiteRatio = nWhite / nTotal;
      const coloredRatio = coloredR.length / nTotal;
      if (whiteRatio >= 0.5) {
        return { type: "standard" };
      }
      if (coloredRatio >= 0.4 && coloredR.length > 0) {
        const n = coloredR.length;
        const avgR = coloredR.reduce((a, b) => a + b, 0) / n;
        const avgG = coloredG.reduce((a, b) => a + b, 0) / n;
        const avgB = coloredB.reduce((a, b) => a + b, 0) / n;
        const varR = coloredR.map((v) => (v - avgR) ** 2).reduce((a, b) => a + b, 0) / n;
        const varG = coloredG.map((v) => (v - avgG) ** 2).reduce((a, b) => a + b, 0) / n;
        const varB = coloredB.map((v) => (v - avgB) ** 2).reduce((a, b) => a + b, 0) / n;
        const totalVariance = varR + varG + varB;
        if (totalVariance < 0.05) {
          return { type: "coloredSquircle", r: avgR, g: avgG, b: avgB };
        } else {
          return { type: "fullBleed" };
        }
      }
      if (transpRatio >= 0.5) {
        const insets = [
          [Math.floor(dim / 2), 6],
          [Math.floor(dim / 2), dim - 7],
          [6, Math.floor(dim / 2)],
          [dim - 7, Math.floor(dim / 2)]
        ];
        let midOpaque = 0;
        const midR = [];
        const midG = [];
        const midB = [];
        for (const [x, y] of insets) {
          const [r, g, b, a] = px(x, y);
          if (a > aFade) {
            midOpaque++;
            if (!(r > whiteLow && g > whiteLow && b > whiteLow)) {
              midR.push(r / 255);
              midG.push(g / 255);
              midB.push(b / 255);
            }
          }
        }
        let totalOpaque = 0;
        let innerTransp = 0;
        let innerTotal = 0;
        for (let y = 0; y < dim; y++) {
          for (let x = 0; x < dim; x++) {
            const [, , , a] = px(x, y);
            if (a > aFade) totalOpaque++;
            if (x >= 16 && x < 48 && y >= 16 && y < 48) {
              innerTotal++;
              if (a < aFade) innerTransp++;
            }
          }
        }
        const opRatio = totalOpaque / (dim * dim);
        const innerTranspRatio = innerTransp / Math.max(1, innerTotal);
        if (midOpaque === 4 && midR.length === 4 && opRatio >= 0.68) {
          const avgR = midR.reduce((a, b) => a + b, 0) / 4;
          const avgG = midG.reduce((a, b) => a + b, 0) / 4;
          const avgB = midB.reduce((a, b) => a + b, 0) / 4;
          const varR = midR.map((v) => (v - avgR) ** 2).reduce((a, b) => a + b, 0) / 4;
          const varG = midG.map((v) => (v - avgG) ** 2).reduce((a, b) => a + b, 0) / 4;
          const varB = midB.map((v) => (v - avgB) ** 2).reduce((a, b) => a + b, 0) / 4;
          if (varR + varG + varB < 0.05) {
            if (innerTranspRatio > 0.05) {
              const luminance = 0.2126 * avgR + 0.7152 * avgG + 0.0722 * avgB;
              if (luminance > 0.35) {
                return { type: "coloredSquircle", r: 0.07, g: 0.07, b: 0.07, isCutout: true };
              } else {
                return { type: "standard" };
              }
            }
            return { type: "coloredSquircle", r: avgR, g: avgG, b: avgB };
          }
        }
        return { type: "standard" };
      }
      return { type: "standard" };
    } catch {
      return { type: "standard" };
    }
  }
  function getMonogram(title, domain) {
    const cleanTitle = sanitizeTitle(title || "");
    if (cleanTitle) {
      if (cleanTitle.includes(".") && !cleanTitle.includes(" ")) {
        const parts = cleanTitle.split(".");
        if (parts[0] && parts[0].length >= 2) return parts[0].slice(0, 2).toUpperCase();
      }
      const words = cleanTitle.split(/\s+/).filter(Boolean);
      if (words.length >= 2) {
        return (words[0][0] + words[1][0]).toUpperCase();
      }
      if (cleanTitle.length >= 2) {
        return cleanTitle.slice(0, 2).toUpperCase();
      }
      return cleanTitle.toUpperCase();
    }
    if (domain) {
      const clean = cleanDomainHost(domain);
      const parts = clean.split(".");
      if (parts[0] && parts[0].length >= 2) return parts[0].slice(0, 2).toUpperCase();
    }
    return "K";
  }
  function getBrandGradient(key) {
    let hash = 0;
    const str = key.toLowerCase();
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    const index = Math.abs(hash) % BRAND_GRADIENT_PALETTE.length;
    return BRAND_GRADIENT_PALETTE[index];
  }
  var memoryCache = /* @__PURE__ */ new Map();
  var inFlightFetches = /* @__PURE__ */ new Map();
  async function loadAndClassifyUrl(url) {
    try {
      let finalSrc = url;
      if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
        try {
          const bgRes = await new Promise((resolve) => {
            chrome.runtime.sendMessage({ type: "FETCH_IMAGE_DATA_URL", url }, (res) => {
              if (chrome.runtime.lastError || !res?.success) resolve(null);
              else resolve(res);
            });
          });
          if (bgRes?.dataUrl) {
            finalSrc = bgRes.dataUrl;
          }
        } catch {
        }
      }
      if (finalSrc === url && typeof fetch !== "undefined") {
        try {
          const resp = await fetch(url, { mode: "cors" });
          if (resp.ok) {
            const blob = await resp.blob();
            if (url.includes("duckduckgo.com") && blob.size === 1478) return null;
            if ((url.includes("gstatic") || url.includes("google")) && (blob.size === 426 || blob.size === 726)) return null;
            if (blob.size >= 50) {
              finalSrc = URL.createObjectURL(blob);
            }
          }
        } catch {
          finalSrc = url;
        }
      }
      const img = new Image();
      img.crossOrigin = "anonymous";
      const loaded = await new Promise((resolve) => {
        img.onload = () => {
          if (img.naturalWidth <= 2 || img.naturalHeight <= 2) {
            resolve(false);
            return;
          }
          resolve(true);
        };
        img.onerror = () => resolve(false);
        img.src = finalSrc;
      });
      if (!loaded) {
        if (finalSrc.startsWith("blob:")) URL.revokeObjectURL(finalSrc);
        return null;
      }
      const style = classifyRenderingStyle(img);
      return {
        src: finalSrc,
        style
      };
    } catch {
      return null;
    }
  }
  async function resolveFavicon(options) {
    const domains = resolveItemDomains({
      urls: options.urls || options.item?.urls,
      title: options.title || options.item?.title,
      oauthProvider: options.oauthProvider || options.item?.oauthProvider || options.item?.oauth?.provider,
      domain: options.domain || options.item?.domain
    });
    if (domains.length === 0) return null;
    const cacheKey = domains.join("|");
    if (memoryCache.has(cacheKey)) {
      return memoryCache.get(cacheKey);
    }
    if (inFlightFetches.has(cacheKey)) {
      return inFlightFetches.get(cacheKey);
    }
    const fetchPromise = (async () => {
      for (const d of domains) {
        const candidateUrls = buildFaviconCandidates(d);
        for (const url of candidateUrls) {
          const result = await loadAndClassifyUrl(url);
          if (result) {
            memoryCache.set(cacheKey, result);
            return result;
          }
        }
      }
      return null;
    })();
    inFlightFetches.set(cacheKey, fetchPromise);
    try {
      const res = await fetchPromise;
      return res;
    } finally {
      inFlightFetches.delete(cacheKey);
    }
  }
  function getCachedFaviconSync(options) {
    const domains = resolveItemDomains({
      urls: options.urls || options.item?.urls,
      title: options.title || options.item?.title,
      oauthProvider: options.oauthProvider || options.item?.oauthProvider || options.item?.oauth?.provider,
      domain: options.domain || options.item?.domain
    });
    if (domains.length === 0) return null;
    const cacheKey = domains.join("|");
    return memoryCache.get(cacheKey) || null;
  }
  function renderFavicon(container, options) {
    const size = options.size || 32;
    const squircleRadius = Math.max(4, Math.round(size * 0.2237));
    const domains = resolveItemDomains({
      urls: options.urls || options.item?.urls,
      title: options.title || options.item?.title,
      oauthProvider: options.oauthProvider || options.item?.oauthProvider || options.item?.oauth?.provider,
      domain: options.domain || options.item?.domain
    });
    const primaryKey = domains[0] || options.title || options.item?.title || "kloak";
    const monogram = getMonogram(options.title || options.item?.title, domains[0]);
    const [grad1, grad2] = getBrandGradient(primaryKey);
    container.innerHTML = "";
    container.classList.add("kloak-favicon-squircle");
    container.style.setProperty("width", `${size}px`, "important");
    container.style.setProperty("height", `${size}px`, "important");
    container.style.setProperty("border-radius", `${squircleRadius}px`, "important");
    container.style.position = "relative";
    container.style.display = "inline-flex";
    container.style.alignItems = "center";
    container.style.justifyContent = "center";
    container.style.overflow = "hidden";
    container.style.flexShrink = "0";
    container.style.boxSizing = "border-box";
    container.style.boxShadow = "0 1px 3px rgba(0,0,0,0.22)";
    container.style.userSelect = "none";
    const fallback = document.createElement("div");
    fallback.className = "kloak-favicon-monogram";
    fallback.style.position = "absolute";
    fallback.style.inset = "0";
    fallback.style.display = "flex";
    fallback.style.alignItems = "center";
    fallback.style.justifyContent = "center";
    fallback.style.background = `linear-gradient(135deg, ${grad1}, ${grad2})`;
    fallback.style.color = "#ffffff";
    fallback.style.fontSize = `${Math.max(9, Math.round(size * 0.38))}px`;
    fallback.style.fontWeight = "700";
    fallback.style.letterSpacing = "-0.02em";
    fallback.style.borderRadius = `${squircleRadius}px`;
    fallback.textContent = monogram;
    container.appendChild(fallback);
    const applyStyle = (cached) => {
      container.innerHTML = "";
      const plate = document.createElement("div");
      plate.className = "kloak-favicon-plate";
      plate.style.position = "absolute";
      plate.style.inset = "0";
      plate.style.display = "flex";
      plate.style.alignItems = "center";
      plate.style.justifyContent = "center";
      plate.style.borderRadius = `${squircleRadius}px`;
      plate.style.overflow = "hidden";
      const img = document.createElement("img");
      img.src = cached.src;
      img.alt = options.title || primaryKey;
      img.style.display = "block";
      const s = cached.style;
      switch (s.type) {
        case "standard": {
          plate.style.background = "#ffffff";
          plate.style.border = "1px solid rgba(0, 0, 0, 0.08)";
          img.style.setProperty("width", "78%", "important");
          img.style.setProperty("height", "78%", "important");
          img.style.setProperty("object-fit", "contain", "important");
          break;
        }
        case "fullBleed": {
          plate.style.background = "transparent";
          img.style.setProperty("width", "100%", "important");
          img.style.setProperty("height", "100%", "important");
          img.style.setProperty("object-fit", "cover", "important");
          break;
        }
        case "coloredSquircle": {
          const rgb = `rgb(${Math.round(s.r * 255)}, ${Math.round(s.g * 255)}, ${Math.round(s.b * 255)})`;
          plate.style.background = rgb;
          if (s.isCutout) {
            img.style.setProperty("width", "82%", "important");
            img.style.setProperty("height", "82%", "important");
            img.style.setProperty("object-fit", "contain", "important");
          } else {
            img.style.setProperty("width", "100%", "important");
            img.style.setProperty("height", "100%", "important");
            img.style.setProperty("object-fit", "contain", "important");
          }
          break;
        }
        case "circleAdapted": {
          plate.style.borderRadius = "50%";
          plate.style.background = "#ffffff";
          img.style.setProperty("width", "100%", "important");
          img.style.setProperty("height", "100%", "important");
          img.style.setProperty("object-fit", "cover", "important");
          break;
        }
      }
      plate.appendChild(img);
      container.appendChild(plate);
    };
    const syncCached = getCachedFaviconSync(options);
    if (syncCached) {
      applyStyle(syncCached);
      return container;
    }
    resolveFavicon(options).then((res) => {
      if (res && container.isConnected) {
        applyStyle(res);
      }
    });
    return container;
  }

  // src/risk-assessment.ts
  function evaluatePasswordEntropy(password) {
    if (!password) return 0;
    let poolSize = 0;
    if (/[a-z]/.test(password)) poolSize += 26;
    if (/[A-Z]/.test(password)) poolSize += 26;
    if (/[0-9]/.test(password)) poolSize += 10;
    if (/[^a-zA-Z0-9]/.test(password)) poolSize += 33;
    if (poolSize === 0) poolSize = 1;
    return Math.round(password.length * Math.log2(poolSize));
  }
  function evaluateCredentialRisk(item, allItems = []) {
    const pwd = item.password || "";
    const reasons = [];
    if (!pwd) {
      return {
        score: 10,
        riskLevel: "high",
        label: "High Risk",
        color: "#EF4444",
        entropyBits: 0,
        isReused: false,
        reusedCount: 0,
        has2FA: !!item.totpSecret,
        reasons: ["No password is set for this login"]
      };
    }
    const entropy = evaluatePasswordEntropy(pwd);
    let score = Math.round(Math.min(100, Math.max(10, entropy)));
    if (pwd.length < 8) {
      score = Math.min(score, 25);
      reasons.push("Password length is under 8 characters (Critical)");
    } else if (pwd.length < 12) {
      score = Math.min(score, 60);
      reasons.push("Password length is under 12 characters");
    }
    const weakPatterns = /^(password|123456|qwerty|admin|welcome|letmein|login|test)/i;
    if (weakPatterns.test(pwd)) {
      score = Math.min(score, 20);
      reasons.push("Contains common predictable dictionary words");
    }
    let isReused = false;
    let reusedCount = 0;
    const currentDomain = (item.urls?.[0] || item.title || "").toLowerCase();
    for (const other of allItems) {
      if (other.id === item.id) continue;
      if (other.password && other.password === pwd) {
        const otherDomain = (other.urls?.[0] || other.title || "").toLowerCase();
        if (otherDomain !== currentDomain) {
          isReused = true;
          reusedCount++;
        }
      }
    }
    if (isReused) {
      score = Math.max(15, score - 35);
      reasons.push(`Password reused on ${reusedCount + 1} different online services`);
    }
    const has2FA = !!item.totpSecret;
    if (has2FA) {
      score = Math.min(100, score + 12);
    } else {
      reasons.push("Two-factor authentication (2FA) is not enabled");
    }
    score = Math.max(10, Math.min(100, score));
    let riskLevel = "low";
    let color = "#10B981";
    let label = "Low Risk";
    if (score < 50) {
      riskLevel = "high";
      color = "#EF4444";
      label = "High Risk";
    } else if (score < 80) {
      riskLevel = "medium";
      color = "#F59E0B";
      label = "Medium Risk";
    }
    if (reasons.length === 0) {
      reasons.push("Strong unique password with high cryptographic entropy");
      if (has2FA) reasons.push("Hardware 2FA / TOTP protection enabled");
    }
    return {
      score,
      riskLevel,
      label,
      color,
      entropyBits: entropy,
      isReused,
      reusedCount,
      has2FA,
      reasons
    };
  }
  function renderCircumferenceSvg(score, color, size = 28, stroke = 2.5) {
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - circumference * score / 100;
    const center = size / 2;
    return `
    <svg class="kloak-circumference-gauge" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display: block; flex-shrink: 0;">
      <circle
        class="kloak-gauge-bg"
        cx="${center}"
        cy="${center}"
        r="${radius}"
        stroke="rgba(255,255,255,0.12)"
        stroke-width="${stroke}"
        fill="none"
      />
      <circle
        class="kloak-gauge-bar"
        cx="${center}"
        cy="${center}"
        r="${radius}"
        stroke="${color}"
        stroke-width="${stroke}"
        stroke-dasharray="${circumference.toFixed(2)}"
        stroke-dashoffset="${offset.toFixed(2)}"
        stroke-linecap="round"
        fill="none"
        transform="rotate(-90 ${center} ${center})"
        style="transition: stroke-dashoffset 0.6s cubic-bezier(0.16, 1, 0.3, 1);"
      />
    </svg>
  `;
  }

  // src/session-guardian.ts
  var LOGIN_PAGE_PATH_PATTERN = /\/(login|signin|sign-in|log-in|auth\/login|auth\/signin|sso\/login|register|signup|sign-up|forgot-password|reset-password)(\/|$|\?|#)/i;
  var LOGIN_SUBDOMAIN_PATTERN = /^(login|signin|sign-in|log-in|sso)\./i;
  var LOGOUT_PAGE_PATH_PATTERN = /\/(logout|signout|sign-out|log-out|session\/destroy|endsession)(\/|$|\?|#)/i;
  function isLoginPageUrl(urlStr) {
    try {
      const parsed = new URL(urlStr);
      return LOGIN_PAGE_PATH_PATTERN.test(parsed.pathname) || LOGIN_SUBDOMAIN_PATTERN.test(parsed.hostname);
    } catch {
      return LOGIN_PAGE_PATH_PATTERN.test(urlStr);
    }
  }
  function isLogoutPageUrl(urlStr) {
    try {
      const parsed = new URL(urlStr);
      return LOGOUT_PAGE_PATH_PATTERN.test(parsed.pathname);
    } catch {
      return LOGOUT_PAGE_PATH_PATTERN.test(urlStr);
    }
  }
  function normalizeDomainHost(domain) {
    return (domain || "").trim().toLowerCase().replace(/^www\./, "");
  }
  function shouldSuppressSessionAlert(params) {
    if (isLoginPageUrl(params.url)) return true;
    if (params.isPendingSignIn && (params.hasPasswordForm || params.hasVerificationStep)) return true;
    if ((params.hasPasswordForm || params.hasVerificationStep) && !params.wasAuthed) return true;
    return false;
  }
  function domainsMatch(domainA, domainB) {
    const a = normalizeDomainHost(domainA);
    const b = normalizeDomainHost(domainB);
    if (!a || !b) return false;
    return a === b || a.endsWith("." + b) || b.endsWith("." + a);
  }
  function tryExtractJwtExpMs(rawValue) {
    if (!rawValue || typeof rawValue !== "string") return null;
    const trimmed = rawValue.trim().replace(/^Bearer\s+/i, "");
    const parts = trimmed.split(".");
    if (parts.length !== 3) return null;
    try {
      const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const padded = b64 + "===".slice((b64.length + 3) % 4);
      const jsonStr = atob(padded);
      const payload = JSON.parse(jsonStr);
      if (typeof payload.exp === "number" && payload.exp > 1e9) {
        return payload.exp * 1e3;
      }
    } catch {
      return null;
    }
    return null;
  }
  function extractDomainHost(urlStr) {
    try {
      return new URL(urlStr).hostname.replace(/^www\./, "").toLowerCase();
    } catch {
      return urlStr.replace(/^https?:\/\//i, "").replace(/^www\./, "").split("/")[0].toLowerCase();
    }
  }

  // src/content.ts
  var shadowHost = null;
  var shadowRoot = null;
  var activePopup = null;
  var currentTargetInput = null;
  var cachedCredentialsForSite = [];
  var allVaultItems = [];
  var hasFetchedCredentials = false;
  var currentPasswordLength = 18;
  var currentGeneratedPassword = "";
  var isRevealingPasswordMap = {};
  var cachedAiEvaluation = null;
  var activeLockedPollTimer = null;
  var kloakLogoSvgUid = 0;
  function renderKloakLogoSvg(className = "", sizeAttr) {
    const uid = ++kloakLogoSvgUid;
    const cls = className ? ` class="${className}"` : "";
    const sizeAttrs = sizeAttr ? ` width="${sizeAttr}" height="${sizeAttr}"` : "";
    return `<svg${cls}${sizeAttrs} viewBox="0 0 1024 1024" aria-hidden="true">
    <defs>
      <linearGradient id="kloakBgGrad-${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#5936FF"/>
        <stop offset="70%" stop-color="#8C19D8"/>
        <stop offset="100%" stop-color="#7612C4"/>
      </linearGradient>
      <linearGradient id="kloakShackle-${uid}" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stop-color="#6B7EFF"/>
        <stop offset="100%" stop-color="#5BA2FF"/>
      </linearGradient>
      <linearGradient id="kloakShieldL-${uid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#5B21B6"/>
        <stop offset="100%" stop-color="#312E81"/>
      </linearGradient>
      <linearGradient id="kloakShieldR-${uid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#2E1065"/>
        <stop offset="100%" stop-color="#1E1B4B"/>
      </linearGradient>
      <linearGradient id="kloakK-${uid}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#6370FF"/>
        <stop offset="100%" stop-color="#3D46EC"/>
      </linearGradient>
    </defs>
    <rect width="1024" height="1024" rx="230" fill="url(#kloakBgGrad-${uid})"/>
    <path d="M 360 368 L 360 252 A 152 152 0 0 1 664 252 L 664 368" fill="none" stroke="url(#kloakShackle-${uid})" stroke-width="68" stroke-linecap="round"/>
    <path d="M 512 248 L 207 333 L 207 630 C 207 821 512 948 512 948 Z" fill="url(#kloakShieldL-${uid})"/>
    <path d="M 512 248 L 817 333 L 817 630 C 817 821 512 948 512 948 Z" fill="url(#kloakShieldR-${uid})"/>
    <path d="M 512 248 L 817 333 L 817 630 C 817 821 512 948 512 948 C 512 948 207 821 207 630 L 207 333 Z" fill="none" stroke="#7DD3FC" stroke-width="26" stroke-linejoin="round"/>
    <path d="M 377 424 L 440 424 L 440 744 L 377 744 Z M 440 604 L 560 424 L 642 424 L 492 634 L 652 744 L 560 744 L 440 624 Z" fill="url(#kloakK-${uid})" stroke="#93ACFF" stroke-opacity="0.72" stroke-width="10" stroke-linejoin="round"/>
  </svg>`;
  }
  chrome.runtime.sendMessage({ type: "SEARCH_VAULT", query: "" }, (res) => {
    if (res && Array.isArray(res.items)) {
      allVaultItems = res.items;
    }
  });
  function pushActiveUrl() {
    chrome.runtime.sendMessage({
      type: "PUSH_ACTIVE_URL",
      url: window.location.href,
      tabId: -1
    });
  }
  window.addEventListener("load", pushActiveUrl);
  window.addEventListener("focus", pushActiveUrl);
  function isVisible(el) {
    if (!el || el.offsetParent === null) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const style = window.getComputedStyle(el);
    return style.visibility !== "hidden" && style.display !== "none" && style.opacity !== "0";
  }
  function isSearchOrNonCredentialInput(input) {
    if (!input) return true;
    const type = (input.type || "text").toLowerCase();
    const nonCredentialTypes = [
      "search",
      "number",
      "date",
      "datetime-local",
      "time",
      "month",
      "week",
      "file",
      "range",
      "color",
      "checkbox",
      "radio",
      "submit",
      "button",
      "reset",
      "image",
      "hidden"
    ];
    if (nonCredentialTypes.includes(type)) return true;
    if (type === "password") return false;
    const role = (input.getAttribute("role") || "").toLowerCase();
    if (role === "search" || role === "searchbox" || role === "combobox") return true;
    const inputMode = (input.getAttribute("inputmode") || "").toLowerCase();
    if (inputMode === "search") return true;
    const form = input.form || input.closest("form");
    if (form) {
      const formRole = (form.getAttribute("role") || "").toLowerCase();
      const formAction = (form.getAttribute("action") || "").toLowerCase();
      const formNameId = ((form.name || "") + " " + (form.id || "") + " " + (form.className || "")).toLowerCase();
      if (formRole === "search" || formAction.includes("search") || formAction.includes("/find") || /\b(search|query|lookup)\b/i.test(formNameId)) {
        return true;
      }
    }
    const searchContainer = input.closest('search, [role="search"], header, nav, [class*="search"], [id*="search"]');
    if (searchContainer) {
      const hasPasswordInContainer = searchContainer.querySelector('input[type="password"]') !== null;
      if (!hasPasswordInContainer) return true;
    }
    if (isOtpInput(input) || isRecoveryCodeInput(input)) return false;
    const autocomplete = (input.autocomplete || "").toLowerCase();
    const nonCredentialAutocompletes = [
      "off",
      "postal-code",
      "country",
      "country-name",
      "street-address",
      "address-line1",
      "address-line2",
      "address-level1",
      "address-level2",
      "cc-name",
      "cc-number",
      "cc-csc",
      "cc-exp",
      "cc-exp-month",
      "cc-exp-year",
      "bday",
      "bday-day",
      "bday-month",
      "bday-year",
      "sex",
      "tel",
      "tel-national",
      "transaction-amount",
      "transaction-currency",
      "language"
    ];
    if (nonCredentialAutocompletes.includes(autocomplete)) {
      if (autocomplete === "off") {
        const qPattern = /^(q|s|k|query|search|keyword|term|filter)$/i;
        if (qPattern.test(input.name || "") || qPattern.test(input.id || "")) return true;
      } else {
        return true;
      }
    }
    const ariaAutocomplete = (input.getAttribute("aria-autocomplete") || "").toLowerCase();
    if (ariaAutocomplete === "list" || ariaAutocomplete === "both") return true;
    const name = (input.name || "").toLowerCase();
    const id = (input.id || "").toLowerCase();
    const placeholder = (input.placeholder || "").toLowerCase();
    const ariaLabel = (input.getAttribute("aria-label") || "").toLowerCase();
    const title = (input.title || "").toLowerCase();
    const searchKeywords = /\b(search|query|find|filter|lookup|omnibox|prompt|chat|message|comment|coupon|promo|discount|voucher|quantity|qty|amount|price|subject|title|note|tags?|headline|caption|city|zip|zipcode|postal)\b/i;
    if (searchKeywords.test(name) || searchKeywords.test(id) || searchKeywords.test(placeholder) || searchKeywords.test(ariaLabel) || searchKeywords.test(title)) {
      return true;
    }
    if (/^(q|s|k|query|term|keyword|search_query)$/i.test(name) || /^(q|s|k|query|search)$/i.test(id)) {
      return true;
    }
    return false;
  }
  function isCredentialField(input) {
    if (!input || input.disabled || input.readOnly) return false;
    if (!isVisible(input)) return false;
    if (isSearchOrNonCredentialInput(input)) return false;
    const type = (input.type || "text").toLowerCase();
    const autocomplete = (input.autocomplete || "").toLowerCase();
    if (type === "password") return true;
    if (["username", "email", "current-password", "new-password", "one-time-code"].includes(autocomplete)) {
      return true;
    }
    if (isOtpInput(input) || isRecoveryCodeInput(input)) {
      return true;
    }
    if (type === "email") {
      return true;
    }
    const form = input.form || input.closest("form") || input.closest('div[class*="login"], div[class*="auth"], div[class*="signin"], div[class*="signup"], div[id*="login"], div[id*="auth"]');
    if (form) {
      const passwordInSameContainer = form.querySelector('input[type="password"]');
      if (passwordInSameContainer && isVisible(passwordInSameContainer)) {
        if (["text", "email", "tel", ""].includes(type)) {
          const nameId = ((input.name || "") + " " + (input.id || "")).toLowerCase();
          if (!/^(firstname|lastname|fname|lname|first_name|last_name|phone|mobile)$/i.test(nameId)) {
            return true;
          }
        }
      }
    }
    const strictIdentifierPattern = /\b(user|username|user_name|user_id|userid|email|mail|login|login_id|loginid|account|account_name|member_id|student_id|roll_no|admission_no|identifier|usr|uname)\b/i;
    const checkText = (input.name || "") + " " + (input.id || "") + " " + (input.placeholder || "") + " " + (input.getAttribute("aria-label") || "");
    if (strictIdentifierPattern.test(checkText)) {
      return true;
    }
    return false;
  }
  function getAllCredentialInputs() {
    const inputs = Array.from(document.querySelectorAll("input"));
    return inputs.filter((i) => isCredentialField(i));
  }
  function scoreUsernameField(input) {
    let score = 0;
    const type = (input.type || "").toLowerCase();
    const name = (input.name || "").toLowerCase();
    const id = (input.id || "").toLowerCase();
    const autocomplete = (input.autocomplete || "").toLowerCase();
    const placeholder = (input.placeholder || "").toLowerCase();
    if (autocomplete === "username" || autocomplete === "email") score += 100;
    if (type === "email") score += 50;
    const pattern = /user|email|login|account|mail|handle|identifier/i;
    if (pattern.test(name) || pattern.test(id)) score += 30;
    if (pattern.test(placeholder)) score += 20;
    return score;
  }
  function scorePasswordField(input) {
    let score = 0;
    const autocomplete = (input.autocomplete || "").toLowerCase();
    if (input.type === "password") score += 1e3;
    if (autocomplete === "current-password" || autocomplete === "new-password") score += 100;
    return score;
  }
  function analyzeFormContext(focusedInput) {
    const form = focusedInput.form || focusedInput.closest("form") || null;
    const container = form || focusedInput.closest('div[class*="login"], div[class*="auth"]') || document.body;
    const allInputs = Array.from(container.querySelectorAll("input")).filter((el) => isVisible(el));
    const usernameFields = allInputs.filter((i) => {
      const type = (i.type || "").toLowerCase();
      return type !== "password" && type !== "hidden" && type !== "submit" && type !== "button" && type !== "checkbox" && type !== "radio" && !isSearchOrNonCredentialInput(i);
    }).sort((a, b) => scoreUsernameField(b) - scoreUsernameField(a));
    const passwordFields = allInputs.filter((i) => (i.type || "").toLowerCase() === "password").sort((a, b) => scorePasswordField(b) - scorePasswordField(a));
    const submitButtons = Array.from(container.querySelectorAll('button[type="submit"], input[type="submit"], button:not([type="button"])'));
    const isMultiStep = allInputs.length === 1;
    const isEmailFirst = usernameFields.length > 0 && passwordFields.length === 0;
    return {
      form,
      usernameFields,
      passwordFields,
      submitButtons,
      isMultiStep,
      isEmailFirst
    };
  }
  function setInputValue(input, value) {
    try {
      input.focus();
      const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
      if (descriptor && descriptor.set) {
        descriptor.set.call(input, value);
      } else {
        input.value = value;
      }
      const valueTracker = input._valueTracker;
      if (valueTracker) {
        valueTracker.setValue(value);
      }
      input.dispatchEvent(new Event("input", { bubbles: true, composed: true }));
      input.dispatchEvent(new Event("change", { bubbles: true, composed: true }));
      input.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, composed: true, key: "a" }));
      input.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true, composed: true, key: "a" }));
      input.dispatchEvent(new Event("blur", { bubbles: true, composed: true }));
    } catch {
      input.value = value;
    }
  }
  function isOtpInput(input) {
    if (!input) return false;
    const type = (input.type || "").toLowerCase();
    if (type === "hidden" || type === "submit" || type === "checkbox") return false;
    const name = (input.name || "").toLowerCase();
    const id = (input.id || "").toLowerCase();
    const placeholder = (input.placeholder || "").toLowerCase();
    const autocomplete = (input.autocomplete || "").toLowerCase();
    const aria = (input.getAttribute("aria-label") || "").toLowerCase();
    if (autocomplete === "one-time-code") return true;
    if (/(otp|totp|2fa|mfa|verification|security-code|two-step|auth-code)/i.test(`${name} ${id} ${placeholder} ${aria}`)) return true;
    if (input.maxLength === 6 && (input.inputMode === "numeric" || input.pattern?.includes("[0-9]"))) return true;
    return false;
  }
  function isRecoveryCodeInput(input) {
    if (!input) return false;
    const name = (input.name || "").toLowerCase();
    const id = (input.id || "").toLowerCase();
    const placeholder = (input.placeholder || "").toLowerCase();
    const aria = (input.getAttribute("aria-label") || "").toLowerCase();
    return /(recovery|backup|emergency|rescue)/i.test(`${name} ${id} ${placeholder} ${aria}`);
  }
  function markRecoveryCodeUsedAndSync(recoveryItem, recoveryStorageKey, newUsed) {
    const cleanUsed = Array.from(new Set(newUsed)).sort((a, b) => a - b);
    if (recoveryStorageKey) {
      chrome.storage.local.set({ [recoveryStorageKey]: cleanUsed });
    }
    if (recoveryItem && recoveryItem.id) {
      const updatedItem = { ...recoveryItem, usedRecoveryCodes: cleanUsed };
      const idx = allVaultItems.findIndex((i) => i.id === updatedItem.id);
      if (idx !== -1) allVaultItems[idx] = updatedItem;
      chrome.runtime.sendMessage({ type: "UPDATE_ITEM", item: updatedItem }, () => {
      });
    }
  }
  function injectCredentials(username, password, targetInput, totpSecret, recoveryCodes, recoveryStorageKey, usedIndices, recoveryItem) {
    const activeInput = targetInput || currentTargetInput || document.activeElement;
    const pageContext = analyzePageContext(activeInput);
    const isTargetRecovery = isRecoveryCodeInput(activeInput) || !isOtpInput(activeInput) && pageContext.hasRecoveryField && !pageContext.hasPasswordField && !pageContext.hasUsernameField;
    const isTargetOtp = !isTargetRecovery && (isOtpInput(activeInput) || pageContext.hasOtpField && !pageContext.hasPasswordField && !pageContext.hasUsernameField);
    if (isTargetRecovery && recoveryCodes && recoveryCodes.length > 0) {
      const targetRecField = activeInput && isRecoveryCodeInput(activeInput) ? activeInput : pageContext.recoveryInputs[0];
      if (targetRecField) {
        const used = usedIndices || [];
        const nextIdx = recoveryCodes.findIndex((_, idx) => !used.includes(idx));
        const targetIdx = nextIdx !== -1 ? nextIdx : 0;
        const codeToUse = recoveryCodes[targetIdx];
        if (codeToUse) {
          setInputValue(targetRecField, codeToUse);
          try {
            navigator.clipboard.writeText(codeToUse);
          } catch {
          }
          const newUsed = Array.from(/* @__PURE__ */ new Set([...used, targetIdx])).sort((a, b) => a - b);
          markRecoveryCodeUsedAndSync(recoveryItem, recoveryStorageKey, newUsed);
          showToastNotification(`\u2728 Filled recovery code #${targetIdx + 1} (${codeToUse})!`);
          return;
        }
      }
    }
    if (isTargetOtp && totpSecret) {
      handleTotpSync(totpSecret, activeInput);
      return;
    }
    const context = activeInput && !isTargetOtp && !isTargetRecovery ? analyzeFormContext(activeInput) : {
      form: null,
      usernameFields: [],
      passwordFields: [],
      submitButtons: [],
      isMultiStep: false,
      isEmailFirst: false
    };
    let filledUsername = false;
    let filledPassword = false;
    let userField = context.usernameFields[0];
    let passField = context.passwordFields[0];
    if (!isTargetOtp && !isTargetRecovery) {
      if (!userField || !passField) {
        const allDocInputs = getAllCredentialInputs().filter((i) => !isOtpInput(i) && !isRecoveryCodeInput(i));
        if (!userField) {
          userField = allDocInputs.find((i) => i.type !== "password" && isCredentialField(i));
        }
        if (!passField) {
          passField = allDocInputs.find((i) => i.type === "password");
        }
      }
      if (activeInput && activeInput.type !== "password" && !isOtpInput(activeInput) && !isRecoveryCodeInput(activeInput)) {
        userField = activeInput;
      } else if (activeInput && activeInput.type === "password") {
        passField = activeInput;
      }
      if (username && userField) {
        setInputValue(userField, username);
        filledUsername = true;
      }
      if (password && passField) {
        setInputValue(passField, password);
        filledPassword = true;
      }
      if (targetInput && !isOtpInput(targetInput) && !isRecoveryCodeInput(targetInput)) {
        if (password && !filledPassword && targetInput.type === "password") {
          setInputValue(targetInput, password);
        } else if (username && !filledUsername && targetInput.type !== "password") {
          setInputValue(targetInput, username);
        }
      }
    }
    if (totpSecret) {
      handleTotpSync(totpSecret, activeInput);
    }
    if (username && password) {
      markSignInAttemptStarted();
      showToastNotification(`\u2728 Filled username (${username}) and password!`);
    } else if (username && !isTargetOtp && !isTargetRecovery) {
      showToastNotification(`\u{1F464} Filled username (${username})`);
    } else if (password && !isTargetOtp && !isTargetRecovery) {
      markSignInAttemptStarted();
      showToastNotification(`\u{1F511} Filled password`);
    }
  }
  function handleTotpSync(totpSecret, targetInput) {
    if (!totpSecret) return;
    chrome.runtime.sendMessage({ type: "GET_TOTP", secret: totpSecret }, (res) => {
      if (res && res.success && res.token) {
        const cleanToken = res.token.replace(/\s+/g, "");
        try {
          navigator.clipboard.writeText(cleanToken);
        } catch {
        }
        const activeInp = targetInput || currentTargetInput || document.activeElement;
        const isTargetOtp = isOtpInput(activeInp);
        const pageContext = analyzePageContext(targetInput);
        if (isTargetOtp && activeInp) {
          setInputValue(activeInp, cleanToken);
          showToastNotification(`\u2728 Filled 2FA code (${cleanToken}) into page!`);
        } else if (pageContext.hasOtpField && pageContext.otpInputs.length > 0) {
          if (pageContext.otpInputs.length === 1) {
            setInputValue(pageContext.otpInputs[0], cleanToken);
          } else {
            pageContext.otpInputs.forEach((inp, i) => {
              if (cleanToken[i]) setInputValue(inp, cleanToken[i]);
            });
          }
          showToastNotification(`\u2728 Filled 2FA code (${cleanToken}) into page!`);
        } else {
          showToastNotification(`\u2728 Copied 2FA code (${cleanToken}) to clipboard!`);
        }
      }
    });
  }
  function ensureShadowStyle(root, id, css, prepend = false) {
    if (root.getElementById(id)) return;
    const styleTag = document.createElement("style");
    styleTag.id = id;
    styleTag.textContent = css;
    if (prepend && root.firstChild) {
      root.insertBefore(styleTag, root.firstChild);
    } else {
      root.appendChild(styleTag);
    }
  }
  function ensureShadowRoot() {
    if (!shadowHost || !shadowHost.isConnected || !shadowRoot) {
      shadowHost = document.createElement("div");
      shadowHost.id = "kloak-autofill-root";
      shadowHost.style.cssText = "all: initial; position: absolute; top: 0; left: 0; width: 0; height: 0; z-index: 2147483647;";
      document.documentElement.appendChild(shadowHost);
      shadowRoot = shadowHost.attachShadow({ mode: "open" });
    }
    ensureShadowStyle(shadowRoot, "kloak-popup-style", POPUP_STYLES, true);
    return shadowRoot;
  }
  function generateRandomPassword(length = 18) {
    const lower = "abcdefghijkmnopqrstuvwxyz";
    const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const digits = "23456789";
    const symbols = "!@#$%^&*()-_=+[]{}|;:,.<>?";
    const charset = lower + upper + digits + symbols;
    const randomBytes = new Uint8Array(length);
    crypto.getRandomValues(randomBytes);
    let pwd = "";
    for (let i = 0; i < length; i++) {
      pwd += charset[randomBytes[i] % charset.length];
    }
    return pwd;
  }
  var POPUP_STYLES = `
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
  
  /* \u2500\u2500 Japanese Bento Box Frame \u2500\u2500 */
  .kloak-popup {
    position: fixed;
    background: rgba(18, 16, 28, 0.96);
    border: 1px solid rgba(124, 92, 255, 0.35);
    border-radius: 12px;
    box-shadow: 0 16px 40px rgba(0,0,0,0.72), 0 0 20px rgba(109, 74, 255, 0.16), inset 0 1px 0 rgba(255,255,255,0.08);
    color: #FFFFFF;
    z-index: 2147483647;
    font-size: 11.5px;
    backdrop-filter: blur(28px) saturate(180%);
    -webkit-backdrop-filter: blur(28px) saturate(180%);
    overflow: hidden;
    animation: kloakPop 0.14s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    width: 316px;
    transition: top 0.12s ease, left 0.12s ease;
    display: flex;
    flex-direction: column;
  }

  @keyframes kloakPop {
    0% { opacity: 0; transform: translateY(-3px) scale(0.98); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
  }

  .kloak-field-badge {
    position: fixed;
    width: 18px;
    height: 18px;
    border-radius: 4px;
    background: #14121F;
    border: 1px solid rgba(109, 74, 255, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    z-index: 2147483646;
    box-shadow: 0 2px 6px rgba(0,0,0,0.4);
    transition: transform 0.15s ease, background 0.15s ease;
  }
  .kloak-field-badge:hover {
    transform: scale(1.1);
    background: #242135;
    border-color: #6D4AFF;
  }

  /* \u2500\u2500 Bento Header Compartment \u2500\u2500 */
  .kloak-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 10px;
    background: rgba(255, 255, 255, 0.03);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  }

  .kloak-brand {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 9.5px;
    font-weight: 700;
    color: #9D99AA;
    text-transform: uppercase;
    letter-spacing: 0.6px;
  }

  .kloak-brand-icon {
    width: 16px;
    height: 16px;
    border-radius: 4px;
    flex-shrink: 0;
  }

  .kloak-close-btn {
    background: transparent;
    border: none;
    color: #8C8899;
    cursor: pointer;
    font-size: 11px;
    line-height: 1;
    padding: 2px 5px;
    border-radius: 4px;
    transition: all 0.14s;
  }
  .kloak-close-btn:hover { color: #FFFFFF; background: rgba(255,255,255,0.12); }

  /* \u2500\u2500 Bento Context Awareness Bar \u2500\u2500 */
  .kloak-bento-context-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 4px 9px;
    font-size: 9px;
    background: rgba(109, 74, 255, 0.07);
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    color: #B5A8FF;
  }
  .kloak-bento-context-left {
    display: flex;
    align-items: center;
    gap: 5px;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .kloak-bento-context-tag {
    font-size: 8px;
    padding: 1px 4px;
    border-radius: 3px;
    font-weight: 700;
    text-transform: uppercase;
    background: rgba(16, 185, 129, 0.18);
    color: #34D399;
    border: 1px solid rgba(16, 185, 129, 0.35);
    flex-shrink: 0;
  }
  .kloak-bento-context-tag.info {
    background: rgba(109, 74, 255, 0.2);
    color: #A78BFA;
    border-color: rgba(109, 74, 255, 0.4);
  }

  /* \u2500\u2500 Bento Main Body \u2500\u2500 */
  .kloak-body {
    display: flex;
    flex-direction: column;
    padding: 7px;
    gap: 6px;
    max-height: 480px;
    overflow-y: auto;
  }

  .kloak-section {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .kloak-section-title {
    font-size: 8.5px;
    font-weight: 700;
    color: #7A758B;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    padding: 1px 2px 2px 2px;
  }

  .kloak-notice-badge {
    padding: 4px 8px;
    background: rgba(16, 185, 129, 0.12);
    border: 1px solid rgba(16, 185, 129, 0.3);
    border-radius: 5px;
    color: #34D399;
    font-size: 9.5px;
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: 4px;
  }

  /* \u2500\u2500 Japanese Bento Credential Tray (Compact Compartment) \u2500\u2500 */
  .kloak-bento-card {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 8px;
    padding: 6px 7px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    transition: all 0.15s cubic-bezier(0.16, 1, 0.3, 1);
    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  }
  .kloak-bento-card:hover {
    background: rgba(255, 255, 255, 0.05);
    border-color: rgba(109, 74, 255, 0.35);
  }

  /* Bento Top Strip: Identity + Fill All */
  .kloak-bento-card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    padding-bottom: 2px;
  }
  .kloak-bento-id-group {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    flex: 1;
  }
  .kloak-bento-avatar {
    width: 20px;
    height: 20px;
    border-radius: 5px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    flex-shrink: 0;
    background: rgba(255,255,255,0.06);
  }
  .kloak-bento-title {
    font-size: 11px;
    font-weight: 700;
    color: #FFFFFF;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .kloak-bento-service-tag {
    font-size: 8.5px;
    color: #8C8899;
    white-space: nowrap;
  }

  .kloak-bento-fill-all-btn {
    background: linear-gradient(135deg, #6D4AFF 0%, #7E5EFF 100%);
    color: #FFFFFF;
    border: none;
    border-radius: 5px;
    padding: 3px 8px;
    font-size: 10px;
    font-weight: 700;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 3px;
    flex-shrink: 0;
    transition: all 0.14s ease;
    box-shadow: 0 1px 6px rgba(109, 74, 255, 0.35);
  }
  .kloak-bento-fill-all-btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 3px 8px rgba(109, 74, 255, 0.55);
  }
  .kloak-bento-fill-all-btn.filled {
    background: #10B981 !important;
    box-shadow: 0 1px 6px rgba(16, 185, 129, 0.5) !important;
  }

  /* \u2500\u2500 Stacked Horizontal Bento Textboxes \u2500\u2500 */
  .kloak-bento-inputs {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .kloak-bento-textbox {
    display: flex;
    align-items: center;
    background: rgba(0, 0, 0, 0.32);
    border: 1px solid rgba(255, 255, 255, 0.07);
    border-radius: 5px;
    padding: 3px 6px;
    gap: 5px;
    transition: all 0.14s ease;
    cursor: pointer;
  }
  .kloak-bento-textbox:hover {
    background: rgba(0, 0, 0, 0.42);
    border-color: rgba(109, 74, 255, 0.3);
  }
  .kloak-bento-textbox.highlighted {
    border-color: #10B981;
    background: rgba(16, 185, 129, 0.09);
    box-shadow: 0 0 8px rgba(16, 185, 129, 0.22);
  }

  .kloak-bento-label {
    font-size: 7.5px;
    font-weight: 800;
    letter-spacing: 0.5px;
    text-transform: uppercase;
    color: #7A758B;
    background: rgba(255, 255, 255, 0.06);
    border-radius: 3px;
    padding: 1.5px 4px;
    flex-shrink: 0;
  }
  .kloak-bento-label.totp {
    color: #34D399;
    background: rgba(16, 185, 129, 0.18);
    border: 1px solid rgba(16, 185, 129, 0.35);
  }

  .kloak-bento-val {
    flex: 1;
    font-size: 10px;
    color: #DCD9E6;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  }
  .kloak-bento-val.mono {
    font-family: 'SF Mono', 'Fira Code', Menlo, monospace;
    font-size: 9.5px;
    letter-spacing: 0.5px;
  }
  .kloak-bento-val.revealed {
    color: #00D2B4;
    letter-spacing: 0;
  }
  .kloak-bento-val.totp-code {
    font-family: 'SF Mono', 'Fira Code', Menlo, monospace;
    font-weight: 800;
    font-size: 11px;
    letter-spacing: 1.5px;
    color: #34D399;
  }

  .kloak-bento-actions {
    display: flex;
    align-items: center;
    gap: 3px;
    flex-shrink: 0;
  }

  .kloak-bento-btn {
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: #B2AFC2;
    cursor: pointer;
    padding: 1.5px 5px;
    border-radius: 3px;
    font-size: 8.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 2px;
    transition: all 0.12s;
  }
  .kloak-bento-btn:hover {
    color: #FFFFFF;
    background: rgba(255, 255, 255, 0.14);
    border-color: rgba(255, 255, 255, 0.18);
  }
  .kloak-bento-btn.fill-btn {
    background: rgba(16, 185, 129, 0.16);
    border-color: rgba(16, 185, 129, 0.35);
    color: #34D399;
  }
  .kloak-bento-btn.fill-btn:hover {
    background: #10B981;
    color: #FFFFFF;
  }
  .kloak-bento-btn.copied {
    color: #34D399;
    border-color: #10B981;
    background: rgba(16, 185, 129, 0.2);
  }

  .kloak-bento-timer-badge {
    font-size: 8px;
    font-weight: 700;
    color: #FBBF24;
    margin-right: 2px;
  }

  /* \u2500\u2500 Japanese Bento 2FA Authenticator & Recovery Containers \u2500\u2500 */
  .kloak-bento-auth-container {
    background: linear-gradient(135deg, rgba(41, 201, 143, 0.08) 0%, rgba(20, 18, 30, 0.85) 100%);
    border: 1px solid rgba(41, 201, 143, 0.3);
    border-radius: 6px;
    padding: 6px 8px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    cursor: pointer;
    box-shadow: 0 2px 6px rgba(0,0,0,0.25);
    transition: all 0.15s ease;
    margin-top: 4px;
  }
  .kloak-bento-auth-container:hover {
    background: linear-gradient(135deg, rgba(41, 201, 143, 0.14) 0%, rgba(28, 26, 42, 0.95) 100%);
    border-color: rgba(41, 201, 143, 0.55);
    transform: translateY(-1px);
    box-shadow: 0 4px 10px rgba(0,0,0,0.35);
  }
  .kloak-bento-auth-left {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
  .kloak-bento-auth-icon {
    width: 14px;
    height: 14px;
    fill: #29C98F;
    flex-shrink: 0;
  }
  .kloak-bento-auth-title {
    font-size: 8px;
    font-weight: 800;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: #29C98F;
  }
  .kloak-bento-auth-code {
    font-family: 'SF Mono', 'Fira Code', Menlo, monospace;
    font-size: 13px;
    font-weight: 700;
    color: #FFFFFF;
    letter-spacing: 2px;
    text-shadow: 0 0 8px rgba(41, 201, 143, 0.4);
  }
  .kloak-bento-auth-right {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
  }
  .kloak-bento-auth-countdown {
    font-family: 'SF Mono', monospace;
    font-size: 8.5px;
    font-weight: 700;
    color: #29C98F;
    background: rgba(0, 0, 0, 0.35);
    border: 1px solid rgba(41, 201, 143, 0.25);
    padding: 1.5px 5px;
    border-radius: 8px;
  }
  .kloak-bento-auth-countdown.warn {
    color: #F59E0B;
    border-color: rgba(245, 158, 11, 0.4);
  }
  .kloak-bento-auth-countdown.danger {
    color: #EF4444;
    border-color: rgba(239, 68, 68, 0.4);
  }
  .kloak-bento-auth-copy-pill {
    font-size: 8px;
    font-weight: 700;
    text-transform: uppercase;
    background: rgba(41, 201, 143, 0.2);
    border: 1px solid rgba(41, 201, 143, 0.35);
    color: #29C98F;
    padding: 2px 5px;
    border-radius: 4px;
    transition: all 0.12s;
  }
  .kloak-bento-auth-copy-pill.copied {
    background: #10B981;
    color: #FFFFFF;
  }

  /* \u2500\u2500 Japanese Bento Recovery Codes Container \u2500\u2500 */
  .kloak-bento-recovery-container {
    background: rgba(18, 16, 28, 0.85);
    border: 1px solid rgba(16, 185, 129, 0.25);
    border-radius: 6px;
    padding: 6px 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    box-shadow: 0 2px 6px rgba(0,0,0,0.25);
    margin-top: 4px;
  }
  .kloak-bento-recovery-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 3px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
  }
  .kloak-bento-recovery-title-group {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .kloak-bento-recovery-title {
    font-size: 8px;
    font-weight: 800;
    letter-spacing: 0.6px;
    text-transform: uppercase;
    color: #34D399;
  }
  .kloak-bento-recovery-badge {
    font-size: 8px;
    font-weight: 700;
    background: rgba(16, 185, 129, 0.15);
    border: 1px solid rgba(16, 185, 129, 0.3);
    color: #34D399;
    padding: 1px 4px;
    border-radius: 6px;
  }
  .kloak-bento-recovery-list {
    display: flex;
    flex-direction: column;
    gap: 3px;
    max-height: 85px;
    overflow-y: auto;
    padding-right: 2px;
  }
  .kloak-bento-recovery-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: rgba(0, 0, 0, 0.28);
    border: 1px solid rgba(255, 255, 255, 0.04);
    border-radius: 4px;
    padding: 2px 5px;
    gap: 6px;
    transition: background 0.12s;
  }
  .kloak-bento-recovery-item:hover {
    background: rgba(0, 0, 0, 0.45);
    border-color: rgba(16, 185, 129, 0.2);
  }
  .kloak-bento-recovery-item.used {
    opacity: 0.45;
  }
  .kloak-bento-recovery-item.used .kloak-bento-recovery-code {
    text-decoration: line-through;
  }
  .kloak-bento-recovery-checkbox {
    cursor: pointer;
    accent-color: #10B981;
    width: 11px;
    height: 11px;
  }
  .kloak-bento-recovery-code {
    font-family: 'SF Mono', 'Fira Code', Menlo, monospace;
    font-size: 9.5px;
    color: #E2E8F0;
    letter-spacing: 0.8px;
    flex: 1;
    cursor: pointer;
  }
  .kloak-bento-recovery-copy {
    background: transparent;
    border: none;
    color: #94A3B8;
    cursor: pointer;
    font-size: 8.5px;
    padding: 1px 3px;
    border-radius: 2px;
  }
  .kloak-bento-recovery-copy:hover {
    color: #FFFFFF;
    background: rgba(255,255,255,0.08);
  }

  /* \u2500\u2500 Shrunk Bottom Bento Compartments (Generator & Alias) \u2500\u2500 */
  .kloak-bento-shelf {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 5px;
  }

  .kloak-bento-mini-tile {
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 6px;
    padding: 5px 7px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    cursor: pointer;
    transition: all 0.14s ease;
    color: #D1CFDA;
    outline: none;
    font-family: inherit;
    text-align: left;
  }
  .kloak-bento-mini-tile:hover {
    background: rgba(109, 74, 255, 0.16);
    border-color: rgba(109, 74, 255, 0.4);
    color: #FFFFFF;
    transform: translateY(-1px);
  }
  .kloak-bento-mini-left {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .kloak-bento-mini-icon {
    font-size: 10px;
    line-height: 1;
  }
  .kloak-bento-mini-label {
    font-size: 9px;
    font-weight: 700;
    white-space: nowrap;
  }
  .kloak-bento-mini-arrow {
    font-size: 9px;
    color: #7A758B;
  }

  /* \u2500\u2500 Micro AI Status Footer \u2500\u2500 */
  .kloak-bento-micro-ai {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 3px 6px;
    font-size: 8.5px;
    color: #8C8899;
    border-top: 1px solid rgba(255, 255, 255, 0.04);
  }
  .kloak-bento-ai-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: #34D399;
    font-weight: 600;
  }
  .kloak-bento-ai-dot {
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: #10B981;
    box-shadow: 0 0 4px #10B981;
  }
  .kloak-bento-ai-dot.amber { background: #F59E0B; box-shadow: 0 0 4px #F59E0B; }
  .kloak-bento-ai-dot.red { background: #EF4444; box-shadow: 0 0 4px #EF4444; }

  /* \u2500\u2500 Smart Unlock & Reveal Animations \u2500\u2500 */
  @keyframes bentoRevealIn {
    0% { opacity: 0; transform: translateY(12px) scale(0.97); filter: blur(3px); }
    60% { opacity: 1; transform: translateY(-2px) scale(1.01); filter: blur(0px); }
    100% { opacity: 1; transform: translateY(0) scale(1); filter: blur(0px); }
  }
  @keyframes bentoUnlockPulse {
    0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.6); border-color: #10B981; }
    50% { box-shadow: 0 0 18px 4px rgba(16, 185, 129, 0.4); border-color: #10B981; }
    100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); border-color: rgba(109, 74, 255, 0.35); }
  }
  @keyframes bentoBadgeFlip {
    0% { transform: rotateX(90deg); opacity: 0; }
    100% { transform: rotateX(0deg); opacity: 1; }
  }
  .kloak-bento-reveal { animation: bentoRevealIn 0.36s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
  .kloak-bento-unlock-success { animation: bentoUnlockPulse 0.4s ease-out forwards; }
  .kloak-bento-badge-flip { animation: bentoBadgeFlip 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards; }

  /* \u2500\u2500 Toast Notification \u2500\u2500 */
  .kloak-toast {
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: #14121F;
    border: 1px solid #10B981;
    border-radius: 6px;
    padding: 8px 12px;
    color: #FFFFFF;
    font-size: 11px;
    font-weight: 500;
    box-shadow: 0 8px 24px rgba(0,0,0,0.6);
    z-index: 2147483647;
    animation: kloakPop 0.15s ease;
  }
`;
  function showToastNotification(text) {
    const root = ensureShadowRoot();
    const existing = root.getElementById("kloak-toast-msg");
    if (existing) existing.remove();
    const toast = document.createElement("div");
    toast.id = "kloak-toast-msg";
    toast.className = "kloak-toast";
    toast.textContent = text;
    root.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3500);
  }
  function refreshBentoPopupWithAnimation(input) {
    if (!activePopup) return;
    const lockedCard = activePopup.querySelector(".kloak-bento-card");
    const touchText = activePopup.querySelector("#bento-touch-text");
    if (lockedCard) {
      lockedCard.classList.add("kloak-bento-unlock-success");
      if (touchText) touchText.textContent = "\u2713 Unlocked!";
      lockedCard.style.borderColor = "#10B981";
      lockedCard.style.background = "rgba(16, 185, 129, 0.12)";
    }
    chrome.runtime.sendMessage({ type: "GET_CREDENTIALS", url: window.location.href }, (credRes) => {
      const newItems = credRes && Array.isArray(credRes.items) ? credRes.items : [];
      cachedCredentialsForSite = newItems;
      chrome.runtime.sendMessage({ type: "SEARCH_VAULT", query: "" }, (vaultRes) => {
        if (vaultRes && Array.isArray(vaultRes.items)) {
          allVaultItems = vaultRes.items;
        }
        const effectiveItems = resolveFallbackSiteItems(input, newItems);
        setTimeout(() => {
          buildPopupUI(effectiveItems, input, true, true);
          showToastNotification(`\u2713 Vault unlocked \u2022 ${effectiveItems.length} credential${effectiveItems.length === 1 ? "" : "s"} available`);
        }, 180);
      });
    });
  }
  function isRegistrationOrSignupPage() {
    const url = window.location.href.toLowerCase();
    const signupUrlPatterns = ["signup", "sign-up", "register", "registration", "create-account", "join", "new-user", "get-started", "enroll", "auth/register", "new_account", "password_reset", "reset_password"];
    if (signupUrlPatterns.some((p) => url.includes(p))) return true;
    const pageText = (document.title + " " + (document.querySelector('h1, h2, h3, h4, form, [role="form"], main, #app, #root')?.textContent || "")).toLowerCase();
    const signupTextPatterns = ["create account", "create your account", "create an account", "sign up", "signup", "register", "registration", "new to", "join today", "set up your password", "create new password", "new password"];
    if (signupTextPatterns.some((p) => pageText.includes(p))) return true;
    const passwordInputs = Array.from(document.querySelectorAll('input[type="password"]')).filter((i) => isVisible(i));
    if (passwordInputs.length >= 2) return true;
    if (passwordInputs.some((p) => (p.autocomplete || "").toLowerCase() === "new-password" || (p.name || "").toLowerCase().includes("confirm") || (p.id || "").toLowerCase().includes("confirm"))) return true;
    return false;
  }
  function analyzePageContext(focusedInput) {
    const allInputs = Array.from(document.querySelectorAll("input")).filter((el) => isVisible(el));
    const recoveryInputs = allInputs.filter((input) => {
      const type = (input.type || "").toLowerCase();
      if (type === "hidden" || type === "submit" || type === "checkbox") return false;
      return isRecoveryCodeInput(input);
    });
    const hasRecoveryField = recoveryInputs.length > 0;
    const otpInputs = allInputs.filter((input) => {
      if (recoveryInputs.includes(input)) return false;
      return isOtpInput(input);
    });
    const hasOtpField = otpInputs.length > 0;
    const passwordInputs = allInputs.filter((i) => (i.type || "").toLowerCase() === "password");
    const usernameInputs = allInputs.filter((i) => {
      const type = (i.type || "").toLowerCase();
      return type !== "password" && type !== "hidden" && type !== "submit" && type !== "button" && type !== "checkbox" && !isSearchOrNonCredentialInput(i) && !otpInputs.includes(i) && !recoveryInputs.includes(i);
    });
    const hasUsernameField = usernameInputs.length > 0;
    const usernameInput = usernameInputs[0];
    const isUsernameFilled = !!(usernameInput && usernameInput.value.trim().length > 0);
    const usernameValue = usernameInput ? usernameInput.value.trim() : "";
    const hasPasswordField = passwordInputs.length > 0;
    const passwordInput = passwordInputs[0];
    const isPasswordFilled = !!(passwordInput && passwordInput.value.length > 0);
    const pageText = (document.title + " " + (document.querySelector('h1, h2, h3, h4, form, [role="form"], main')?.textContent || "")).toLowerCase();
    const isTwoStepPage = hasOtpField || /(two-factor|2-step|two-step|verification code|authenticator|enter the 6-digit|security code)/i.test(pageText);
    const focusedIsRecovery = isRecoveryCodeInput(focusedInput);
    const focusedIsOtp = !focusedIsRecovery && isOtpInput(focusedInput);
    let contextSummary = "Login form ready";
    let contextTag = "READY";
    if (focusedIsRecovery || hasRecoveryField && !hasPasswordField && !focusedIsOtp) {
      contextSummary = "Recovery / backup code input detected";
      contextTag = "RECOVERY";
    } else if (focusedIsOtp || hasOtpField || isTwoStepPage && !hasPasswordField) {
      contextSummary = "2FA verification input detected";
      contextTag = "2FA ACTIVE";
    } else if (isUsernameFilled && !isPasswordFilled) {
      const displayUser = usernameValue.length > 14 ? usernameValue.slice(0, 12) + "\u2026" : usernameValue;
      contextSummary = `Username detected (${displayUser})`;
      contextTag = "MATCHED";
    } else if (isUsernameFilled && isPasswordFilled) {
      contextSummary = "Credentials entered on page";
      contextTag = "FILLED";
    } else if (hasPasswordField) {
      contextSummary = "Login & Password fields ready";
      contextTag = "AUTOFILL";
    }
    return {
      hasOtpField,
      otpInputs,
      hasRecoveryField,
      recoveryInputs,
      hasUsernameField,
      isUsernameFilled,
      usernameValue,
      hasPasswordField,
      isPasswordFilled,
      isTwoStepPage,
      contextSummary,
      contextTag
    };
  }
  var activeTotpInterval = null;
  function calculatePopupPosition(rect, estimatedHeight = 200) {
    const popupWidth = 316;
    let left = rect.left;
    if (left + popupWidth > window.innerWidth - 10) {
      left = window.innerWidth - popupWidth - 10;
    }
    if (left < 10) left = 10;
    let top = rect.bottom + 4;
    if (top + estimatedHeight > window.innerHeight && rect.top - estimatedHeight > 10) {
      top = rect.top - estimatedHeight - 4;
    }
    return { top, left };
  }
  function updateActivePopupPosition() {
    if (!activePopup || !currentTargetInput) return;
    const rect = currentTargetInput.getBoundingClientRect();
    const height = activePopup.offsetHeight || 200;
    const { top, left } = calculatePopupPosition(rect, height);
    activePopup.style.top = `${top}px`;
    activePopup.style.left = `${left}px`;
  }
  async function generateTOTP(base32Secret) {
    const base32Chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const cleanSecret = base32Secret.replace(/\s+/g, "").toUpperCase();
    let bits = 0, value = 0;
    const bytes = [];
    for (const char of cleanSecret) {
      if (char === "=") continue;
      const charIdx = base32Chars.indexOf(char);
      if (charIdx === -1) continue;
      value = value << 5 | charIdx;
      bits += 5;
      if (bits >= 8) {
        bytes.push(value >>> bits - 8 & 255);
        bits -= 8;
      }
    }
    const keyBuffer = new Uint8Array(bytes);
    const counter = Math.floor(Date.now() / 1e3 / 30);
    const counterBuffer = new ArrayBuffer(8);
    const counterView = new DataView(counterBuffer);
    counterView.setUint32(4, counter, false);
    const cryptoKey = await crypto.subtle.importKey("raw", keyBuffer, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
    const hmac = new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, counterBuffer));
    const offset = hmac[hmac.length - 1] & 15;
    const code = ((hmac[offset] & 127) << 24 | hmac[offset + 1] << 16 | hmac[offset + 2] << 8 | hmac[offset + 3]) % 1e6;
    return code.toString().padStart(6, "0");
  }
  function isRecoveryCodeLine(line) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith("//")) return false;
    const lower = trimmed.toLowerCase();
    if (lower.startsWith("note:") || lower.startsWith("imported from ") || lower.startsWith("import via ") || lower.startsWith("discovered from ")) {
      return false;
    }
    const tokens = trimmed.split(/\s+/).filter(Boolean);
    if (tokens.length === 1) {
      return /^[a-zA-Z0-9]{4,}(-[a-zA-Z0-9]{2,})*$/.test(tokens[0]);
    }
    if (tokens.length <= 4 && tokens.every((t) => /^[a-zA-Z0-9]{2,8}(-[a-zA-Z0-9]{2,8})*$/.test(t))) {
      const hasDigitOrShortFixed = tokens.some((t) => /\d/.test(t)) || tokens.every((t) => t.length === tokens[0].length && t.length >= 4);
      return hasDigitOrShortFixed;
    }
    return false;
  }
  function isRecoveryCodeNote(item) {
    if (!item) return false;
    const tags = item.tags || [];
    if (tags.some((t) => /recovery/i.test(t))) return true;
    if (Array.isArray(item.usedRecoveryCodes) && item.usedRecoveryCodes.length > 0) return true;
    const lowerTitle = (item.title || "").toLowerCase();
    if (lowerTitle.includes("recovery code") || lowerTitle.includes("recovery codes") || lowerTitle.includes("backup code") || lowerTitle.includes("backup codes") || lowerTitle.includes("recovery key") || lowerTitle.includes("recovery keys") || lowerTitle.includes("emergency kit") || lowerTitle.includes("2fa backup") || lowerTitle.includes("recovery")) {
      return true;
    }
    const notes = item.notes || "";
    if (notes) {
      if (/recovery code|backup code/i.test(notes)) return true;
      const lines = notes.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0 && !l.startsWith("#") && !l.startsWith("//"));
      const codeCount = lines.filter((l) => isRecoveryCodeLine(l)).length;
      if (codeCount >= 2 && (lines.length <= 40 || codeCount >= 4)) {
        return true;
      }
    }
    return false;
  }
  function getRecoveryCodesList(noteItem) {
    if (!noteItem || !noteItem.notes) return [];
    const lines = noteItem.notes.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0 && !l.startsWith("#") && !l.startsWith("//") && !l.toLowerCase().startsWith("note:"));
    const codeLines = lines.filter((l) => isRecoveryCodeLine(l));
    if (codeLines.length > 0) return codeLines;
    if (isRecoveryCodeNote(noteItem)) {
      return lines.filter((l) => !/^(imported from|import via|discovered from)\b/i.test(l));
    }
    return [];
  }
  function findAssociatedRecoveryNote(item, allItems) {
    if (!item) return null;
    if (getRecoveryCodesList(item).length > 0 && (isRecoveryCodeNote(item) || item.tags && item.tags.some((t) => /recovery/i.test(t)))) {
      return item;
    }
    if (!allItems || allItems.length === 0) return null;
    const brandTerms = [];
    if (item.title) {
      const cleanTitle = item.title.replace(/\([^)]*\)/g, "").trim();
      const parts = cleanTitle.split(/[\s\-–—:|/]+/).filter((p) => p.length >= 3);
      for (const p of parts) {
        brandTerms.push(p.toLowerCase());
      }
    }
    if (item.urls && item.urls.length > 0) {
      try {
        const urlStr = item.urls[0].startsWith("http") ? item.urls[0] : `https://${item.urls[0]}`;
        const host = new URL(urlStr).hostname.replace(/^www\./, "");
        const sld = host.split(".")[0];
        if (sld && sld.length >= 3 && !brandTerms.includes(sld.toLowerCase())) {
          brandTerms.push(sld.toLowerCase());
        }
      } catch {
      }
    }
    try {
      const host = window.location.hostname.replace(/^www\./, "");
      const sld = host.split(".")[0];
      if (sld && sld.length >= 3 && !brandTerms.includes(sld.toLowerCase())) {
        brandTerms.push(sld.toLowerCase());
      }
    } catch {
    }
    const recoveryNotes = allItems.filter((i) => isRecoveryCodeNote(i));
    if (recoveryNotes.length === 0) return null;
    for (const note of recoveryNotes) {
      const noteTitle = (note.title || "").toLowerCase();
      for (const term of brandTerms) {
        if (noteTitle.includes(term)) {
          return note;
        }
      }
    }
    return null;
  }
  function buildPopupUI(items, input, isUnlocked = true, animateReveal = false) {
    currentTargetInput = input;
    const root = ensureShadowRoot();
    if (activePopup) {
      if (activeTotpInterval) {
        clearInterval(activeTotpInterval);
        activeTotpInterval = null;
      }
      if (activeLockedPollTimer) {
        clearInterval(activeLockedPollTimer);
        activeLockedPollTimer = null;
      }
      activePopup.remove();
      activePopup = null;
    }
    const container = document.createElement("div");
    container.className = "kloak-popup";
    const rect = input.getBoundingClientRect();
    const isSignup = isRegistrationOrSignupPage();
    const pageContext = analyzePageContext(input);
    const firstItemHasTotp = items.length > 0 && Boolean(items[0]?.totpSecret);
    const firstItemRecoveryNote = items.length > 0 ? findAssociatedRecoveryNote(items[0], allVaultItems) : null;
    const firstItemHasRecovery = Boolean(firstItemRecoveryNote);
    let estimatedHeight = 185;
    if (!isUnlocked) {
      estimatedHeight = 210;
    } else if (isSignup) {
      estimatedHeight = 160;
    } else if (items.length > 0) {
      if (firstItemHasRecovery) {
        estimatedHeight = 185 + 60 + 130;
      } else if (firstItemHasTotp) {
        estimatedHeight = 185 + 60;
      } else {
        estimatedHeight = 185;
      }
    }
    const { top, left } = calculatePopupPosition(rect, estimatedHeight);
    container.style.top = `${top}px`;
    container.style.left = `${left}px`;
    ensureShadowStyle(root, "kloak-popup-style", POPUP_STYLES, true);
    const hostname = window.location.hostname.replace(/^www\./, "");
    if (!currentGeneratedPassword) {
      currentGeneratedPassword = generateRandomPassword(currentPasswordLength);
    }
    const cleanDismiss = () => {
      if (activeTotpInterval) {
        clearInterval(activeTotpInterval);
        activeTotpInterval = null;
      }
      if (activeLockedPollTimer) {
        clearInterval(activeLockedPollTimer);
        activeLockedPollTimer = null;
      }
      container.remove();
      activePopup = null;
    };
    const header = document.createElement("div");
    header.className = "kloak-header";
    header.innerHTML = `
    <div class="kloak-brand">
      ${renderKloakLogoSvg("kloak-brand-icon", 16)}
      <span>Kloak (${hostname})</span>
    </div>
    <button class="kloak-close-btn" id="kloak-btn-close" title="Close (Esc)">\u2715</button>
  `;
    container.appendChild(header);
    header.querySelector("#kloak-btn-close")?.addEventListener("click", (e) => {
      e.stopPropagation();
      cleanDismiss();
    });
    const contextBar = document.createElement("div");
    contextBar.className = "kloak-bento-context-bar";
    const tagClass = !isUnlocked ? "kloak-bento-context-tag" : pageContext.hasOtpField || pageContext.hasRecoveryField ? "kloak-bento-context-tag" : "kloak-bento-context-tag info";
    contextBar.innerHTML = `
    <div class="kloak-bento-context-left">
      <span>${!isUnlocked ? "\u{1F512}" : "\u{1F3AF}"}</span>
      <span>${!isUnlocked ? "Kloak Vault is Locked" : pageContext.contextSummary}</span>
    </div>
    <span class="${tagClass} ${animateReveal ? "kloak-bento-badge-flip" : ""}">${!isUnlocked ? "Locked" : pageContext.contextTag}</span>
  `;
    container.appendChild(contextBar);
    const bodyContainer = document.createElement("div");
    bodyContainer.className = `kloak-body ${animateReveal ? "kloak-bento-reveal" : ""}`;
    if (isUnlocked && items.length > 0 && !isSignup) {
      const savedSection = document.createElement("div");
      savedSection.className = "kloak-section";
      items.forEach((item, idx) => {
        const card = document.createElement("div");
        card.className = "kloak-bento-card";
        card.tabIndex = 0;
        const itemId = item.id || `item-${idx}`;
        const isRevealed = !!isRevealingPasswordMap[itemId];
        const displayPassword = item.password || "";
        const maskedPassword = "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022";
        const hasTotp = !!item.totpSecret;
        const matchedRecovery = findAssociatedRecoveryNote(item, allVaultItems);
        const recoveryCodes = matchedRecovery ? getRecoveryCodesList(matchedRecovery) : [];
        let riskGaugeHtml = "";
        if (item.password) {
          const risk = evaluateCredentialRisk(item, items);
          riskGaugeHtml = `
          <div class="kloak-bento-risk-ring" title="${risk.label}: ${risk.score}% (${risk.entropyBits} bits entropy)" style="display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
            ${renderCircumferenceSvg(risk.score, risk.color, 20, 2.2)}
          </div>
        `;
        }
        card.innerHTML = `
        <div class="kloak-bento-card-top">
          <div class="kloak-bento-id-group">
            <div class="kloak-bento-avatar"></div>
            <span class="kloak-bento-title">${item.title || hostname}</span>
            <span class="kloak-bento-service-tag">\u2022 ${hostname}</span>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            ${riskGaugeHtml}
            <button class="kloak-bento-fill-all-btn" id="fill-all-btn-${itemId}" title="1-Click Fill All Credentials">
              <span>\u26A1</span>
              <span class="btn-fill-text">Fill All</span>
            </button>
          </div>
        </div>

        ${item.username || displayPassword ? `
        <div class="kloak-bento-inputs">
          ${item.username ? `
          <!-- Horizontal Textbox 1: Username -->
          <div class="kloak-bento-textbox" id="box-user-${itemId}">
            <span class="kloak-bento-label">USER</span>
            <span class="kloak-bento-val" title="${item.username}">${item.username}</span>
            <div class="kloak-bento-actions">
              <button class="kloak-bento-btn fill-btn" id="fill-user-btn-${itemId}" title="Fill Username Only">\u26A1 Fill</button>
              <button class="kloak-bento-btn" id="copy-user-btn-${itemId}" title="Copy Username">\u{1F4CB}</button>
            </div>
          </div>
          ` : ""}

          ${displayPassword ? `
          <!-- Horizontal Textbox 2: Password -->
          <div class="kloak-bento-textbox" id="box-pwd-${itemId}">
            <span class="kloak-bento-label">PASS</span>
            <span class="kloak-bento-val mono ${isRevealed ? "revealed" : ""}" id="pwd-val-${itemId}">
              ${isRevealed ? displayPassword : maskedPassword}
            </span>
            <div class="kloak-bento-actions">
              <button class="kloak-bento-btn" id="reveal-btn-${itemId}" title="${isRevealed ? "Hide Password" : "Show Password"}">
                ${isRevealed ? "\u{1F648}" : "\u{1F441}\uFE0F"}
              </button>
              <button class="kloak-bento-btn fill-btn" id="fill-pwd-btn-${itemId}" title="Fill Password Only">\u26A1 Fill</button>
              <button class="kloak-bento-btn" id="copy-pwd-btn-${itemId}" title="Copy Password">\u{1F4CB}</button>
            </div>
          </div>
          ` : ""}
        </div>
        ` : ""}

        <!-- Bento Authenticator Container (When item has totpSecret) -->
        ${hasTotp ? `
          <!-- 1. Authenticator container: live TOTP code, auto-copies when clicked -->
          <div class="kloak-bento-auth-container" id="bento-auth-container-${itemId}" title="Click to copy live 2FA code">
            <div class="kloak-bento-auth-left">
              <svg class="kloak-bento-auth-icon" viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/></svg>
              <div style="display: flex; flex-direction: column;">
                <span class="kloak-bento-auth-title">Authenticator</span>
                <span class="kloak-bento-auth-code" id="bento-auth-code-${itemId}">------</span>
              </div>
            </div>
            <div class="kloak-bento-auth-right">
              <span class="kloak-bento-auth-countdown" id="bento-auth-timer-${itemId}">\u23F3 30s</span>
              <span class="kloak-bento-auth-copy-pill" id="bento-auth-copy-${itemId}">Copy</span>
            </div>
          </div>
        ` : pageContext.hasOtpField && (!matchedRecovery || recoveryCodes.length === 0) ? `
          <div class="kloak-bento-textbox" id="box-totp-${itemId}">
            <span class="kloak-bento-label totp">2FA Code</span>
            <span class="kloak-bento-val" style="color: #8C8899; font-size: 9px;">No 2FA secret saved in vault</span>
            <div class="kloak-bento-actions">
              <button class="kloak-bento-btn" id="copy-user-btn-fallback-${itemId}" title="Fill Username">\u{1F464} User</button>
            </div>
          </div>
        ` : ""}

        <!-- Bento Recovery Codes Container (When recovery codes exist) -->
        ${matchedRecovery && recoveryCodes.length > 0 ? `
          <div class="kloak-bento-recovery-container" id="bento-recovery-container-${itemId}">
            <div class="kloak-bento-recovery-header">
              <div class="kloak-bento-recovery-title-group">
                <svg viewBox="0 0 24 24" style="width: 12px; height: 12px; fill: #10B981;"><path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/></svg>
                <span class="kloak-bento-recovery-title">Recovery Codes</span>
              </div>
              <span class="kloak-bento-recovery-badge" id="bento-recovery-badge-${itemId}">${recoveryCodes.length} Codes</span>
            </div>
            <div class="kloak-bento-recovery-list" id="bento-recovery-list-${itemId}">
              ${recoveryCodes.map((c, cIdx) => `
                <div class="kloak-bento-recovery-item" data-index="${cIdx}" id="rec-item-${itemId}-${cIdx}">
                  <input type="checkbox" class="kloak-bento-recovery-checkbox" data-index="${cIdx}" id="rec-check-${itemId}-${cIdx}">
                  <span class="kloak-bento-recovery-code" data-code="${c}" data-index="${cIdx}" title="Click to fill or copy">${c}</span>
                  <button class="kloak-bento-recovery-copy" data-code="${c}" data-index="${cIdx}" title="Copy Code">\u{1F4CB}</button>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}
      `;
        const avatarBox = card.querySelector(".kloak-bento-avatar");
        if (avatarBox) {
          renderFavicon(avatarBox, { item, size: 20 });
        }
        const triggerMasterFill = (e) => {
          e.stopPropagation();
          const fillBtn = card.querySelector(`#fill-all-btn-${itemId}`);
          const fillText = fillBtn?.querySelector(".btn-fill-text");
          if (fillBtn) {
            fillBtn.classList.add("filled");
            if (fillText) fillText.textContent = "Filled!";
          }
          const recItemId = matchedRecovery ? matchedRecovery.id || itemId : itemId;
          const storageKey = `recovery_used_${recItemId}`;
          chrome.storage.local.get([storageKey], (res) => {
            const localUsed = res[storageKey] || [];
            const vaultUsed = matchedRecovery && Array.isArray(matchedRecovery.usedRecoveryCodes) ? matchedRecovery.usedRecoveryCodes : [];
            const used = Array.from(/* @__PURE__ */ new Set([...localUsed, ...vaultUsed]));
            injectCredentials(item.username, item.password, input, item.totpSecret, recoveryCodes, storageKey, used, matchedRecovery || item);
          });
          setTimeout(() => {
            cleanDismiss();
          }, 220);
        };
        card.querySelector(`#fill-all-btn-${itemId}`)?.addEventListener("click", triggerMasterFill);
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            triggerMasterFill(e);
          }
        });
        card.querySelector(`#fill-user-btn-${itemId}`)?.addEventListener("click", (e) => {
          e.stopPropagation();
          if (item.username) {
            const userField = pageContext.hasUsernameField ? pageContext.usernameValue ? input : input : input;
            setInputValue(userField, item.username);
            showToastNotification(`\u{1F464} Filled username (${item.username})`);
            setTimeout(() => cleanDismiss(), 180);
          }
        });
        card.querySelector(`#copy-user-btn-${itemId}`)?.addEventListener("click", (e) => {
          e.stopPropagation();
          if (item.username) {
            navigator.clipboard.writeText(item.username);
            const btn = card.querySelector(`#copy-user-btn-${itemId}`);
            if (btn) {
              btn.classList.add("copied");
              btn.textContent = "\u2713";
              setTimeout(() => {
                btn.classList.remove("copied");
                btn.textContent = "\u{1F4CB}";
              }, 1500);
            }
            showToastNotification("\u{1F464} Username copied!");
          }
        });
        card.querySelector(`#fill-pwd-btn-${itemId}`)?.addEventListener("click", (e) => {
          e.stopPropagation();
          if (displayPassword) {
            const allInputs = Array.from(document.querySelectorAll("input")).filter((el) => isVisible(el));
            const pwdField = allInputs.find((i) => (i.type || "").toLowerCase() === "password") || input;
            setInputValue(pwdField, displayPassword);
            showToastNotification("\u{1F511} Filled password");
            setTimeout(() => cleanDismiss(), 180);
          }
        });
        card.querySelector(`#reveal-btn-${itemId}`)?.addEventListener("click", (e) => {
          e.stopPropagation();
          isRevealingPasswordMap[itemId] = !isRevealingPasswordMap[itemId];
          const valEl = card.querySelector(`#pwd-val-${itemId}`);
          const btnEl = card.querySelector(`#reveal-btn-${itemId}`);
          if (isRevealingPasswordMap[itemId]) {
            valEl.textContent = displayPassword;
            valEl.classList.add("revealed");
            btnEl.textContent = "\u{1F648}";
            btnEl.title = "Hide Password";
          } else {
            valEl.textContent = maskedPassword;
            valEl.classList.remove("revealed");
            btnEl.textContent = "\u{1F441}\uFE0F";
            btnEl.title = "Show Password";
          }
        });
        card.querySelector(`#copy-pwd-btn-${itemId}`)?.addEventListener("click", (e) => {
          e.stopPropagation();
          if (displayPassword) {
            navigator.clipboard.writeText(displayPassword);
            const btn = card.querySelector(`#copy-pwd-btn-${itemId}`);
            if (btn) {
              btn.classList.add("copied");
              btn.textContent = "\u2713";
              setTimeout(() => {
                btn.classList.remove("copied");
                btn.textContent = "\u{1F4CB}";
              }, 1500);
            }
            showToastNotification("\u{1F4CB} Password copied!");
          }
        });
        if (hasTotp) {
          let currentTotpToken = "";
          const updateTotpDisplay = (token, secRemaining) => {
            currentTotpToken = token;
            const codeEl = card.querySelector(`#bento-auth-code-${itemId}`);
            const timerEl = card.querySelector(`#bento-auth-timer-${itemId}`);
            if (codeEl) {
              codeEl.textContent = token.length === 6 ? `${token.slice(0, 3)} ${token.slice(3)}` : token;
            }
            if (timerEl) {
              timerEl.textContent = `\u23F3 ${secRemaining}s`;
              timerEl.classList.toggle("warn", secRemaining <= 10 && secRemaining > 5);
              timerEl.classList.toggle("danger", secRemaining <= 5);
            }
          };
          const generateAndRefresh = async () => {
            const sec = 30 - Math.floor(Date.now() / 1e3 % 30);
            try {
              const token = await generateTOTP(item.totpSecret);
              updateTotpDisplay(token, sec);
            } catch {
              updateTotpDisplay("------", sec);
            }
          };
          generateAndRefresh();
          activeTotpInterval = setInterval(() => {
            const sec = 30 - Math.floor(Date.now() / 1e3 % 30);
            if (sec === 30 || !currentTotpToken) {
              generateAndRefresh();
            } else {
              const timerEl = card.querySelector(`#bento-auth-timer-${itemId}`);
              if (timerEl) {
                timerEl.textContent = `\u23F3 ${sec}s`;
                timerEl.classList.toggle("warn", sec <= 10 && sec > 5);
                timerEl.classList.toggle("danger", sec <= 5);
              }
            }
          }, 1e3);
          const authContainer = card.querySelector(`#bento-auth-container-${itemId}`);
          authContainer?.addEventListener("click", async (e) => {
            e.stopPropagation();
            let cleanToken = currentTotpToken.replace(/\s+/g, "");
            if (!cleanToken || cleanToken === "------") {
              cleanToken = await generateTOTP(item.totpSecret);
            }
            if (cleanToken) {
              await navigator.clipboard.writeText(cleanToken);
              const copyPill = card.querySelector(`#bento-auth-copy-${itemId}`);
              if (copyPill) {
                copyPill.classList.add("copied");
                copyPill.textContent = "Copied!";
                setTimeout(() => {
                  copyPill.classList.remove("copied");
                  copyPill.textContent = "Copy";
                }, 1600);
              }
              showToastNotification(`\u{1F6E1}\uFE0F 2FA code (${cleanToken}) copied!`);
              if (pageContext.hasOtpField && pageContext.otpInputs.length > 0) {
                if (pageContext.otpInputs.length === 1) {
                  setInputValue(pageContext.otpInputs[0], cleanToken);
                } else {
                  pageContext.otpInputs.forEach((inp, i) => {
                    if (cleanToken[i]) setInputValue(inp, cleanToken[i]);
                  });
                }
                showToastNotification(`\u2728 Filled 2FA code (${cleanToken}) into page!`);
                setTimeout(() => cleanDismiss(), 250);
              }
            }
          });
        }
        if (matchedRecovery && recoveryCodes.length > 0) {
          const recItemId = matchedRecovery.id || itemId;
          const storageKey = `recovery_used_${recItemId}`;
          const recoveryContainer = card.querySelector(`#bento-recovery-container-${itemId}`);
          if (recoveryContainer) {
            const applyUsedState = (used) => {
              const usedSet = new Set(used);
              recoveryCodes.forEach((_, cIdx) => {
                const itemRow = recoveryContainer.querySelector(`#rec-item-${itemId}-${cIdx}`);
                const checkbox = recoveryContainer.querySelector(`#rec-check-${itemId}-${cIdx}`);
                const isUsed = usedSet.has(cIdx);
                if (checkbox) checkbox.checked = isUsed;
                itemRow?.classList.toggle("used", isUsed);
              });
              const badge = recoveryContainer.querySelector(`#bento-recovery-badge-${itemId}`);
              if (badge) {
                const validCount = recoveryCodes.filter((_, cIdx) => usedSet.has(cIdx)).length;
                const remaining = Math.max(0, recoveryCodes.length - validCount);
                badge.textContent = `${remaining}/${recoveryCodes.length} Left`;
              }
            };
            chrome.storage.local.get([storageKey], (res) => {
              const localUsed = Array.isArray(res[storageKey]) ? res[storageKey] : [];
              const vaultUsed = Array.isArray(matchedRecovery.usedRecoveryCodes) ? matchedRecovery.usedRecoveryCodes : [];
              const used = Array.from(/* @__PURE__ */ new Set([...localUsed, ...vaultUsed])).filter((i) => i >= 0 && i < recoveryCodes.length).sort((a, b) => a - b);
              applyUsedState(used);
            });
            recoveryContainer.querySelectorAll(".kloak-bento-recovery-checkbox").forEach((cb) => {
              cb.addEventListener("click", (e) => {
                e.stopPropagation();
              });
              cb.addEventListener("change", (e) => {
                e.stopPropagation();
                const checkedIndices = [];
                recoveryContainer.querySelectorAll(".kloak-bento-recovery-checkbox").forEach((box) => {
                  if (box.checked) {
                    const idx2 = parseInt(box.dataset.index || "-1", 10);
                    if (idx2 >= 0) checkedIndices.push(idx2);
                  }
                });
                checkedIndices.sort((a, b) => a - b);
                applyUsedState(checkedIndices);
                markRecoveryCodeUsedAndSync(matchedRecovery, storageKey, checkedIndices);
              });
            });
            recoveryContainer.querySelectorAll(".kloak-bento-recovery-code, .kloak-bento-recovery-copy").forEach((el) => {
              el.addEventListener("click", async (e) => {
                e.stopPropagation();
                const codeText = el.getAttribute("data-code") || el.textContent || "";
                const codeIdx = parseInt(el.getAttribute("data-index") || "-1", 10);
                const isCopyBtn = el.classList.contains("kloak-bento-recovery-copy");
                if (codeText) {
                  const clean = codeText.trim();
                  try {
                    await navigator.clipboard.writeText(clean);
                  } catch {
                  }
                  const recTargetField = currentTargetInput && isRecoveryCodeInput(currentTargetInput) && isVisible(currentTargetInput) ? currentTargetInput : pageContext.recoveryInputs.find((r) => isVisible(r));
                  if (!isCopyBtn && recTargetField) {
                    setInputValue(recTargetField, clean);
                    if (codeIdx >= 0) {
                      const checkedIndices = [codeIdx];
                      recoveryContainer.querySelectorAll(".kloak-bento-recovery-checkbox").forEach((box) => {
                        if (box.checked) {
                          const idx2 = parseInt(box.dataset.index || "-1", 10);
                          if (idx2 >= 0) checkedIndices.push(idx2);
                        }
                      });
                      const nextUsed = Array.from(new Set(checkedIndices)).sort((a, b) => a - b);
                      applyUsedState(nextUsed);
                      markRecoveryCodeUsedAndSync(matchedRecovery, storageKey, nextUsed);
                    }
                    showToastNotification(`\u2728 Filled recovery code: ${clean}`);
                    setTimeout(() => cleanDismiss(), 220);
                  } else {
                    showToastNotification(`\u{1F4CB} Copied recovery code: ${clean}`);
                  }
                }
              });
            });
          }
        }
        savedSection.appendChild(card);
      });
      bodyContainer.appendChild(savedSection);
    }
    if (!isUnlocked) {
      if (activeLockedPollTimer) clearInterval(activeLockedPollTimer);
      activeLockedPollTimer = setInterval(() => {
        chrome.runtime.sendMessage({ type: "GET_STATUS" }, (statusRes) => {
          if (statusRes && statusRes.isUnlocked && activePopup && currentTargetInput) {
            if (activeLockedPollTimer) {
              clearInterval(activeLockedPollTimer);
              activeLockedPollTimer = null;
            }
            refreshBentoPopupWithAnimation(currentTargetInput);
          }
        });
      }, 1200);
      const lockedCard = document.createElement("div");
      lockedCard.className = "kloak-bento-card";
      lockedCard.style.padding = "12px 14px";
      lockedCard.style.background = "rgba(24, 24, 34, 0.92)";
      lockedCard.style.border = "1px solid rgba(109, 74, 255, 0.35)";
      lockedCard.style.borderRadius = "10px";
      lockedCard.style.display = "flex";
      lockedCard.style.flexDirection = "column";
      lockedCard.style.gap = "10px";
      lockedCard.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 14px;">\u{1F512}</span>
          <span style="font-size: 12px; font-weight: 600; color: #FFFFFF;">Unlock to Autofill</span>
        </div>
        <span style="font-size: 9.5px; color: #A1A1AA; background: rgba(255,255,255,0.06); padding: 2px 6px; border-radius: 4px;">Touch ID Ready</span>
      </div>

      <button type="button" class="kloak-bento-touch-btn" id="bento-btn-touch-id" title="Touch your Mac's Touch ID sensor to unlock" style="width: 100%; height: 36px; background: linear-gradient(135deg, #6D4AFF 0%, #9333EA 100%); border: none; border-radius: 6px; color: #FFFFFF; font-size: 12px; font-weight: 600; display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; transition: all 0.2s ease; box-shadow: 0 2px 10px rgba(109, 74, 255, 0.4);">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4"/>
          <path d="M14 13.12c0 2.38 0 6.38-1 8.88"/>
          <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02"/>
          <path d="M2 12a10 10 0 0 1 18-6"/>
          <path d="M2 16h.01"/>
          <path d="M21.8 16c.2-2 .131-5.354 0-6"/>
          <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2"/>
          <path d="M8.65 22c.21-.66.45-1.32.57-2"/>
          <path d="M9 6.8a6 6 0 0 1 9 5.2v2"/>
        </svg>
        <span id="bento-touch-text">Unlock with Touch ID</span>
      </button>

      <form id="bento-unlock-form" style="display: flex; gap: 6px; margin: 0; align-items: center;">
        <input type="password" id="bento-pwd-input" placeholder="Or Master Password" style="flex: 1; height: 28px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); border-radius: 6px; color: #FFFFFF; font-size: 11px; padding: 0 8px; outline: none;">
        <button type="submit" id="bento-pwd-btn" style="height: 28px; padding: 0 10px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.18); border-radius: 6px; color: #FFFFFF; font-size: 11px; font-weight: 500; cursor: pointer;">Unlock</button>
      </form>
      <div id="bento-unlock-err" style="display: none; color: #F87171; font-size: 10px; line-height: 1.2;"></div>
    `;
      bodyContainer.appendChild(lockedCard);
      const touchBtn = lockedCard.querySelector("#bento-btn-touch-id");
      const touchText = lockedCard.querySelector("#bento-touch-text");
      const errEl = lockedCard.querySelector("#bento-unlock-err");
      const unlockForm = lockedCard.querySelector("#bento-unlock-form");
      const pwdInput = lockedCard.querySelector("#bento-pwd-input");
      touchBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        if (errEl) errEl.style.display = "none";
        if (touchText) touchText.textContent = "Touch Sensor...";
        touchBtn.disabled = true;
        chrome.runtime.sendMessage({ type: "UNLOCK_WITH_TOUCH_ID" }, (res) => {
          touchBtn.disabled = false;
          if (touchText) touchText.textContent = "Unlock with Touch ID";
          if (res && res.success) {
            refreshBentoPopupWithAnimation(input);
          } else {
            if (errEl) {
              errEl.textContent = res?.error || "Touch ID failed or was cancelled.";
              errEl.style.display = "block";
            }
          }
        });
      });
      unlockForm?.addEventListener("submit", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const pwd = pwdInput?.value || "";
        if (!pwd) return;
        if (errEl) errEl.style.display = "none";
        chrome.runtime.sendMessage({ type: "UNLOCK_VAULT", password: pwd }, (res) => {
          if (res && res.success) {
            refreshBentoPopupWithAnimation(input);
          } else {
            if (errEl) {
              errEl.textContent = res?.error || "Incorrect master password.";
              errEl.style.display = "block";
            }
          }
        });
      });
    } else {
      if (activeLockedPollTimer) {
        clearInterval(activeLockedPollTimer);
        activeLockedPollTimer = null;
      }
    }
    if (isSignup) {
      const banner = document.createElement("div");
      banner.className = "kloak-notice-badge";
      banner.innerHTML = `<span>\u2728 Registration Form</span> \u2022 Auto-generate strong password`;
      bodyContainer.appendChild(banner);
    }
    const shelfSection = document.createElement("div");
    shelfSection.className = "kloak-bento-shelf";
    shelfSection.innerHTML = `
    <button class="kloak-bento-mini-tile" id="kloak-btn-open-gen" title="Generate Strong Password">
      <div class="kloak-bento-mini-left">
        <span class="kloak-bento-mini-icon">\u26A1</span>
        <span class="kloak-bento-mini-label">${items.length === 0 ? "Gen Pass" : "New Pass"}</span>
      </div>
      <span class="kloak-bento-mini-arrow">\u2197</span>
    </button>
    <button class="kloak-bento-mini-tile" id="kloak-btn-custom-alias" title="Create Protected Email Alias">
      <div class="kloak-bento-mini-left">
        <span class="kloak-bento-mini-icon">\u{1F977}</span>
        <span class="kloak-bento-mini-label">Mask Alias</span>
      </div>
      <span class="kloak-bento-mini-arrow">\u2192</span>
    </button>
  `;
    bodyContainer.appendChild(shelfSection);
    shelfSection.querySelector("#kloak-btn-open-gen")?.addEventListener("click", (e) => {
      e.stopPropagation();
      try {
        chrome.runtime.sendMessage({
          type: "OPEN_EXTENSION_GENERATOR",
          domain: window.location.hostname
        });
      } catch {
      }
      cleanDismiss();
    });
    shelfSection.querySelector("#kloak-btn-custom-alias")?.addEventListener("click", (e) => {
      e.stopPropagation();
      chrome.runtime.sendMessage({
        type: "GENERATE_PROTECTED_ALIAS",
        url: window.location.href,
        domain: hostname
      }, (res) => {
        if (res && res.success) {
          const allInputs = Array.from(document.querySelectorAll("input")).filter((el) => isVisible(el));
          let targetField = null;
          if (input.type !== "password") {
            targetField = input;
          } else {
            const userCandidate = allInputs.find((i) => i.type !== "password" && isCredentialField(i));
            if (userCandidate) targetField = userCandidate;
          }
          if (targetField) {
            setInputValue(targetField, res.aliasEmail);
          }
          try {
            navigator.clipboard.writeText(res.aliasEmail);
          } catch {
          }
          showToastNotification(`\u{1F6E1}\uFE0F Alias (${res.aliasEmail}) autofilled & copied!`);
          cleanDismiss();
        }
      });
    });
    const microAi = document.createElement("div");
    microAi.className = "kloak-bento-micro-ai";
    microAi.innerHTML = `
    <span>Kloak Security</span>
    <div class="kloak-bento-ai-pill">
      <span class="kloak-bento-ai-dot" id="kloak-bento-ai-dot"></span>
      <span id="kloak-bento-ai-text">0% Risk \u2022 Safe</span>
    </div>
  `;
    bodyContainer.appendChild(microAi);
    const dotEl = microAi.querySelector("#kloak-bento-ai-dot");
    const textEl = microAi.querySelector("#kloak-bento-ai-text");
    if (cachedAiEvaluation) {
      if (dotEl && textEl) {
        const isSafe = cachedAiEvaluation.threatLevel === "VERIFIED_SAFE" || cachedAiEvaluation.riskScore < 30;
        if (isSafe) {
          dotEl.className = "kloak-bento-ai-dot";
          textEl.textContent = "0% Risk \u2022 Verified";
        } else {
          dotEl.className = "kloak-bento-ai-dot amber";
          textEl.textContent = `${cachedAiEvaluation.riskScore}% Risk \u2022 Caution`;
        }
      }
    } else {
      chrome.runtime.sendMessage({ type: "AI_INSPECT_WEBSITE", url: window.location.href }, (res) => {
        if (res && res.evaluation) {
          cachedAiEvaluation = res.evaluation;
          if (dotEl && textEl) {
            const isSafe = res.evaluation.threatLevel === "VERIFIED_SAFE" || res.evaluation.riskScore < 30;
            if (isSafe) {
              dotEl.className = "kloak-bento-ai-dot";
              textEl.textContent = "0% Risk \u2022 Verified";
            } else {
              dotEl.className = "kloak-bento-ai-dot amber";
              textEl.textContent = `${res.evaluation.riskScore}% Risk \u2022 Caution`;
            }
          }
        }
      });
    }
    container.appendChild(bodyContainer);
    root.appendChild(container);
    activePopup = container;
    const handleKeyDown = (e) => {
      if (!activePopup) {
        document.removeEventListener("keydown", handleKeyDown);
        return;
      }
      if (e.key === "Escape") {
        cleanDismiss();
        document.removeEventListener("keydown", handleKeyDown);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    const handleOutsideClick = (e) => {
      const target = e.target;
      if (target !== input && !shadowHost?.contains(target)) {
        cleanDismiss();
        document.removeEventListener("mousedown", handleOutsideClick);
      }
    };
    setTimeout(() => {
      document.addEventListener("mousedown", handleOutsideClick);
    }, 100);
  }
  function resolveFallbackSiteItems(input, baseItems) {
    if (baseItems.length > 0) return baseItems;
    if (!isOtpInput(input) && !isRecoveryCodeInput(input)) return baseItems;
    if (!allVaultItems || allVaultItems.length === 0) return baseItems;
    const host = window.location.hostname.replace(/^www\./, "").toLowerCase();
    const sld = host.split(".")[0];
    if (!sld || sld.length < 3) return baseItems;
    return allVaultItems.filter((it) => {
      const title = (it.title || "").toLowerCase();
      const has2faOrRec = Boolean(it.totpSecret) || isRecoveryCodeNote(it);
      return has2faOrRec && title.includes(sld);
    });
  }
  function triggerCredentialPopupForInput(input) {
    if (!isCredentialField(input)) return;
    currentTargetInput = input;
    chrome.runtime.sendMessage({ type: "GET_CREDENTIALS", url: window.location.href }, (response) => {
      if (response && Array.isArray(response.items)) {
        cachedCredentialsForSite = response.items;
      } else {
        cachedCredentialsForSite = [];
      }
      const isUnlocked = response ? response.isUnlocked !== false : true;
      hasFetchedCredentials = true;
      if (allVaultItems.length === 0 && isUnlocked) {
        chrome.runtime.sendMessage({ type: "SEARCH_VAULT", query: "" }, (vaultRes) => {
          if (vaultRes && Array.isArray(vaultRes.items)) {
            allVaultItems = vaultRes.items;
          }
          const effectiveItems = resolveFallbackSiteItems(input, cachedCredentialsForSite);
          buildPopupUI(effectiveItems, input, isUnlocked);
        });
      } else {
        const effectiveItems = resolveFallbackSiteItems(input, cachedCredentialsForSite);
        buildPopupUI(effectiveItems, input, isUnlocked);
      }
    });
  }
  document.addEventListener("focusin", (e) => {
    const target = e.target;
    if (target && target.tagName === "INPUT" && isCredentialField(target)) {
      triggerCredentialPopupForInput(target);
    }
  });
  document.addEventListener("click", (e) => {
    const target = e.target;
    if (target && target.tagName === "INPUT" && isCredentialField(target)) {
      triggerCredentialPopupForInput(target);
    }
  });
  function updateInFieldIcons() {
    const fields = getAllCredentialInputs();
    const root = ensureShadowRoot();
    fields.forEach((field) => {
      let fieldId = field.getAttribute("data-kloak-id");
      if (!fieldId) {
        fieldId = `field-${Math.random().toString(36).substring(2, 9)}`;
        field.setAttribute("data-kloak-id", fieldId);
      }
      let iconEl = root.getElementById(`kloak-icon-${fieldId}`);
      if (!iconEl) {
        iconEl = document.createElement("div");
        iconEl.id = `kloak-icon-${fieldId}`;
        iconEl.className = "kloak-field-badge";
        iconEl.title = "Kloak: Click to autofill or generate credentials";
        iconEl.innerHTML = renderKloakLogoSvg("", 14);
        iconEl.addEventListener("mousedown", (e) => {
          e.preventDefault();
          e.stopPropagation();
          field.focus();
          triggerCredentialPopupForInput(field);
        });
        root.appendChild(iconEl);
      }
      const rect = field.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && isVisible(field)) {
        iconEl.style.display = "flex";
        const iconSize = 18;
        const top = rect.top + (rect.height - iconSize) / 2;
        const left = rect.right - iconSize - 5;
        iconEl.style.top = `${top}px`;
        iconEl.style.left = `${left}px`;
      } else {
        iconEl.style.display = "none";
      }
    });
  }
  window.addEventListener("scroll", () => {
    if (activePopup && currentTargetInput) {
      requestAnimationFrame(updateActivePopupPosition);
    }
    requestAnimationFrame(updateInFieldIcons);
  }, { passive: true });
  window.addEventListener("resize", () => {
    if (activePopup && currentTargetInput) {
      requestAnimationFrame(updateActivePopupPosition);
    }
    requestAnimationFrame(updateInFieldIcons);
  }, { passive: true });
  function checkThreatShield() {
    chrome.runtime.sendMessage({ type: "CHECK_THREAT", url: window.location.href, includeAi: true }, (res) => {
      if (res && (res.analysis?.isSuspicious || res.aiEvaluation && res.aiEvaluation.riskScore >= 40)) {
        showThreatBanner(res.analysis, res.aiEvaluation, res.connectedAccount);
      }
    });
  }
  function showThreatBanner(analysis, aiEvaluation, connectedAccount) {
    if (document.getElementById("kloak-threat-banner")) return;
    const banner = document.createElement("div");
    banner.id = "kloak-threat-banner";
    banner.style.cssText = `
    position: fixed;
    top: 10px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 2147483647;
    background: linear-gradient(135deg, rgba(24, 16, 16, 0.96), rgba(38, 20, 20, 0.96));
    border: 1px solid rgba(239, 68, 68, 0.6);
    backdrop-filter: blur(16px);
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6), 0 0 20px rgba(239, 68, 68, 0.25);
    border-radius: 10px;
    padding: 10px 14px;
    display: flex;
    align-items: center;
    gap: 12px;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    color: #f3f4f6;
    max-width: 90vw;
    width: auto;
  `;
    const domainDisplay = analysis?.targetDomain || aiEvaluation?.domain || window.location.hostname;
    const riskScore = aiEvaluation?.riskScore || analysis?.riskScore || 65;
    const certDetail = aiEvaluation?.certificate ? `Cert: ${aiEvaluation.certificate.issuerOrg}` : "";
    const domainAge = aiEvaluation?.domainIntel ? `Age: ${aiEvaluation.domainIntel.domainAgeDays}d` : "";
    const reasonSummary = aiEvaluation?.aiSummary || analysis?.reasons?.[0] || "Potential phishing or unverified login form";
    banner.innerHTML = `
    <div style="font-size: 20px; line-height: 1;">\u26A0\uFE0F</div>
    <div style="display: flex; flex-direction: column; gap: 2px;">
      <div style="font-size: 12px; font-weight: 700; color: #fca5a5; display: flex; align-items: center; gap: 6px;">
        Kloak AI Threat Shield (${domainDisplay})
        <span style="font-size: 9px; background: rgba(239, 68, 68, 0.25); border: 1px solid rgba(239, 68, 68, 0.5); padding: 1px 5px; border-radius: 99px; color: #f87171;">Risk: ${riskScore}%</span>
        ${certDetail ? `<span style="font-size: 9px; background: rgba(255,255,255,0.1); padding: 1px 5px; border-radius: 4px; color: #d1d5db;">${certDetail}</span>` : ""}
        ${domainAge ? `<span style="font-size: 9px; background: rgba(255,255,255,0.1); padding: 1px 5px; border-radius: 4px; color: #d1d5db;">${domainAge}</span>` : ""}
      </div>
      <div style="font-size: 10px; color: #d1d5db;">
        ${reasonSummary}
      </div>
    </div>
    <button id="kloak-btn-protect" style="
      background: linear-gradient(135deg, #10b981, #059669);
      color: white;
      border: none;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 10px;
      font-weight: 600;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 5px;
      box-shadow: 0 2px 6px rgba(16, 185, 129, 0.4);
    ">\u{1F6E1}\uFE0F Masked Alias</button>
    <button id="kloak-threat-close" style="
      background: transparent;
      border: none;
      color: #9ca3af;
      font-size: 14px;
      cursor: pointer;
      padding: 3px;
    ">\u2715</button>
  `;
    document.body.appendChild(banner);
    banner.querySelector("#kloak-threat-close")?.addEventListener("click", () => {
      banner.remove();
    });
    banner.querySelector("#kloak-btn-protect")?.addEventListener("click", () => {
      chrome.runtime.sendMessage({
        type: "GENERATE_PROTECTED_ALIAS",
        url: window.location.href,
        domain: domainDisplay
      }, (res) => {
        if (res && res.success) {
          injectCredentials(res.aliasEmail, void 0, currentTargetInput || void 0);
          showToastNotification(`\u{1F6E1}\uFE0F Protected alias (${res.aliasEmail}) autofilled!`);
          banner.remove();
        }
      });
    });
  }
  var SAVE_BAR_STYLES = `
  .kloak-save-bar {
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%) translateY(60px);
    z-index: 2147483647;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 14px;
    background: linear-gradient(135deg, rgba(17, 15, 28, 0.97), rgba(22, 18, 36, 0.97));
    border: 1px solid rgba(109, 74, 255, 0.5);
    border-radius: 12px;
    box-shadow: 0 16px 44px rgba(0,0,0,0.7), 0 0 24px rgba(109, 74, 255, 0.2);
    backdrop-filter: blur(16px);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    min-width: 320px;
    max-width: 480px;
    opacity: 0;
    transition: opacity 0.25s ease, transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    pointer-events: all;
  }
  .kloak-save-bar.visible {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
  .kloak-save-icon {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    filter: drop-shadow(0 2px 6px rgba(109, 74, 255, 0.35));
  }
  .kloak-save-icon svg {
    width: 28px;
    height: 28px;
    border-radius: 7px;
  }
  .kloak-save-text {
    flex: 1;
    min-width: 0;
  }
  .kloak-save-title {
    font-size: 12px;
    font-weight: 700;
    color: #f5f4fb;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .kloak-save-subtitle {
    font-size: 10px;
    color: #9E9AA8;
    margin-top: 1px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .kloak-save-actions {
    display: flex;
    gap: 6px;
    flex-shrink: 0;
  }
  .kloak-save-btn {
    border: none;
    border-radius: 7px;
    padding: 5px 11px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .kloak-save-btn.primary {
    background: linear-gradient(135deg, #6D4AFF, #5038DD);
    color: #fff;
    box-shadow: 0 2px 8px rgba(109, 74, 255, 0.4);
  }
  .kloak-save-btn.primary:hover {
    background: linear-gradient(135deg, #7D5AFF, #6048EE);
    transform: translateY(-1px);
  }
  .kloak-save-btn.secondary {
    background: rgba(255,255,255,0.07);
    color: #A09AB8;
    border: 1px solid rgba(255,255,255,0.12);
  }
  .kloak-save-btn.secondary:hover {
    background: rgba(255,255,255,0.12);
    color: #fff;
  }
  .kloak-save-btn.update {
    background: linear-gradient(135deg, #10B981, #059669);
    color: #fff;
    box-shadow: 0 2px 8px rgba(16, 185, 129, 0.35);
  }
  .kloak-save-btn.update:hover {
    background: linear-gradient(135deg, #34D399, #10B981);
    transform: translateY(-1px);
  }
  .kloak-save-dismiss {
    background: transparent;
    border: none;
    color: #9E9AA8;
    font-size: 16px;
    cursor: pointer;
    padding: 2px 4px;
    line-height: 1;
    border-radius: 4px;
    transition: color 0.15s ease;
    flex-shrink: 0;
  }
  .kloak-save-dismiss:hover { color: #fff; }
`;
  var activeSaveBar = null;
  var saveDismissTimer = null;
  function showSaveBar(opts) {
    const root = ensureShadowRoot();
    if (activeSaveBar) {
      activeSaveBar.remove();
      activeSaveBar = null;
      if (saveDismissTimer) {
        clearTimeout(saveDismissTimer);
        saveDismissTimer = null;
      }
    }
    ensureShadowStyle(root, "kloak-save-bar-style", SAVE_BAR_STYLES);
    const isUpdate = opts.action === "update_password";
    const titleText = isUpdate ? `Update saved password?` : `Save login to Kloak?`;
    const subtitleText = isUpdate ? `${opts.domain} \xB7 ${opts.username || "Password changed"}` : `${opts.domain}${opts.username ? ` \xB7 ${opts.username}` : ""}`;
    const bar = document.createElement("div");
    bar.className = "kloak-save-bar";
    bar.innerHTML = `
    <div class="kloak-save-icon">
      ${renderKloakLogoSvg("", 28)}
    </div>
    <div class="kloak-save-text">
      <div class="kloak-save-title">${titleText}</div>
      <div class="kloak-save-subtitle">${subtitleText}</div>
    </div>
    <div class="kloak-save-actions">
      <button class="kloak-save-btn ${isUpdate ? "update" : "primary"}" id="kloak-save-confirm">
        ${isUpdate ? "\u2713 Update" : "\u{1F4BE} Save"}
      </button>
      <button class="kloak-save-btn secondary" id="kloak-save-never">Never</button>
    </div>
    <button class="kloak-save-dismiss" id="kloak-save-dismiss" title="Dismiss">\u2715</button>
  `;
    root.appendChild(bar);
    activeSaveBar = bar;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        bar.classList.add("visible");
      });
    });
    saveDismissTimer = window.setTimeout(() => dismissSaveBar(), 18e3);
    bar.querySelector("#kloak-save-confirm")?.addEventListener("click", () => {
      if (isUpdate && opts.existingItem) {
        chrome.runtime.sendMessage({
          type: "UPDATE_ITEM",
          item: { ...opts.existingItem, password: opts.password }
        }, () => {
          showToastNotification("\u{1F511} Password updated in Kloak!");
        });
      } else {
        const hostname = opts.domain.replace(/^www\./, "");
        const newItem = {
          type: "login",
          title: hostname.charAt(0).toUpperCase() + hostname.slice(1),
          username: opts.username,
          password: opts.password,
          urls: [window.location.href],
          notes: "",
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        chrome.runtime.sendMessage({ type: "ADD_ITEM", item: newItem }, () => {
          showToastNotification("\u2705 Login saved to Kloak!");
        });
      }
      dismissSaveBar();
    });
    bar.querySelector("#kloak-save-dismiss")?.addEventListener("click", () => dismissSaveBar());
    bar.querySelector("#kloak-save-never")?.addEventListener("click", () => {
      try {
        sessionStorage.setItem(`kloak-never-save-${opts.domain}`, "1");
      } catch {
      }
      dismissSaveBar();
    });
  }
  function dismissSaveBar() {
    if (activeSaveBar) {
      activeSaveBar.classList.remove("visible");
      const bar = activeSaveBar;
      activeSaveBar = null;
      setTimeout(() => bar.remove(), 280);
    }
    if (saveDismissTimer) {
      clearTimeout(saveDismissTimer);
      saveDismissTimer = null;
    }
  }
  var lastCaptured = null;
  var lastSaveCheckUrl = null;
  function captureFormCredentials(form) {
    const passwordFields = Array.from(document.querySelectorAll('input[type="password"]')).filter((el) => isVisible(el));
    if (passwordFields.length === 0) return null;
    const passwordField = passwordFields.find(
      (f) => !/(confirm|repeat|verify|retype)/i.test(f.name + f.id + f.placeholder)
    ) || passwordFields[0];
    const password = passwordField.value.trim();
    if (!password || password.length < 6) return null;
    const ctx = analyzeFormContext(passwordField);
    const usernameField = ctx.usernameFields[0] || getAllCredentialInputs().find((i) => i.type !== "password");
    const username = usernameField?.value.trim() || "";
    return { username, password, capturedAt: Date.now() };
  }
  function triggerSaveCheck(credentials) {
    const url = window.location.href;
    const domain = window.location.hostname.replace(/^www\./, "");
    if (lastSaveCheckUrl === url && Date.now() - (lastCaptured?.capturedAt || 0) < 5e3) return;
    try {
      if (sessionStorage.getItem(`kloak-never-save-${domain}`)) return;
    } catch {
    }
    lastSaveCheckUrl = url;
    lastCaptured = credentials;
    chrome.runtime.sendMessage({
      type: "CHECK_OR_PROMPT_SAVE",
      url,
      username: credentials.username,
      password: credentials.password
    }, (resp) => {
      if (!resp || resp.action === "none") return;
      showSaveBar({
        action: resp.action,
        domain: resp.domain || domain,
        username: resp.username || credentials.username,
        password: resp.password || credentials.password,
        existingItem: resp.item
      });
    });
  }
  function attachFormSubmitListeners() {
    document.addEventListener("submit", (e) => {
      const form = e.target;
      const creds = captureFormCredentials(form);
      if (creds) triggerSaveCheck(creds);
    }, { capture: true });
    document.addEventListener("click", (e) => {
      const target = e.target;
      const isSubmit = target.matches('button[type="submit"], input[type="submit"]') || target.matches('button:not([type="button"])') || target.closest('button[type="submit"], button:not([type="button"])') !== null;
      if (!isSubmit) return;
      setTimeout(() => {
        const creds = captureFormCredentials();
        if (creds) triggerSaveCheck(creds);
      }, 100);
    }, { capture: true });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      const target = e.target;
      if (!target || target.tagName !== "INPUT") return;
      if (!isCredentialField(target)) return;
      setTimeout(() => {
        const creds = captureFormCredentials();
        if (creds) triggerSaveCheck(creds);
      }, 150);
    }, { capture: true });
    let lastKnownUrl = window.location.href;
    const urlCheckInterval = setInterval(() => {
      const currentUrl = window.location.href;
      if (currentUrl !== lastKnownUrl) {
        lastKnownUrl = currentUrl;
        if (lastCaptured && Date.now() - lastCaptured.capturedAt < 8e3) {
          triggerSaveCheck(lastCaptured);
          lastCaptured = null;
        }
        setTimeout(() => {
          lastCaptured = null;
        }, 1e3);
      }
    }, 500);
    window.addEventListener("beforeunload", () => {
      clearInterval(urlCheckInterval);
      if (lastCaptured && Date.now() - lastCaptured.capturedAt < 8e3) {
        triggerSaveCheck(lastCaptured);
      }
    });
  }
  attachFormSubmitListeners();
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "INJECT_CREDENTIALS") {
      injectCredentials(
        message.username,
        message.password,
        void 0,
        message.totpSecret,
        message.recoveryCodes,
        message.recoveryStorageKey,
        message.usedIndices,
        message.recoveryItem
      );
      sendResponse({ success: true });
    } else if (message.type === "INJECT_GENERATED_PASSWORD") {
      if (message.password) {
        const pwds = Array.from(document.querySelectorAll('input[type="password"]')).filter((el) => isVisible(el));
        if (pwds.length > 0) {
          pwds.forEach((p) => setInputValue(p, message.password));
        } else if (currentTargetInput) {
          setInputValue(currentTargetInput, message.password);
        }
        showToastNotification("\u26A1 Generated password filled into page!");
      }
      sendResponse({ success: true });
    } else if (message.type === "THREAT_DETECTED") {
      showThreatBanner(message.analysis, message.aiEvaluation, message.connectedAccount);
      sendResponse({ success: true });
    } else if (message.type === "VAULT_STATE_CHANGED") {
      if (message.isUnlocked && activePopup && currentTargetInput) {
        refreshBentoPopupWithAnimation(currentTargetInput);
      }
      sendResponse({ success: true });
    } else if (message.type === "SESSION_STATUS_ALERT") {
      const currentDomain = extractDomainHost(window.location.href);
      const alertDomain = message.session?.domain || message.alert?.domain || "";
      if (alertDomain && currentDomain && !domainsMatch(currentDomain, alertDomain)) {
        sendResponse({ success: true, ignored: true });
        return;
      }
      if (isCurrentlySigningIn()) {
        dismissSessionAlertBar();
      } else {
        showSessionAlertBar(message.alert, message.session);
        dispatchWebAppSessionUpdate("kloak:session-state", {
          status: message.alert?.severity || message.session?.status || "expiring",
          domain: message.session?.domain,
          expiresAt: message.session?.expiresAt,
          secondsRemaining: message.alert?.secondsRemaining ?? 0,
          reauthMode: message.session?.reauthMode
        });
      }
      sendResponse({ success: true });
    } else if (message.type === "SESSION_DISMISS_ALERT") {
      const currentDomain = extractDomainHost(window.location.href);
      const matchesDomain = !message.domain || !currentDomain || domainsMatch(currentDomain, message.domain);
      const matchesSession = !message.sessionId || message.sessionId === activeSessionId;
      const matchesShared = !message.sharedDedupKey || message.sharedDedupKey === activeSharedDedupKey;
      if (matchesDomain && matchesSession && matchesShared) {
        dismissSessionAlertBar();
      }
      sendResponse({ success: true });
    } else if (message.type === "SESSION_RENEWED") {
      const currentDomain = extractDomainHost(window.location.href);
      const renewedDomain = message.session?.domain || "";
      if (renewedDomain && currentDomain && !domainsMatch(currentDomain, renewedDomain)) {
        sendResponse({ success: true, ignored: true });
        return;
      }
      dismissSessionAlertBar();
      markSiteAuthenticated();
      dispatchWebAppSessionUpdate("kloak:session-renewed", {
        status: "active",
        domain: message.session?.domain,
        expiresAt: message.session?.expiresAt,
        rotated: Boolean(message.rotated)
      });
      showToastNotification(
        message.rotated ? "\u{1F504} Session token refreshed & rotated automatically!" : "\u{1F504} Session refreshed automatically by Kloak!"
      );
      sendResponse({ success: true });
    } else if (message.type === "ARM_ASSISTED_REAUTH") {
      const firstCredInput = getAllCredentialInputs()[0];
      if (firstCredInput) {
        firstCredInput.focus();
        triggerCredentialPopupForInput(firstCredInput);
      }
      sendResponse({ success: true });
    } else if (message.type === "REVALIDATE_SESSION_TOKENS") {
      const tokenInfo = scanPageTokenAndMetaSignals(false);
      sendResponse({ success: true, ...tokenInfo });
    }
  });
  var SESSION_BAR_STYLES = `
  .kloak-session-bar {
    position: fixed;
    top: 16px;
    right: 16px;
    z-index: 2147483647;
    display: flex;
    align-items: center;
    gap: 11px;
    background: linear-gradient(135deg, #1B1829, #13111E);
    border: 1px solid rgba(109, 74, 255, 0.4);
    border-radius: 14px;
    padding: 11px 14px;
    box-shadow: 0 14px 36px rgba(0,0,0,0.65);
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    color: #fff;
    max-width: 440px;
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    animation: kloakSessionSlide 0.24s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .kloak-session-bar.warning { border-color: rgba(245, 158, 11, 0.55); }
  .kloak-session-bar.expired { border-color: rgba(244, 63, 94, 0.65); }
  @keyframes kloakSessionSlide {
    0% { opacity: 0; transform: translateY(-10px) scale(0.97); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
  }
  .kloak-session-badge {
    width: 30px;
    height: 30px;
    border-radius: 9px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    flex-shrink: 0;
    background: rgba(245, 158, 11, 0.16);
    color: #fbbf24;
  }
  .kloak-session-bar.expired .kloak-session-badge {
    background: rgba(244, 63, 94, 0.18);
    color: #fb7185;
  }
  .kloak-session-copy { flex: 1; min-width: 0; }
  .kloak-session-title { font-size: 12.5px; font-weight: 700; color: #f8fafc; }
  .kloak-session-sub { font-size: 11px; color: #a1a1b5; margin-top: 2px; line-height: 1.35; }
  .kloak-session-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .kloak-session-btn {
    border: none;
    border-radius: 8px;
    padding: 6px 10px;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    font-family: inherit;
  }
  .kloak-session-btn.primary { background: linear-gradient(135deg, #6D4AFF, #5238E8); color: #fff; }
  .kloak-session-btn.emerald { background: linear-gradient(135deg, #10B981, #059669); color: #fff; }
  .kloak-session-btn.ghost { background: rgba(255,255,255,0.08); color: #cbd5e1; }
`;
  var activeSessionBar = null;
  var activeSessionId = null;
  var activeSharedDedupKey = null;
  var sessionCountdownTimer = null;
  function dispatchWebAppSessionUpdate(eventName, detail) {
    try {
      window.dispatchEvent(new CustomEvent(eventName, { detail }));
      window.postMessage({ source: "kloak-extension", event: eventName, detail }, window.location.origin);
    } catch {
    }
  }
  var PENDING_SIGNIN_TTL_MS = 10 * 6e4;
  function hasSiteAuthedFlag(domain) {
    try {
      return sessionStorage.getItem(`kloak_site_authed_${domain}`) === "1";
    } catch {
      return false;
    }
  }
  function hasPendingSignInFlag(domain) {
    try {
      const raw = sessionStorage.getItem(`kloak_login_pending_${domain}`);
      if (!raw) return false;
      const ts = parseInt(raw, 10);
      if (!Number.isFinite(ts) || Date.now() - ts > PENDING_SIGNIN_TTL_MS) {
        sessionStorage.removeItem(`kloak_login_pending_${domain}`);
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }
  function getSignInPageSignals() {
    const ctx = analyzePageContext();
    const hasPasswordForm = getAllCredentialInputs().some(
      (i) => (i.type || "").toLowerCase() === "password" && (i.autocomplete || "").toLowerCase() !== "new-password"
    );
    const hasVerificationStep = ctx.hasOtpField || ctx.hasRecoveryField;
    return { ctx, hasPasswordForm, hasVerificationStep };
  }
  function isCurrentlySigningIn() {
    const domain = extractDomainHost(window.location.href);
    const { hasPasswordForm, hasVerificationStep } = getSignInPageSignals();
    return shouldSuppressSessionAlert({
      url: window.location.href,
      hasPasswordForm,
      hasVerificationStep,
      wasAuthed: hasSiteAuthedFlag(domain),
      isPendingSignIn: hasPendingSignInFlag(domain)
    });
  }
  var lastSignInNotifyAt = 0;
  function markSignInAttemptStarted() {
    const domain = extractDomainHost(window.location.href);
    if (!domain) return;
    try {
      sessionStorage.setItem(`kloak_login_pending_${domain}`, String(Date.now()));
      sessionStorage.removeItem(`kloak_site_authed_${domain}`);
    } catch {
    }
    dismissSessionAlertBar();
    const now = Date.now();
    if (now - lastSignInNotifyAt < 3e3) return;
    lastSignInNotifyAt = now;
    chrome.runtime.sendMessage({
      type: "SIGNIN_IN_PROGRESS",
      domain,
      url: window.location.href
    }, () => {
    });
  }
  function promotePendingSignInIfAuthenticated() {
    const domain = extractDomainHost(window.location.href);
    if (!domain || !hasPendingSignInFlag(domain)) return;
    if (isLoginPageUrl(window.location.href)) return;
    const { hasPasswordForm, hasVerificationStep } = getSignInPageSignals();
    if (hasPasswordForm || hasVerificationStep) return;
    try {
      sessionStorage.removeItem(`kloak_login_pending_${domain}`);
    } catch {
    }
    markSiteAuthenticated();
  }
  function markSiteAuthenticated() {
    const domain = extractDomainHost(window.location.href);
    if (!domain) return;
    try {
      sessionStorage.removeItem(`kloak_login_pending_${domain}`);
      sessionStorage.setItem(`kloak_site_authed_${domain}`, "1");
    } catch {
    }
    dismissSessionAlertBar();
    chrome.runtime.sendMessage({
      type: "REPORT_WEBAPP_SESSION",
      url: window.location.href,
      domain,
      signalScope: "tab",
      status: "active",
      source: "item_timer"
    }, () => {
    });
  }
  function getDraftStorageKey() {
    return `kloak_draft_${window.location.origin}${window.location.pathname}`;
  }
  function savePageFormDraft() {
    try {
      const entries = [];
      const fields = document.querySelectorAll("input, textarea");
      fields.forEach((el, idx) => {
        if (el instanceof HTMLInputElement) {
          const type = (el.type || "text").toLowerCase();
          if (["password", "hidden", "submit", "button", "file", "checkbox", "radio"].includes(type)) return;
          const attrs = `${el.name} ${el.id} ${el.autocomplete}`.toLowerCase();
          if (/cc-|card|cvv|csc|ssn|otp|totp|password/.test(attrs)) return;
        }
        const val = el.value;
        if (!val || val.length > 2e4) return;
        const key = el.id || el.name || `field_${idx}`;
        entries.push({ key, value: val });
      });
      if (entries.length > 0) {
        sessionStorage.setItem(getDraftStorageKey(), JSON.stringify({ savedAt: Date.now(), entries }));
      }
    } catch {
    }
  }
  function hasSavedPageDraft() {
    try {
      const raw = sessionStorage.getItem(getDraftStorageKey());
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed?.entries) && parsed.entries.length > 0 && Date.now() - (parsed.savedAt || 0) < 36e5;
    } catch {
      return false;
    }
  }
  function restorePageFormDraft() {
    try {
      const raw = sessionStorage.getItem(getDraftStorageKey());
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed?.entries)) return false;
      let restored = 0;
      const fields = Array.from(document.querySelectorAll("input, textarea"));
      for (const item of parsed.entries) {
        const target = fields.find((el, idx) => (el.id || el.name || `field_${idx}`) === item.key);
        if (target && !target.value) {
          target.value = item.value;
          target.dispatchEvent(new Event("input", { bubbles: true }));
          restored++;
        }
      }
      sessionStorage.removeItem(getDraftStorageKey());
      return restored > 0;
    } catch {
      return false;
    }
  }
  function dismissSessionAlertBar() {
    if (sessionCountdownTimer) {
      clearInterval(sessionCountdownTimer);
      sessionCountdownTimer = null;
    }
    if (activeSessionBar) {
      activeSessionBar.remove();
      activeSessionBar = null;
    }
    activeSessionId = null;
    activeSharedDedupKey = null;
  }
  function showSessionAlertBar(alert, session) {
    if (!alert || isCurrentlySigningIn()) {
      dismissSessionAlertBar();
      return;
    }
    const root = ensureShadowRoot();
    ensureShadowStyle(root, "kloak-session-bar-style", SESSION_BAR_STYLES);
    dismissSessionAlertBar();
    savePageFormDraft();
    activeSessionId = session?.id || alert?.sessionId || null;
    activeSharedDedupKey = alert?.sharedDedupKey || null;
    const isExpired = alert.severity === "expired" || alert.severity === "security_revoked";
    const bar = document.createElement("div");
    bar.className = `kloak-session-bar ${isExpired ? "expired" : "warning"}`;
    let secsLeft = typeof alert.secondsRemaining === "number" ? alert.secondsRemaining : 0;
    const formatClock = (s) => {
      const m = Math.floor(s / 60);
      const rem = s % 60;
      return `${m}:${rem < 10 ? "0" : ""}${rem}`;
    };
    bar.innerHTML = `
    <div class="kloak-session-badge">${isExpired ? "\u{1F512}" : "\u23F1\uFE0F"}</div>
    <div class="kloak-session-copy">
      <div class="kloak-session-title">${alert.severity === "security_revoked" ? "Security Re-Auth Required" : isExpired ? "Session Expired" : "Session Expiring Soon"}</div>
      <div class="kloak-session-sub" id="kloak-session-sub">${alert.message || ""}</div>
    </div>
    <div class="kloak-session-actions">
      ${alert.canOAuthRefresh ? `<button class="kloak-session-btn emerald" id="kloak-session-refresh">Renew</button>` : ""}
      <button class="kloak-session-btn primary" id="kloak-session-reauth">${isExpired ? "Sign Back In" : "Extend"}</button>
      <button class="kloak-session-btn ghost" id="kloak-session-dismiss" title="Dismiss">\u2715</button>
    </div>
  `;
    root.appendChild(bar);
    activeSessionBar = bar;
    if (!isExpired && secsLeft > 0) {
      const subEl = bar.querySelector("#kloak-session-sub");
      sessionCountdownTimer = window.setInterval(() => {
        secsLeft = Math.max(0, secsLeft - 1);
        if (subEl) {
          subEl.textContent = secsLeft > 0 ? `${alert.appTitle || "Site"} expires in ${formatClock(secsLeft)}. Form drafts preserved.` : `${alert.appTitle || "Site"} session expired. Sign back in to continue.`;
        }
        if (secsLeft <= 0 && sessionCountdownTimer) {
          clearInterval(sessionCountdownTimer);
          sessionCountdownTimer = null;
        }
      }, 1e3);
    }
    bar.querySelector("#kloak-session-refresh")?.addEventListener("click", () => {
      chrome.runtime.sendMessage({
        type: "REFRESH_SESSION_OAUTH",
        sessionId: session?.id || alert.sessionId,
        itemId: alert.itemId,
        domain: alert.domain
      }, (res) => {
        if (!res?.success) {
          showToastNotification("\u{1F510} Silent refresh requires interactive sign-in.");
        }
      });
    });
    bar.querySelector("#kloak-session-reauth")?.addEventListener("click", () => {
      savePageFormDraft();
      const firstCred = getAllCredentialInputs()[0];
      if (firstCred) {
        firstCred.focus();
        triggerCredentialPopupForInput(firstCred);
        dismissSessionAlertBar();
      } else if (alert.loginUrl) {
        chrome.runtime.sendMessage({ type: "OPEN_LOGIN_AND_REAUTH", loginUrl: alert.loginUrl });
        dismissSessionAlertBar();
      }
    });
    bar.querySelector("#kloak-session-dismiss")?.addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "DISMISS_SESSION_ALERT", alertId: alert.id });
      dismissSessionAlertBar();
    });
  }
  function scanPageTokenAndMetaSignals(reportToBackground = true) {
    if (!window.location.protocol.startsWith("http") || isCurrentlySigningIn()) {
      return { expMs: null, hasRefreshSibling: false };
    }
    const domain = extractDomainHost(window.location.href);
    const metaEl = document.querySelector('meta[name="kloak-session-expires"]') || document.querySelector('meta[name="session-expires-at"]');
    if (metaEl) {
      const raw = metaEl.getAttribute("content") || "";
      if (raw) {
        const parsedMs = /^\d+$/.test(raw.trim()) ? Date.now() + parseInt(raw.trim(), 10) * 1e3 : Date.parse(raw);
        if (Number.isFinite(parsedMs) && parsedMs > Date.now()) {
          if (reportToBackground) {
            chrome.runtime.sendMessage({
              type: "REPORT_WEBAPP_SESSION",
              url: window.location.href,
              domain,
              signalScope: "tab",
              status: "active",
              source: "webapp_hook",
              expiresAt: new Date(parsedMs).toISOString()
            });
          }
          return { expMs: parsedMs, hasRefreshSibling: false };
        }
      }
    }
    let bestExp = null;
    let bestScope = "store";
    let hasRefreshSibling = false;
    try {
      const nowMs = Date.now();
      const jwtKeys = ["access_token", "id_token", "token", "auth_token", "jwt"];
      const refreshKeys = ["refresh_token", "refreshToken", "oauth_refresh_token"];
      const sources = [
        { store: window.sessionStorage, scope: "tab" },
        { store: window.localStorage, scope: "store" }
      ];
      for (const { store, scope } of sources) {
        if (!store) continue;
        for (const rk of refreshKeys) {
          if (store.getItem(rk)) {
            hasRefreshSibling = true;
            break;
          }
        }
        if (!hasRefreshSibling) {
          for (let i = 0; i < store.length; i++) {
            const keyName = store.key(i) || "";
            if (/(^|[._-])(refresh_?token)($|[._-])/i.test(keyName) && store.getItem(keyName)) {
              hasRefreshSibling = true;
              break;
            }
          }
        }
        for (const k of jwtKeys) {
          const val = store.getItem(k);
          if (!val) continue;
          const expMs = tryExtractJwtExpMs(val);
          if (expMs && expMs > nowMs && (!bestExp || expMs > bestExp)) {
            bestExp = expMs;
            bestScope = scope;
          }
        }
      }
      if (hasRefreshSibling && reportToBackground) {
        chrome.runtime.sendMessage({
          type: "REPORT_WEBAPP_SESSION",
          url: window.location.href,
          domain,
          signalScope: bestScope,
          status: "active",
          source: "jwt_claim",
          authMechanism: "oauth2_oidc",
          clearExpiry: true
        });
      } else if (bestExp && reportToBackground) {
        chrome.runtime.sendMessage({
          type: "REPORT_WEBAPP_SESSION",
          url: window.location.href,
          domain,
          signalScope: bestScope,
          status: "active",
          source: "jwt_claim",
          authMechanism: "oauth2_oidc",
          expiresAt: new Date(bestExp).toISOString()
        });
      }
    } catch {
    }
    return { expMs: bestExp, hasRefreshSibling };
  }
  function checkLoginRedirectOrExpiredPage() {
    if (!window.location.protocol.startsWith("http")) return;
    const domain = extractDomainHost(window.location.href);
    const wasAuthed = hasSiteAuthedFlag(domain);
    const isPendingSignIn = hasPendingSignInFlag(domain);
    const credInputs = getAllCredentialInputs();
    const hasPassword = credInputs.some((i) => (i.type || "").toLowerCase() === "password");
    const bodySnippet = (document.title + " " + (document.body?.innerText || "").slice(0, 1500)).toLowerCase();
    const explicitTimeoutText = /(your\s+session\s+(has\s+)?(expired|timed?\s*out)|you\s+(have\s+been|were)\s+logged\s+out|inactivity\s+timeout)/i.test(bodySnippet);
    if (hasPassword && wasAuthed && !isPendingSignIn && explicitTimeoutText) {
      chrome.runtime.sendMessage({
        type: "REPORT_WEBAPP_SESSION",
        url: window.location.href,
        domain,
        signalScope: "tab",
        status: "expired",
        source: "login_redirect"
      }, (res) => {
        if (res?.session?.reauthMode === "assisted_reauth" && credInputs[0]) {
          triggerCredentialPopupForInput(credInputs[0]);
        }
      });
    } else if (!hasPassword && hasSavedPageDraft()) {
      const ok = restorePageFormDraft();
      if (ok) {
        showToastNotification("\u{1F4DD} Restored your preserved draft after re-authentication!");
      }
    }
  }
  function initWebAppSessionMonitor() {
    window.addEventListener("kloak:session", (evt) => {
      const detail = evt?.detail;
      if (!detail || typeof detail !== "object") return;
      chrome.runtime.sendMessage({
        type: "REPORT_WEBAPP_SESSION",
        url: window.location.href,
        domain: extractDomainHost(window.location.href),
        appTitle: detail.appName || document.title,
        signalScope: "tab",
        status: detail.state === "expired" ? "expired" : detail.state === "expiring" ? "expiring_soon" : "active",
        source: detail.source || "webapp_hook",
        authMechanism: detail.authMechanism || "oauth2_oidc",
        expiresAt: detail.expiresAt,
        ttlSeconds: typeof detail.ttlSeconds === "number" ? detail.ttlSeconds : void 0
      });
    });
    window.addEventListener("message", (event) => {
      if (event.source !== window || !event.data || event.data.source !== "kloak-webapp-session") return;
      const d = event.data;
      chrome.runtime.sendMessage({
        type: "REPORT_WEBAPP_SESSION",
        url: window.location.href,
        domain: extractDomainHost(window.location.href),
        appTitle: d.appName || document.title,
        signalScope: "tab",
        status: d.state === "expired" ? "expired" : d.state === "expiring" ? "expiring_soon" : "active",
        source: d.signalSource || "webapp_hook",
        authMechanism: d.authMechanism,
        expiresAt: d.expiresAt,
        ttlSeconds: typeof d.ttlSeconds === "number" ? d.ttlSeconds : void 0
      });
    });
    document.addEventListener("input", (evt) => {
      const target = evt.target;
      if (target instanceof HTMLInputElement && (target.type || "").toLowerCase() === "password" && (target.autocomplete || "").toLowerCase() !== "new-password") {
        markSignInAttemptStarted();
      }
    }, true);
    document.addEventListener("submit", (evt) => {
      const form = evt.target;
      if (form && form.querySelector('input[type="password"]')) {
        markSignInAttemptStarted();
      }
    }, true);
    let lastHeartbeatSent = 0;
    const sendActivityHeartbeat = () => {
      if (isCurrentlySigningIn()) return;
      const now = Date.now();
      if (now - lastHeartbeatSent < 45e3) return;
      lastHeartbeatSent = now;
      chrome.runtime.sendMessage({ type: "SESSION_HEARTBEAT", url: window.location.href }, () => {
      });
    };
    document.addEventListener("click", sendActivityHeartbeat, { passive: true });
    document.addEventListener("keydown", sendActivityHeartbeat, { passive: true });
    setTimeout(() => {
      promotePendingSignInIfAuthenticated();
      scanPageTokenAndMetaSignals();
      checkLoginRedirectOrExpiredPage();
    }, 600);
    let storageScanDebounce = null;
    window.addEventListener("storage", () => {
      if (storageScanDebounce) clearTimeout(storageScanDebounce);
      storageScanDebounce = window.setTimeout(() => {
        scanPageTokenAndMetaSignals();
      }, 300);
    });
    setInterval(() => {
      promotePendingSignInIfAuthenticated();
    }, 2500);
    window.addEventListener("pageshow", () => {
      if (!window.location.protocol.startsWith("http")) return;
      const domain = extractDomainHost(window.location.href);
      if (isLogoutPageUrl(window.location.href)) {
        try {
          sessionStorage.removeItem(`kloak_site_authed_${domain}`);
          sessionStorage.removeItem(`kloak_login_pending_${domain}`);
        } catch {
        }
        dismissSessionAlertBar();
        chrome.runtime.sendMessage({ type: "SESSION_ENDED", domain, url: window.location.href }, () => {
        });
        return;
      }
      promotePendingSignInIfAuthenticated();
      if (isCurrentlySigningIn()) {
        dismissSessionAlertBar();
      }
      chrome.runtime.sendMessage({ type: "TAB_PAGE_SHOWN", url: window.location.href }, () => {
      });
    });
    window.addEventListener("pagehide", () => {
      if (!window.location.protocol.startsWith("http")) return;
      chrome.runtime.sendMessage({ type: "TAB_PAGE_HIDDEN", url: window.location.href }, () => {
      });
    });
  }
  initWebAppSessionMonitor();
  checkThreatShield();
  var domObserver = new MutationObserver(() => {
    updateInFieldIcons();
  });
  if (document.body) {
    domObserver.observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener("DOMContentLoaded", () => {
      if (document.body) {
        domObserver.observe(document.body, { childList: true, subtree: true });
      }
    });
  }
  setTimeout(updateInFieldIcons, 300);
  setTimeout(updateInFieldIcons, 1e3);
  setInterval(updateInFieldIcons, 2500);
})();
