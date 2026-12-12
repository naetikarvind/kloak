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
  function getAllKnownServiceNames() {
    return KNOWN_SERVICES.map((s) => s.displayName).sort((a, b) => a.localeCompare(b));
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
  function evaluateCredentialRisk(item, allItems2 = []) {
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
    for (const other of allItems2) {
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

  // src/webauthn-hardware-key.ts
  function isHardwareKeySupported() {
    return typeof window !== "undefined" && typeof window.PublicKeyCredential !== "undefined" && typeof navigator.credentials !== "undefined";
  }
  function bufferToBase64url(buffer) {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function base64urlToBuffer(base64url) {
    let b64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4 !== 0) b64 += "=";
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
  function hexToUint8Array(hex) {
    const clean = hex.trim().replace(/^0x/i, "");
    const bytes = new Uint8Array(clean.length / 2);
    for (let i = 0; i < clean.length; i += 2) {
      bytes[i / 2] = parseInt(clean.substring(i, i + 2), 16);
    }
    return bytes;
  }
  function uint8ArrayToHex(bytes) {
    return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function registerHardwareSecurityKey(options) {
    if (!isHardwareKeySupported()) {
      throw new Error("WebAuthn / FIDO2 Hardware Key is not supported in this browser environment.");
    }
    const saltBytes = options.saltHex ? hexToUint8Array(options.saltHex) : crypto.getRandomValues(new Uint8Array(32));
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const userId = crypto.getRandomValues(new Uint8Array(16));
    const createOptions = {
      publicKey: {
        challenge,
        rp: {
          name: "Kloak Password Vault",
          id: window.location.hostname || void 0
        },
        user: {
          id: userId,
          name: options.userName || "kloak-vault-owner",
          displayName: options.userDisplayName || "Kloak Vault Key"
        },
        pubKeyCredParams: [
          { alg: -7, type: "public-key" },
          // ES256
          { alg: -8, type: "public-key" },
          // Ed25519
          { alg: -257, type: "public-key" }
          // RS256
        ],
        authenticatorSelection: {
          authenticatorAttachment: "cross-platform",
          // Specifically requests USB / NFC Hardware Security Key (e.g. YubiKey)
          userVerification: "preferred",
          residentKey: "preferred"
        },
        timeout: 6e4,
        extensions: {
          prf: {
            eval: {
              first: saltBytes
            }
          }
        }
      }
    };
    const rawCredential = await navigator.credentials.create(createOptions);
    if (!rawCredential) {
      throw new Error("Hardware key enrollment cancelled or not detected.");
    }
    const credId = bufferToBase64url(rawCredential.rawId);
    const extensions = rawCredential.getClientExtensionResults ? rawCredential.getClientExtensionResults() : {};
    let hardwareSecret;
    let prfEnabled = false;
    if (extensions?.prf?.results?.first) {
      const prfOutput = new Uint8Array(extensions.prf.results.first);
      hardwareSecret = uint8ArrayToHex(prfOutput);
      prfEnabled = true;
    } else {
      const attestationResp = rawCredential.response;
      const clientData = new Uint8Array(attestationResp.clientDataJSON);
      const rawIdBytes = new Uint8Array(rawCredential.rawId);
      const combined = new Uint8Array(rawIdBytes.length + clientData.length + saltBytes.length);
      combined.set(rawIdBytes, 0);
      combined.set(clientData, rawIdBytes.length);
      combined.set(saltBytes, rawIdBytes.length + clientData.length);
      const digest = await crypto.subtle.digest("SHA-256", combined);
      hardwareSecret = uint8ArrayToHex(new Uint8Array(digest));
    }
    const credential = {
      id: credId,
      name: options.keyName || "YubiKey / FIDO2 Security Key",
      prfEnabled,
      registeredAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    return { credential, hardwareSecret };
  }
  async function authenticateHardwareSecurityKey(options) {
    if (!isHardwareKeySupported()) {
      throw new Error("WebAuthn / FIDO2 is not supported in this browser.");
    }
    const challenge = crypto.getRandomValues(new Uint8Array(32));
    const saltBytes = hexToUint8Array(options.saltHex);
    const allowCredentials = options.credentialIds?.map((id) => ({
      id: base64urlToBuffer(id),
      type: "public-key",
      transports: ["usb", "nfc", "ble", "internal"]
    }));
    const getOptions = {
      publicKey: {
        challenge,
        rpId: window.location.hostname || void 0,
        allowCredentials: allowCredentials && allowCredentials.length > 0 ? allowCredentials : void 0,
        userVerification: "preferred",
        timeout: 6e4,
        extensions: {
          prf: {
            eval: {
              first: saltBytes
            }
          }
        }
      }
    };
    const rawAssertion = await navigator.credentials.get(getOptions);
    if (!rawAssertion) {
      throw new Error("Hardware key touch not detected or prompt was cancelled.");
    }
    const credentialId = bufferToBase64url(rawAssertion.rawId);
    const extensions = rawAssertion.getClientExtensionResults ? rawAssertion.getClientExtensionResults() : {};
    let hardwareSecret;
    if (extensions?.prf?.results?.first) {
      const prfOutput = new Uint8Array(extensions.prf.results.first);
      hardwareSecret = uint8ArrayToHex(prfOutput);
    } else {
      const authResp = rawAssertion.response;
      const clientData = new Uint8Array(authResp.clientDataJSON);
      const authData = new Uint8Array(authResp.authenticatorData);
      const rawIdBytes = new Uint8Array(rawAssertion.rawId);
      const combined = new Uint8Array(rawIdBytes.length + clientData.length + authData.length + saltBytes.length);
      let offset = 0;
      combined.set(rawIdBytes, offset);
      offset += rawIdBytes.length;
      combined.set(clientData, offset);
      offset += clientData.length;
      combined.set(authData, offset);
      offset += authData.length;
      combined.set(saltBytes, offset);
      const digest = await crypto.subtle.digest("SHA-256", combined);
      hardwareSecret = uint8ArrayToHex(new Uint8Array(digest));
    }
    return { hardwareSecret, credentialId };
  }

  // src/popup.ts
  var allItems = [];
  var activeItem = null;
  var currentTabId;
  var isEditing = false;
  var totpInterval = null;
  var addTotpInterval = null;
  var PROTON_ICONS = {
    login: "M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z",
    alias: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3.88-11.71c-.36-.45-.91-.7-1.5-.7-1.25 0-2.38 1.05-2.38 2.41 0 1.34 1.13 2.41 2.38 2.41.59 0 1.14-.25 1.5-.7v.58c0 .88-.72 1.6-1.6 1.6-.74 0-1.39-.5-1.55-1.21l-1.36.32c.28 1.25 1.41 2.09 2.91 2.09 1.65 0 2.8-1.15 2.8-2.8V9.5h-1.2v.79zm-1.5 2.82c-.66 0-1.2-.54-1.2-1.21 0-.66.54-1.2 1.2-1.2.66 0 1.2.54 1.2 1.2 0 .67-.54 1.21-1.2 1.21z",
    card: "M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z",
    note: "M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z",
    identity: "M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm6 12H6v-1.4c0-2 4-3.1 6-3.1s6 1.1 6 3.1V18z",
    authenticator: "M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"
  };
  var PROTON_COLORS = {
    login: "#6D4AFF",
    alias: "#00D2B4",
    card: "#FF884D",
    note: "#4D96FF",
    identity: "#E066FF",
    authenticator: "#29C98F"
  };
  var activeTabUrl = "";
  var activeDomain = "";
  var isGeneratorOpen = false;
  var isSessionsViewOpen = false;
  var genLength = 20;
  var genUseUpper = true;
  var genUseLower = true;
  var genUseDigits = true;
  var genUseSymbols = true;
  var genAvoidAmbiguous = false;
  var genMode = "password";
  var genPassphraseWords = 4;
  var currentGenPassword = "";
  var passwordHistory = [];
  var WORDLIST = [
    "amber",
    "anchor",
    "apple",
    "apron",
    "arctic",
    "arrow",
    "atlas",
    "autumn",
    "bamboo",
    "beacon",
    "breeze",
    "bridge",
    "bronze",
    "canyon",
    "castle",
    "cedar",
    "cipher",
    "cloud",
    "cobalt",
    "comet",
    "copper",
    "coral",
    "cosmos",
    "crater",
    "crystal",
    "delta",
    "desert",
    "diamond",
    "dolphin",
    "dragon",
    "echo",
    "ember",
    "falcon",
    "feather",
    "forest",
    "fossil",
    "galaxy",
    "garden",
    "glacier",
    "granite",
    "harbor",
    "haven",
    "horizon",
    "island",
    "jasper",
    "jungle",
    "lagoon",
    "lantern",
    "lotus",
    "lunar",
    "matrix",
    "meadow",
    "meteor",
    "mirage",
    "mountain",
    "nebula",
    "oasis",
    "ocean",
    "orbit",
    "orchid",
    "peak",
    "pearl",
    "phoenix",
    "planet",
    "prism",
    "pulse",
    "pyramid",
    "quantum",
    "quartz",
    "radar",
    "radiant",
    "rainbow",
    "raven",
    "ripple",
    "river",
    "rocket",
    "ruby",
    "safari",
    "sail",
    "sapphire",
    "shadow",
    "shield",
    "sierra",
    "silver",
    "solar",
    "spark",
    "sphinx",
    "spirit",
    "spring",
    "star",
    "stone",
    "summit",
    "sunset",
    "temple",
    "thunder",
    "timber",
    "topaz",
    "torrent",
    "tower",
    "tulip",
    "valley",
    "velvet",
    "vessel",
    "vertex",
    "violet",
    "vortex",
    "voyage",
    "wave",
    "whisper",
    "zenith"
  ];
  function generatePassphrase(wordCount = 4, separator = "-") {
    const chosen = [];
    for (let i = 0; i < wordCount; i++) {
      const idx = Math.floor(Math.random() * WORDLIST.length);
      chosen.push(WORDLIST[idx]);
    }
    return chosen.join(separator);
  }
  function generateSecurePassword() {
    if (genMode === "passphrase") {
      return generatePassphrase(genPassphraseWords, "-");
    }
    let chars = "";
    if (genUseLower) chars += genAvoidAmbiguous ? "abcdefghijkmnopqrstuvwxyz" : "abcdefghijklmnopqrstuvwxyz";
    if (genUseUpper) chars += genAvoidAmbiguous ? "ABCDEFGHJKLMNPQRSTUVWXYZ" : "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    if (genUseDigits) chars += genAvoidAmbiguous ? "23456789" : "0123456789";
    if (genUseSymbols) chars += "!@#$%^&*()_+-=[]{}|;:,.<>?";
    if (!chars) chars = "abcdefghijklmnopqrstuvwxyz0123456789";
    const array = new Uint32Array(genLength);
    crypto.getRandomValues(array);
    let result = "";
    for (let i = 0; i < genLength; i++) {
      result += chars.charAt(array[i] % chars.length);
    }
    return result;
  }
  function calculateEntropy(pwd) {
    if (!pwd) return { bits: 0, label: "None", score: 0, color: "#F54A4A" };
    let poolSize = 0;
    if (/[a-z]/.test(pwd)) poolSize += 26;
    if (/[A-Z]/.test(pwd)) poolSize += 26;
    if (/[0-9]/.test(pwd)) poolSize += 10;
    if (/[^a-zA-Z0-9]/.test(pwd)) poolSize += 32;
    if (poolSize === 0) poolSize = 26;
    const bits = Math.round(pwd.length * Math.log2(poolSize));
    let label = "Weak";
    let score = 1;
    let color = "#F54A4A";
    if (bits >= 90) {
      label = "Very Strong";
      score = 4;
      color = "#29C98F";
    } else if (bits >= 65) {
      label = "Strong";
      score = 3;
      color = "#29C98F";
    } else if (bits >= 45) {
      label = "Good";
      score = 2;
      color = "#FFB800";
    }
    return { bits, label, score, color };
  }
  document.addEventListener("DOMContentLoaded", async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    currentTabId = tab?.id;
    activeTabUrl = tab?.url || "";
    try {
      if (activeTabUrl.startsWith("http")) {
        activeDomain = new URL(activeTabUrl).hostname.replace("www.", "");
      }
    } catch {
    }
    setupSearch();
    setupAddDropdown();
    setupSortDropdown();
    setupFilters();
    setupUnlockView();
    setupLockBtn();
    setupAccountRetrievalModal();
    setupHardwareKeyModal();
    const urlParams = new URLSearchParams(window.location.search);
    const requestedTab = urlParams.get("tab");
    const stored = await chrome.storage?.local?.get(["defaultTab"]);
    const storedTab = stored?.defaultTab;
    if (storedTab) {
      await chrome.storage?.local?.remove("defaultTab");
    }
    await loadLogins();
    if (requestedTab === "generator" || storedTab === "generator") {
      showGeneratorView();
    } else if (requestedTab === "sessions" || storedTab === "sessions") {
      showSessionsView();
    }
  });
  var activeWorkspace = "vault";
  var currentCategory = "all";
  var favoritesOnly = false;
  var currentSortMode = "recent";
  var isImportViewOpen = false;
  var isSettingsViewOpen = false;
  function matchesCategory(item, category) {
    if (category === "all") return true;
    if (category === "login") return item.type === "login" || !item.type;
    if (category === "2fa") return item.type === "authenticator" || Boolean(item.totpSecret) || isRecoveryCodeNote(item);
    if (category === "email_alias") return item.type === "email_alias" || item.type === "alias";
    if (category === "card") return item.type === "card";
    if (category === "secure_note") return item.type === "secure_note" || item.type === "note";
    if (category === "identity") return item.type === "identity";
    return true;
  }
  function updateCategoryCounts(items) {
    const categories = ["all", "login", "2fa", "email_alias", "card", "secure_note", "identity"];
    let shouldFallbackToAll = false;
    categories.forEach((cat) => {
      const count = items.filter((item) => matchesCategory(item, cat)).length;
      const badge = document.getElementById(`count-${cat}`);
      if (badge) {
        badge.textContent = String(count);
        badge.classList.toggle("is-zero", count === 0);
      }
      const btn = document.querySelector(`.cat-btn[data-category="${cat}"]`);
      if (btn) {
        const isHidden = cat !== "all" && count === 0;
        btn.style.display = isHidden ? "none" : "";
        btn.hidden = isHidden;
        if (isHidden && currentCategory === cat) {
          shouldFallbackToAll = true;
        }
      }
    });
    if (shouldFallbackToAll) {
      currentCategory = "all";
      updateActiveCategoryButton(document.getElementById("filter-all"));
    }
  }
  var sessionsRefreshTimer = null;
  function triggerScopedAnimation(el, className) {
    if (!el) return;
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
    const cleanup = () => {
      el.classList.remove(className);
      el.removeEventListener("animationend", cleanup);
    };
    el.addEventListener("animationend", cleanup, { once: true });
  }
  function syncRailActivePill() {
    const pill = document.getElementById("rail-active-pill");
    const rail = pill?.parentElement;
    const activeBtn = rail?.querySelector(".rail-btn.active");
    if (!pill || !rail || !activeBtn) {
      if (pill) pill.style.opacity = "0";
      return;
    }
    const topOffset = activeBtn.getBoundingClientRect().top - rail.getBoundingClientRect().top;
    pill.style.height = `${activeBtn.offsetHeight}px`;
    pill.style.transform = `translateY(${Math.round(topOffset)}px)`;
    pill.style.opacity = "1";
  }
  var SPOTLIGHT_CARD_SELECTOR = ".card, .settings-card, .io-provider-card, .gen-main-card, .io-export-card";
  var activeSpotlightCard = null;
  function clearSpotlight(card = activeSpotlightCard) {
    if (!card) return;
    card.classList.remove("spotlight-active");
    card.style.removeProperty("--mx");
    card.style.removeProperty("--my");
    if (card === activeSpotlightCard) {
      activeSpotlightCard = null;
    }
  }
  function handleSpotlightMove(evt) {
    const detailPane = document.getElementById("detail-pane");
    const target = evt.target;
    const card = target && detailPane?.contains(target) ? target.closest(SPOTLIGHT_CARD_SELECTOR) : null;
    if (activeSpotlightCard && (!activeSpotlightCard.isConnected || activeSpotlightCard !== card)) {
      clearSpotlight(activeSpotlightCard);
    }
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${Math.round(evt.clientX - rect.left)}px`);
    card.style.setProperty("--my", `${Math.round(evt.clientY - rect.top)}px`);
    card.classList.add("spotlight-active");
    activeSpotlightCard = card;
  }
  var detailPaneEl = document.getElementById("detail-pane");
  document.addEventListener("pointermove", handleSpotlightMove, { passive: true });
  document.addEventListener("mousemove", handleSpotlightMove, { passive: true });
  detailPaneEl?.addEventListener("pointerleave", () => clearSpotlight());
  detailPaneEl?.addEventListener("mouseleave", () => clearSpotlight());
  detailPaneEl?.addEventListener("scroll", () => clearSpotlight(), { passive: true });
  document.addEventListener("pointerout", (evt) => {
    if (!evt.relatedTarget) clearSpotlight();
  });
  document.addEventListener("mouseout", (evt) => {
    if (!evt.relatedTarget) clearSpotlight();
  });
  document.addEventListener("pointerleave", () => clearSpotlight());
  document.addEventListener("mouseleave", () => clearSpotlight());
  document.documentElement.addEventListener("mouseleave", () => clearSpotlight());
  window.addEventListener("blur", () => clearSpotlight());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearSpotlight();
  });
  function setWorkspaceMode(mode) {
    clearSpotlight();
    const prevWorkspace = activeWorkspace;
    activeWorkspace = mode;
    isGeneratorOpen = mode === "generator";
    isSessionsViewOpen = mode === "sessions";
    isImportViewOpen = mode === "import";
    isSettingsViewOpen = mode === "settings";
    if (!isSessionsViewOpen && sessionsRefreshTimer !== null) {
      clearInterval(sessionsRefreshTimer);
      sessionsRefreshTimer = null;
    }
    const mainView = document.getElementById("main-view");
    if (mainView) {
      mainView.classList.toggle("workspace-tool-mode", mode !== "vault");
    }
    document.getElementById("rail-vault")?.classList.toggle("active", mode === "vault");
    document.getElementById("rail-generator")?.classList.toggle("active", mode === "generator");
    document.getElementById("rail-sessions")?.classList.toggle("active", mode === "sessions");
    document.getElementById("rail-retrieve")?.classList.toggle("active", mode === "import");
    document.getElementById("rail-settings")?.classList.toggle("active", mode === "settings");
    syncRailActivePill();
    if (prevWorkspace !== mode) {
      triggerScopedAnimation(document.getElementById("detail-pane"), "kloak-tab-enter");
    }
  }
  function refreshSessionAlertDot() {
    const dot = document.getElementById("rail-sessions-dot");
    if (!dot) return;
    try {
      chrome.runtime.sendMessage({ type: "GET_SESSION_WATCH_STATUS" }, (res) => {
        if (chrome.runtime.lastError) return;
        const alerts = Array.isArray(res?.alerts) ? res.alerts : [];
        const sessions = Array.isArray(res?.sessions) ? res.sessions : [];
        const hasAlert = alerts.length > 0 || sessions.some((s) => s.status === "expired" || s.status === "revoked");
        dot.style.display = hasAlert ? "block" : "none";
      });
    } catch {
    }
  }
  function setupSearch() {
    const searchInput = document.getElementById("search-input");
    const clearBtn = document.getElementById("btn-search-clear");
    const syncClearBtn = () => {
      if (clearBtn) {
        clearBtn.style.display = (searchInput?.value || "").length > 0 ? "flex" : "none";
      }
    };
    searchInput?.addEventListener("input", () => {
      syncClearBtn();
      if (activeWorkspace !== "vault") {
        setWorkspaceMode("vault");
        if (activeItem) {
          renderDetailPane(activeItem);
        }
      }
      applyFilterAndSort(true);
      if (!activeItem && activeWorkspace === "vault") {
        const visible = getFilteredAndSortedItems();
        if (visible.length > 0) selectItem(visible[0]);
      }
    });
    clearBtn?.addEventListener("click", (e) => {
      e.preventDefault();
      if (searchInput) {
        searchInput.value = "";
        syncClearBtn();
        searchInput.focus();
        applyFilterAndSort(true);
      }
    });
    document.addEventListener("keydown", (e) => {
      const unlockView = document.getElementById("unlock-view");
      if (unlockView && unlockView.style.display !== "none") return;
      const target = e.target;
      const isTypingField = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT");
      if (e.key === "/" && !isTypingField) {
        e.preventDefault();
        if (activeWorkspace !== "vault") setWorkspaceMode("vault");
        searchInput?.focus();
        searchInput?.select();
        return;
      }
      if (e.key === "Escape" && document.activeElement === searchInput && searchInput.value) {
        e.preventDefault();
        searchInput.value = "";
        syncClearBtn();
        applyFilterAndSort(true);
        return;
      }
      if ((e.key === "ArrowDown" || e.key === "ArrowUp") && document.activeElement === searchInput && activeWorkspace === "vault") {
        e.preventDefault();
        const visible = getFilteredAndSortedItems();
        if (visible.length === 0) return;
        const idx = activeItem ? visible.findIndex((i) => i.id === activeItem.id) : -1;
        const nextIdx = e.key === "ArrowDown" ? (idx + 1) % visible.length : idx <= 0 ? visible.length - 1 : idx - 1;
        selectItem(visible[nextIdx]);
        const row = document.querySelector(`.list-item[data-item-id="${visible[nextIdx].id}"]`);
        row?.scrollIntoView({ block: "nearest" });
      }
    });
  }
  function updateActiveCategoryButton(activeBtn) {
    document.querySelectorAll(".cat-btn").forEach((btn) => btn.classList.remove("active"));
    activeBtn?.classList.add("active");
  }
  function setupFilters() {
    const railVault = document.getElementById("rail-vault");
    const railGenerator = document.getElementById("rail-generator");
    const railSessions = document.getElementById("rail-sessions");
    const railRetrieve = document.getElementById("rail-retrieve");
    const railSettings = document.getElementById("rail-settings");
    const favToggleBtn = document.getElementById("btn-favorites-toggle");
    railVault?.addEventListener("click", () => {
      const alreadyVault = activeWorkspace === "vault";
      setWorkspaceMode("vault");
      if (alreadyVault) return;
      applyFilterAndSort(true);
      const visible = getFilteredAndSortedItems();
      if (visible.length > 0 && (!activeItem || !visible.some((i) => i.id === activeItem.id))) {
        selectItem(visible[0]);
      } else if (activeItem) {
        renderDetailPane(activeItem);
      } else {
        const detailPane = document.getElementById("detail-pane");
        if (detailPane) detailPane.innerHTML = '<div class="detail-empty">Select an item to view details</div>';
      }
    });
    railGenerator?.addEventListener("click", () => {
      if (activeWorkspace === "generator") return;
      setWorkspaceMode("generator");
      showGeneratorView();
    });
    railSessions?.addEventListener("click", () => {
      if (activeWorkspace === "sessions") return;
      setWorkspaceMode("sessions");
      showSessionsView();
    });
    railRetrieve?.addEventListener("click", () => {
      if (activeWorkspace === "import") return;
      showImportExportView("import");
    });
    railSettings?.addEventListener("click", () => {
      if (activeWorkspace === "settings") return;
      showSettingsView();
    });
    favToggleBtn?.addEventListener("click", () => {
      favoritesOnly = !favoritesOnly;
      favToggleBtn.classList.toggle("active", favoritesOnly);
      favToggleBtn.setAttribute("aria-pressed", favoritesOnly ? "true" : "false");
      setWorkspaceMode("vault");
      applyFilterAndSort(true);
      const visible = getFilteredAndSortedItems();
      if (visible.length > 0 && (!activeItem || !visible.some((i) => i.id === activeItem.id))) {
        selectItem(visible[0]);
      }
    });
    document.querySelectorAll(".cat-btn[data-category]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cat = btn.dataset.category || "all";
        currentCategory = cat;
        setWorkspaceMode("vault");
        updateActiveCategoryButton(btn);
        applyFilterAndSort(true);
        const visible = getFilteredAndSortedItems();
        if (visible.length > 0 && (!activeItem || !visible.some((i) => i.id === activeItem.id))) {
          selectItem(visible[0]);
        } else if (visible.length === 0) {
          activeItem = null;
          const detailPane = document.getElementById("detail-pane");
          if (detailPane) detailPane.innerHTML = '<div class="detail-empty">No items in this category</div>';
        }
      });
    });
    refreshSessionAlertDot();
  }
  function setupSortDropdown() {
    const btnSort = document.getElementById("btn-sort");
    const sortDropdown = document.getElementById("sort-dropdown");
    const sortWrapper = document.getElementById("sort-wrapper");
    if (!btnSort || !sortDropdown) return;
    btnSort.addEventListener("click", (e) => {
      e.stopPropagation();
      document.getElementById("add-dropdown")?.classList.remove("open");
      document.getElementById("btn-add")?.classList.remove("open");
      const isOpen = sortDropdown.classList.toggle("open");
      sortWrapper?.classList.toggle("open", isOpen);
    });
    document.addEventListener("click", () => {
      sortDropdown.classList.remove("open");
      sortWrapper?.classList.remove("open");
    });
    const titles = {
      recent: "Sort: Recently used",
      alpha: "Sort: Alphabetical (A to Z)",
      newest: "Sort: Newest to oldest",
      oldest: "Sort: Oldest to newest"
    };
    const sortIcons = {
      recent: '<path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z"/>',
      alpha: '<path d="M9.25 5l-4.5 12h2.09l.94-2.75h4.44l.94 2.75h2.09L10.75 5h-1.5zm-.53 7.42l1.53-4.5 1.53 4.5H8.72zM15 15h6v1.75h-6V15zm0-3.5h6v1.75h-6V11.5zm0-3.5h6v1.75h-6V8z"/>',
      newest: '<path d="M19 15l-1.41-1.41L13 18.17V2h-2v16.17l-4.59-4.59L5 15l7 7 7-7z"/>',
      oldest: '<path d="M5 9l1.41 1.41L11 5.83V22h2V5.83l4.59 4.59L19 9l-7-7-7 7z"/>'
    };
    sortDropdown.querySelectorAll(".sort-item").forEach((item) => {
      item.addEventListener("click", (e) => {
        e.stopPropagation();
        const sort = item.dataset.sort;
        if (sort) {
          currentSortMode = sort;
          sortDropdown.querySelectorAll(".sort-item").forEach((si) => si.classList.remove("active"));
          item.classList.add("active");
          btnSort.title = titles[sort] || "Sort items";
          const btnIcon = document.getElementById("sort-btn-icon");
          if (btnIcon && sortIcons[sort]) btnIcon.innerHTML = sortIcons[sort];
          sortDropdown.classList.remove("open");
          sortWrapper?.classList.remove("open");
          applyFilterAndSort(true);
        }
      });
    });
  }
  function sortItems(items) {
    const copy = [...items];
    switch (currentSortMode) {
      case "alpha":
        return copy.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
      case "newest":
        return copy.sort((a, b) => new Date(b.createdAt || b.updatedAt || 0).getTime() - new Date(a.createdAt || a.updatedAt || 0).getTime());
      case "oldest":
        return copy.sort((a, b) => new Date(a.createdAt || a.updatedAt || 0).getTime() - new Date(b.createdAt || b.updatedAt || 0).getTime());
      case "recent":
      default:
        return copy.sort((a, b) => {
          const timeA = new Date(a.lastUsedAt || a.updatedAt || a.createdAt || 0).getTime();
          const timeB = new Date(b.lastUsedAt || b.updatedAt || b.createdAt || 0).getTime();
          return timeB - timeA;
        });
    }
  }
  function getFilteredAndSortedItems() {
    const searchInput = document.getElementById("search-input");
    const rawQuery = (searchInput?.value || "").trim().toLowerCase();
    let filtered = allItems.filter((item) => matchesCategory(item, currentCategory));
    if (favoritesOnly) {
      filtered = filtered.filter((item) => Boolean(item.favorite));
    }
    if (rawQuery) {
      const terms = rawQuery.split(/\s+/).filter(Boolean);
      filtered = filtered.filter((item) => {
        const title = (item.title || "").toLowerCase();
        const username = (item.username || "").toLowerCase();
        const urls = (item.urls || []).map((u) => u.toLowerCase());
        return terms.every(
          (term) => title.includes(term) || username.includes(term) || urls.some((u) => u.includes(term))
        );
      });
    }
    return sortItems(filtered);
  }
  function applyFilterAndSort(animate = true) {
    updateCategoryCounts(allItems);
    const sorted = getFilteredAndSortedItems();
    const countLabel = document.getElementById("list-count-label");
    if (countLabel) {
      const prefix = favoritesOnly ? "\u2605 " : "";
      countLabel.textContent = `${prefix}${sorted.length} ${sorted.length === 1 ? "item" : "items"}`;
    }
    renderSidebarList(sorted, animate);
  }
  function setupAddDropdown() {
    const btn = document.getElementById("btn-add");
    const dropdown = document.getElementById("add-dropdown");
    if (!btn || !dropdown) return;
    const setOpenState = (open) => {
      dropdown.classList.toggle("open", open);
      btn.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    };
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const nextOpen = !dropdown.classList.contains("open");
      setOpenState(nextOpen);
    });
    document.addEventListener("click", () => {
      setOpenState(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && dropdown.classList.contains("open")) {
        setOpenState(false);
      }
    });
    dropdown.querySelectorAll(".add-dropdown-item").forEach((item) => {
      item.addEventListener("click", (e) => {
        e.stopPropagation();
        const type = item.dataset.type;
        setOpenState(false);
        if (!type) return;
        showAddForm(type);
      });
    });
  }
  function showAddForm(type, initialValues) {
    const container = document.getElementById("detail-pane");
    if (!container) return;
    setWorkspaceMode("vault");
    if (totpInterval) {
      clearInterval(totpInterval);
      totpInterval = null;
    }
    if (addTotpInterval) {
      clearInterval(addTotpInterval);
      addTotpInterval = null;
    }
    const typeConfig = {
      login: { title: "New login", icon: PROTON_ICONS.login, color: PROTON_COLORS.login },
      alias: { title: "New alias", icon: PROTON_ICONS.alias, color: PROTON_COLORS.alias },
      card: { title: "New credit card", icon: PROTON_ICONS.card, color: PROTON_COLORS.card },
      note: { title: "New encrypted note", icon: PROTON_ICONS.note, color: PROTON_COLORS.note },
      identity: { title: "New identity", icon: PROTON_ICONS.identity, color: PROTON_COLORS.identity },
      authenticator: { title: "New Authenticator (2FA)", icon: PROTON_ICONS.authenticator, color: PROTON_COLORS.authenticator }
    };
    const cfg = typeConfig[type] || typeConfig.login;
    let formHtml = `
    <div class="creation-header">
      <div class="creation-title-group">
        <button class="btn-back" id="btn-cancel-create" title="Back">
          <svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        </button>
        <div class="detail-title" style="font-size: 16px;">${cfg.title}</div>
      </div>
      <div class="detail-actions">
        <button class="btn-pill" id="btn-save-create" style="background: var(--accent); color: #fff; font-weight: 600;">
          <svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
          Save
        </button>
      </div>
    </div>

    <div class="vault-selector-badge">
      <svg viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>
      <span>Personal Vault</span>
    </div>
  `;
    if (type === "login") {
      formHtml += `
      <!-- Title & Favicon -->
      <div class="card">
        <div class="card-row">
          <div class="card-icon" id="title-avatar-box" style="color: ${cfg.color};">
            <svg viewBox="0 0 24 24"><path d="${cfg.icon}"/></svg>
          </div>
          <div class="card-content">
            <div class="card-label">Title / Service</div>
            <input type="text" class="edit-input" id="field-title" placeholder="e.g. GitHub, Google, Netflix" list="kloak-services-datalist" autocomplete="off">
            <datalist id="kloak-services-datalist"></datalist>
          </div>
        </div>
      </div>

      <!-- Credentials Card -->
      <div class="card">
        <!-- Username/Email -->
        <div class="card-row">
          <div class="card-icon">
            <svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
          </div>
          <div class="card-content">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <div class="card-label">Username or email</div>
              <span id="btn-gen-alias" style="font-size: 10px; color: var(--color-alias); cursor: pointer; font-weight: 500;">+ Generate alias</span>
            </div>
            <input type="text" class="edit-input" id="field-username" placeholder="user@example.com">
          </div>
        </div>

        <!-- Password -->
        <div class="card-row" style="flex-direction: column; align-items: stretch;">
          <div style="display: flex; align-items: center; width: 100%;">
            <div class="card-icon" style="color: var(--color-login);">
              <svg viewBox="0 0 24 24"><path d="${PROTON_ICONS.login}"/></svg>
            </div>
            <div class="card-content" style="margin-right: 8px;">
              <div class="card-label">Password</div>
              <input type="password" class="edit-input" id="field-password" placeholder="Enter or generate password">
            </div>
            <div class="card-actions">
              <div class="action-icon" id="btn-toggle-create-pwd" title="Toggle visibility">
                <svg viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
              </div>
              <div class="action-icon" id="btn-toggle-gen-panel" title="Password generator" style="color: var(--accent);">
                <svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM7 7h2v2H7V7zm0 4h2v2H7v-2zm0 4h2v2H7v-2zm10 2h-2v-2h2v2zm0-4h-2v-2h2v2zm0-4h-2V7h2v2z"/></svg>
              </div>
            </div>
          </div>

          <!-- Password Strength Meter -->
          <div class="strength-wrapper" id="strength-box" style="display: none;">
            <div class="strength-bars">
              <div class="strength-segment" id="str-1"></div>
              <div class="strength-segment" id="str-2"></div>
              <div class="strength-segment" id="str-3"></div>
              <div class="strength-segment" id="str-4"></div>
            </div>
            <div class="strength-label" id="str-label">Strength</div>
          </div>

          <!-- Inline Proton Pass Style Generator Panel -->
          <div class="inline-gen-panel" id="gen-panel" style="display: none;">
            <div class="gen-row">
              <span style="font-weight: 500; color: var(--text-main);">Length</span>
              <div class="gen-slider-container">
                <input type="range" class="gen-slider" id="gen-length-slider" min="8" max="64" value="20">
                <span id="gen-length-num" style="font-weight: 600; color: var(--accent); min-width: 20px;">20</span>
              </div>
            </div>
            <div class="gen-options-row">
              <label class="gen-chip active" id="chip-upper"><input type="checkbox" checked id="chk-upper"> A-Z</label>
              <label class="gen-chip active" id="chip-lower"><input type="checkbox" checked id="chk-lower"> a-z</label>
              <label class="gen-chip active" id="chip-digits"><input type="checkbox" checked id="chk-digits"> 0-9</label>
              <label class="gen-chip active" id="chip-symbols"><input type="checkbox" checked id="chk-symbols"> !@#$%</label>
            </div>
            <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px;">
              <button class="btn-pill" id="btn-regen-pwd" style="height: 24px; font-size: 11px;">
                <svg viewBox="0 0 24 24"><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>
                Regenerate
              </button>
              <button class="btn-pill" id="btn-apply-pwd" style="height: 24px; font-size: 11px; background: var(--accent); color: #fff;">Use Password</button>
            </div>
          </div>
        </div>

        <!-- 2FA (TOTP) Secret Key -->
        <div class="card-row">
          <div class="card-icon" style="color: var(--color-note);">
            <svg viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/></svg>
          </div>
          <div class="card-content">
            <div class="card-label">2FA Secret Key (TOTP)</div>
            <input type="text" class="edit-input" id="field-totp" placeholder="Base32 key (e.g. JBSWY3DPEHPK3PXP)">
            <div id="totp-preview-container" style="display: none;">
              <div class="totp-inline-preview" id="totp-live-badge">
                <span>Code: </span><span id="totp-live-code">------</span>
                <span id="totp-live-timer" style="font-size: 10px; opacity: 0.8;">\u23F1 30s</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Websites Card -->
      <div class="card">
        <div class="card-row" style="flex-direction: column; align-items: stretch;">
          <div class="card-label" style="margin-bottom: 6px;">Websites</div>
          <div id="url-inputs-container">
            <div class="multi-url-row">
              <div class="card-icon" style="margin-right: 6px;">
                <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
              </div>
              <input type="text" class="edit-input url-input" placeholder="https://example.com">
            </div>
          </div>
          <!-- Smart Domain Suggestions -->
          <div class="domain-suggestions-box" id="domain-suggestions-box" style="display: none;">
            <div class="domain-suggestions-header">
              <div class="domain-suggestions-title">
                <svg viewBox="0 0 24 24" class="sparkle-svg"><path d="M19 9l1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z"/></svg>
                <span id="domain-suggestions-label">Suggested Domains:</span>
              </div>
              <span class="domain-suggestions-count" id="domain-suggestions-count">0</span>
            </div>
            <div class="domain-chips-container" id="domain-chips-container"></div>
          </div>
          <button class="btn-add-inline" id="btn-add-more-url">
            <svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
            Add another website
          </button>
        </div>
      </div>

      <!-- Notes Card -->
      <div class="card">
        <div class="card-row">
          <div class="card-icon" style="color: var(--color-note);">
            <svg viewBox="0 0 24 24"><path d="${PROTON_ICONS.note}"/></svg>
          </div>
          <div class="card-content">
            <div class="card-label">Note</div>
            <textarea class="edit-input" id="field-notes" rows="3" placeholder="Security questions, recovery codes, or notes..."></textarea>
          </div>
        </div>
      </div>
    `;
    } else if (type === "alias") {
      const randomAlias = `kloak.${Math.random().toString(36).substring(2, 7)}@kloak.link`;
      formHtml += `
      <div class="card">
        <div class="card-row">
          <div class="card-icon" style="color: var(--color-alias);">
            <svg viewBox="0 0 24 24"><path d="${PROTON_ICONS.alias}"/></svg>
          </div>
          <div class="card-content">
            <div class="card-label">Title / Purpose</div>
            <input type="text" class="edit-input" id="field-title" placeholder="e.g. Online Shopping, Newsletter">
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Generated Alias Email</div>
            <input type="text" class="edit-input" id="field-username" value="${randomAlias}">
          </div>
          <div class="card-actions">
            <div class="action-icon" id="btn-refresh-alias" title="Generate another alias" style="color: var(--color-alias);">
              <svg viewBox="0 0 24 24"><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>
            </div>
          </div>
        </div>
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Forward To Real Email</div>
            <input type="text" class="edit-input" id="field-forward" placeholder="your.real.email@example.com">
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Notes</div>
            <textarea class="edit-input" id="field-notes" rows="3" placeholder="Notes..."></textarea>
          </div>
        </div>
      </div>
    `;
    } else if (type === "card") {
      formHtml += `
      <div class="card">
        <div class="card-row">
          <div class="card-icon" style="color: var(--color-card);">
            <svg viewBox="0 0 24 24"><path d="${PROTON_ICONS.card}"/></svg>
          </div>
          <div class="card-content">
            <div class="card-label">Card Title</div>
            <input type="text" class="edit-input" id="field-title" placeholder="e.g. Personal Visa, Corporate Amex">
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Cardholder Name</div>
            <input type="text" class="edit-input" id="field-cardholder" placeholder="Name on card">
          </div>
        </div>
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Card Number</div>
            <input type="text" class="edit-input" id="field-cardnumber" placeholder="0000 0000 0000 0000" maxlength="19">
          </div>
        </div>
        <div class="card-row" style="gap: 12px;">
          <div class="card-content">
            <div class="card-label">Expiration (MM/YY)</div>
            <input type="text" class="edit-input" id="field-expiry" placeholder="MM/YY" maxlength="5">
          </div>
          <div class="card-content">
            <div class="card-label">Security Code (CVV)</div>
            <input type="password" class="edit-input" id="field-cvv" placeholder="CVV" maxlength="4">
          </div>
        </div>
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Card PIN</div>
            <input type="password" class="edit-input" id="field-pin" placeholder="PIN" maxlength="6">
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Notes</div>
            <textarea class="edit-input" id="field-notes" rows="2" placeholder="Bank phone, billing zip, etc."></textarea>
          </div>
        </div>
      </div>
    `;
    } else if (type === "note") {
      formHtml += `
      <div class="card">
        <div class="card-row">
          <div class="card-icon" style="color: var(--color-note);">
            <svg viewBox="0 0 24 24"><path d="${PROTON_ICONS.note}"/></svg>
          </div>
          <div class="card-content">
            <div class="card-label">Title</div>
            <input type="text" class="edit-input" id="field-title" placeholder="Note title...">
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Content</div>
            <textarea class="edit-input" id="field-notes" rows="8" placeholder="Type your secure note here..." style="font-family: inherit; font-size: 13px; min-height: 140px;"></textarea>
          </div>
        </div>
      </div>
    `;
    } else if (type === "identity") {
      formHtml += `
      <div class="card">
        <div class="card-row">
          <div class="card-icon" style="color: var(--color-identity);">
            <svg viewBox="0 0 24 24"><path d="${PROTON_ICONS.identity}"/></svg>
          </div>
          <div class="card-content">
            <div class="card-label">Identity Title</div>
            <input type="text" class="edit-input" id="field-title" placeholder="e.g. My Passport, Personal Info">
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-row" style="gap: 12px;">
          <div class="card-content">
            <div class="card-label">First Name</div>
            <input type="text" class="edit-input" id="field-firstname" placeholder="First Name">
          </div>
          <div class="card-content">
            <div class="card-label">Last Name</div>
            <input type="text" class="edit-input" id="field-lastname" placeholder="Last Name">
          </div>
        </div>
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Email</div>
            <input type="email" class="edit-input" id="field-email" placeholder="Email">
          </div>
        </div>
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Phone Number</div>
            <input type="tel" class="edit-input" id="field-phone" placeholder="Phone">
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Address</div>
            <input type="text" class="edit-input" id="field-address" placeholder="Street Address" style="margin-bottom: 6px;">
            <div style="display: flex; gap: 8px;">
              <input type="text" class="edit-input" id="field-city" placeholder="City">
              <input type="text" class="edit-input" id="field-zip" placeholder="ZIP" style="max-width: 80px;">
            </div>
          </div>
        </div>
      </div>
    `;
    } else if (type === "authenticator") {
      formHtml += `
      <div class="card">
        <div class="card-row">
          <div class="card-icon" style="color: var(--color-alias);">
            <svg viewBox="0 0 24 24"><path d="${PROTON_ICONS.authenticator}"/></svg>
          </div>
          <div class="card-content">
            <div class="card-label">Account / Service Title</div>
            <input type="text" class="edit-input" id="field-title" placeholder="e.g. AWS Root Account, GitHub 2FA">
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Issuer / Service Name</div>
            <input type="text" class="edit-input" id="field-auth-issuer" placeholder="e.g. Amazon Web Services, GitHub">
          </div>
        </div>
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Secret Key (Base32 or otpauth://)</div>
            <input type="text" class="edit-input" id="field-auth-secret" placeholder="JBSWY3DPEHPK3PXP" style="font-family: monospace;">
          </div>
        </div>
        <div class="card-row" style="gap: 8px;">
          <div class="card-content">
            <div class="card-label">Algorithm</div>
            <select class="edit-input" id="field-auth-algo" style="background: var(--bg-input);">
              <option value="TOTP">TOTP (Time)</option>
              <option value="HOTP">HOTP (Counter)</option>
            </select>
          </div>
          <div class="card-content">
            <div class="card-label">Digits</div>
            <select class="edit-input" id="field-auth-digits" style="background: var(--bg-input);">
              <option value="6">6 digits</option>
              <option value="8">8 digits</option>
            </select>
          </div>
          <div class="card-content">
            <div class="card-label">Period</div>
            <select class="edit-input" id="field-auth-period" style="background: var(--bg-input);">
              <option value="30">30s</option>
              <option value="60">60s</option>
            </select>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-row">
          <div class="card-content">
            <div class="card-label">Notes (Optional)</div>
            <textarea class="edit-input" id="field-notes" rows="2" placeholder="Additional recovery details..."></textarea>
          </div>
        </div>
      </div>
    `;
    }
    container.innerHTML = formHtml;
    document.getElementById("btn-cancel-create")?.addEventListener("click", () => {
      if (addTotpInterval) {
        clearInterval(addTotpInterval);
        addTotpInterval = null;
      }
      if (activeItem) renderDetailPane(activeItem);
      else container.innerHTML = '<div class="detail-empty">Select an item to view details</div>';
    });
    if (type === "login") {
      let getCurrentUrls2 = function() {
        const inputs = urlContainer?.querySelectorAll(".url-input");
        if (!inputs) return [];
        const list = [];
        inputs.forEach((inp) => {
          const val = inp.value.trim();
          if (val) list.push(val);
        });
        return list;
      }, isDomainAdded2 = function(domain) {
        const cleanTarget = domain.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
        const current = getCurrentUrls2();
        return current.some((u) => {
          const clean = u.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
          return clean === cleanTarget || clean.endsWith("." + cleanTarget) || cleanTarget.endsWith("." + clean);
        });
      }, applyDomainToForm2 = function(domain) {
        const targetUrl = domain.startsWith("http://") || domain.startsWith("https://") ? domain : `https://${domain}`;
        const inputs = urlContainer?.querySelectorAll(".url-input");
        let applied = false;
        if (inputs) {
          for (let i = 0; i < inputs.length; i++) {
            const inp = inputs[i];
            if (!inp.value.trim()) {
              inp.value = targetUrl;
              inp.dataset.autofilled = "true";
              applied = true;
              break;
            }
          }
        }
        if (!applied) {
          addUrlInputRow2(targetUrl);
        }
        if (titleInput) {
          updateDomainSuggestions2(titleInput.value, false);
        }
      }, addUrlInputRow2 = function(initialVal = "") {
        if (!urlContainer) return;
        const row = document.createElement("div");
        row.className = "multi-url-row";
        row.innerHTML = `
        <div class="card-icon" style="margin-right: 6px;">
          <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
        </div>
        <input type="text" class="edit-input url-input" placeholder="https://" value="${escHtml(initialVal)}">
        <div class="action-icon btn-del-url" style="color: var(--danger);"><svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg></div>
      `;
        const urlInput = row.querySelector(".url-input");
        if (initialVal) {
          urlInput.dataset.autofilled = "true";
        }
        bindUrlInput2(urlInput);
        row.querySelector(".btn-del-url")?.addEventListener("click", () => {
          row.remove();
          if (titleInput) updateDomainSuggestions2(titleInput.value, false);
        });
        urlContainer.appendChild(row);
      }, bindUrlInput2 = function(input) {
        input.addEventListener("input", () => {
          delete input.dataset.autofilled;
          const val = input.value.trim();
          if (val && titleInput && (!titleInput.value.trim() || titleInput.dataset.autoinferred === "true")) {
            const rev = resolveServiceFromUrl(val);
            if (rev) {
              titleInput.value = rev.displayName;
              titleInput.dataset.autoinferred = "true";
              const avatarBox = document.getElementById("title-avatar-box");
              if (avatarBox) {
                renderFavicon(avatarBox, { title: rev.displayName, size: 24 });
              }
              updateDomainSuggestions2(rev.displayName, false);
              return;
            }
          }
          if (titleInput && titleInput.value.trim()) {
            updateDomainSuggestions2(titleInput.value, false);
          }
        });
      }, updateDomainSuggestions2 = function(query, autoFillPrimary = true) {
        if (!suggestionsBox || !chipsContainer) return;
        const clean = query.trim();
        if (!clean) {
          suggestionsBox.style.display = "none";
          chipsContainer.innerHTML = "";
          return;
        }
        const match = resolveServiceDomains(clean);
        if (!match || !match.domains || match.domains.length === 0) {
          suggestionsBox.style.display = "none";
          chipsContainer.innerHTML = "";
          return;
        }
        if (autoFillPrimary) {
          const firstUrlInput = urlContainer?.querySelector(".url-input");
          if (firstUrlInput) {
            const curVal = firstUrlInput.value.trim();
            if (!curVal || firstUrlInput.dataset.autofilled === "true") {
              firstUrlInput.value = match.primaryUrl;
              firstUrlInput.dataset.autofilled = "true";
            }
          }
        }
        if (suggestionsLabel) {
          suggestionsLabel.textContent = `${match.displayName} Domains:`;
        }
        if (suggestionsCount) {
          suggestionsCount.textContent = `${match.domains.length}`;
        }
        chipsContainer.innerHTML = "";
        match.domains.forEach((domain) => {
          const added = isDomainAdded2(domain);
          const chip = document.createElement("div");
          chip.className = `domain-chip ${added ? "active" : ""}`;
          chip.title = added ? `Already added (${domain})` : `Click to add ${domain}`;
          chip.innerHTML = `
          <span class="chip-symbol">${added ? "\u2713" : "+"}</span>
          <span class="chip-text">${escHtml(domain)}</span>
        `;
          if (!added) {
            chip.addEventListener("click", (e) => {
              e.stopPropagation();
              applyDomainToForm2(domain);
            });
          }
          chipsContainer.appendChild(chip);
        });
        suggestionsBox.style.display = "block";
      }, generateAndSetPreview2 = function() {
        const len = parseInt(slider?.value || "20", 10);
        const upper = document.getElementById("chk-upper")?.checked;
        const lower = document.getElementById("chk-lower")?.checked;
        const digits = document.getElementById("chk-digits")?.checked;
        const symbols = document.getElementById("chk-symbols")?.checked;
        let chars = "";
        if (upper) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        if (lower) chars += "abcdefghijklmnopqrstuvwxyz";
        if (digits) chars += "0123456789";
        if (symbols) chars += "!@#$%^&*()_+-=[]{}|;:,.<>?";
        if (!chars) chars = "abcdefghijklmnopqrstuvwxyz0123456789";
        let pwd = "";
        for (let i = 0; i < len; i++) {
          pwd += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        if (pwdInput) {
          pwdInput.value = pwd;
          if (strengthBox) strengthBox.style.display = "flex";
          updateStrengthMeter(pwd);
        }
      };
      var getCurrentUrls = getCurrentUrls2, isDomainAdded = isDomainAdded2, applyDomainToForm = applyDomainToForm2, addUrlInputRow = addUrlInputRow2, bindUrlInput = bindUrlInput2, updateDomainSuggestions = updateDomainSuggestions2, generateAndSetPreview = generateAndSetPreview2;
      const titleInput = document.getElementById("field-title");
      const pwdInput = document.getElementById("field-password");
      const strengthBox = document.getElementById("strength-box");
      const genPanel = document.getElementById("gen-panel");
      const datalist = document.getElementById("kloak-services-datalist");
      if (datalist) {
        datalist.innerHTML = getAllKnownServiceNames().map((name) => `<option value="${name}"></option>`).join("");
      }
      const suggestionsBox = document.getElementById("domain-suggestions-box");
      const suggestionsLabel = document.getElementById("domain-suggestions-label");
      const suggestionsCount = document.getElementById("domain-suggestions-count");
      const chipsContainer = document.getElementById("domain-chips-container");
      const urlContainer = document.getElementById("url-inputs-container");
      urlContainer?.querySelectorAll(".url-input").forEach((inp) => bindUrlInput2(inp));
      if (initialValues?.title && titleInput) {
        titleInput.value = initialValues.title;
        const avatarBox = document.getElementById("title-avatar-box");
        if (avatarBox) {
          renderFavicon(avatarBox, {
            title: initialValues.title,
            urls: initialValues.url ? [initialValues.url] : [],
            size: 24
          });
        }
        updateDomainSuggestions2(initialValues.title, !initialValues.url);
      } else if (initialValues?.url) {
        const urlInput = document.querySelector(".url-input");
        if (urlInput) urlInput.value = initialValues.url;
        const rev = resolveServiceFromUrl(initialValues.url);
        if (rev && titleInput) {
          titleInput.value = rev.displayName;
          titleInput.dataset.autoinferred = "true";
          const avatarBox = document.getElementById("title-avatar-box");
          if (avatarBox) {
            renderFavicon(avatarBox, { title: rev.displayName, size: 24 });
          }
          updateDomainSuggestions2(rev.displayName, false);
        }
      }
      if (initialValues?.username) {
        const userInput = document.getElementById("field-username");
        if (userInput) userInput.value = initialValues.username;
      }
      if (initialValues?.password && pwdInput) {
        pwdInput.value = initialValues.password;
        if (strengthBox) strengthBox.style.display = "flex";
        updateStrengthMeter(initialValues.password);
      }
      titleInput?.addEventListener("input", () => {
        delete titleInput.dataset.autoinferred;
        const val = titleInput.value.trim();
        const avatarBox = document.getElementById("title-avatar-box");
        if (avatarBox && val.length >= 2) {
          renderFavicon(avatarBox, { title: val, size: 24 });
        }
        updateDomainSuggestions2(val, true);
      });
      document.getElementById("btn-gen-alias")?.addEventListener("click", () => {
        const userInput = document.getElementById("field-username");
        if (userInput) {
          const t = titleInput?.value ? titleInput.value.toLowerCase().replace(/[^a-z0-9]/g, "") : "user";
          userInput.value = `${t}.${Math.random().toString(36).substring(2, 6)}@kloak.link`;
        }
      });
      document.getElementById("btn-toggle-create-pwd")?.addEventListener("click", () => {
        if (pwdInput) pwdInput.type = pwdInput.type === "password" ? "text" : "password";
      });
      pwdInput?.addEventListener("input", () => {
        const p = pwdInput.value;
        if (!p) {
          if (strengthBox) strengthBox.style.display = "none";
          return;
        }
        if (strengthBox) strengthBox.style.display = "flex";
        updateStrengthMeter(p);
      });
      document.getElementById("btn-toggle-gen-panel")?.addEventListener("click", () => {
        if (genPanel) {
          const isOpen = genPanel.style.display !== "none";
          genPanel.style.display = isOpen ? "none" : "flex";
          if (!isOpen) generateAndSetPreview2();
        }
      });
      const slider = document.getElementById("gen-length-slider");
      const numDisplay = document.getElementById("gen-length-num");
      slider?.addEventListener("input", () => {
        if (numDisplay) numDisplay.textContent = slider.value;
        generateAndSetPreview2();
      });
      ["chk-upper", "chk-lower", "chk-digits", "chk-symbols"].forEach((id) => {
        const el = document.getElementById(id);
        el?.addEventListener("change", () => {
          el.parentElement?.classList.toggle("active", el.checked);
          generateAndSetPreview2();
        });
      });
      document.getElementById("btn-regen-pwd")?.addEventListener("click", generateAndSetPreview2);
      document.getElementById("btn-apply-pwd")?.addEventListener("click", () => {
        if (genPanel) genPanel.style.display = "none";
      });
      const totpInput = document.getElementById("field-totp");
      const totpPreviewBox = document.getElementById("totp-preview-container");
      totpInput?.addEventListener("input", () => {
        const key = totpInput.value.trim().replace(/\s+/g, "");
        if (key.length >= 8) {
          if (totpPreviewBox) totpPreviewBox.style.display = "block";
          startAddTotpLivePreview(key);
        } else {
          if (totpPreviewBox) totpPreviewBox.style.display = "none";
          if (addTotpInterval) {
            clearInterval(addTotpInterval);
            addTotpInterval = null;
          }
        }
      });
      document.getElementById("btn-add-more-url")?.addEventListener("click", () => {
        addUrlInputRow2("");
      });
    }
    if (type === "alias") {
      document.getElementById("btn-refresh-alias")?.addEventListener("click", () => {
        const aliasInput = document.getElementById("field-username");
        if (aliasInput) {
          aliasInput.value = `kloak.${Math.random().toString(36).substring(2, 7)}@kloak.link`;
        }
      });
    }
    if (type === "card") {
      const cardInput = document.getElementById("field-cardnumber");
      cardInput?.addEventListener("input", () => {
        let v = cardInput.value.replace(/\D/g, "").substring(0, 16);
        cardInput.value = v.replace(/(\d{4})/g, "$1 ").trim();
      });
      const expInput = document.getElementById("field-expiry");
      expInput?.addEventListener("input", () => {
        let v = expInput.value.replace(/\D/g, "").substring(0, 4);
        if (v.length >= 2) expInput.value = `${v.substring(0, 2)}/${v.substring(2)}`;
        else expInput.value = v;
      });
    }
    document.getElementById("btn-save-create")?.addEventListener("click", async () => {
      if (addTotpInterval) {
        clearInterval(addTotpInterval);
        addTotpInterval = null;
      }
      const title = document.getElementById("field-title")?.value || "Untitled";
      const notes = document.getElementById("field-notes")?.value || "";
      const newItem = {
        title,
        notes,
        urls: [],
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      if (type === "login") {
        newItem.type = "login";
        newItem.username = document.getElementById("field-username")?.value || "";
        newItem.password = document.getElementById("field-password")?.value || "";
        const totp = document.getElementById("field-totp")?.value || "";
        if (totp) newItem.totpSecret = totp.replace(/\s+/g, "");
        const urlInputs = document.querySelectorAll(".url-input");
        urlInputs.forEach((u) => {
          if (u.value.trim()) newItem.urls.push(u.value.trim());
        });
      } else if (type === "alias") {
        const aliasMail = document.getElementById("field-username")?.value || "";
        const fwd = document.getElementById("field-forward")?.value || "";
        newItem.type = "email_alias";
        newItem.username = aliasMail;
        newItem.alias = {
          aliasEmail: aliasMail,
          forwardTo: fwd,
          provider: "DuckDuckGo"
        };
        newItem.notes = fwd ? `Forwarding to: ${fwd}
${notes}` : notes;
      } else if (type === "card") {
        const cardNum = document.getElementById("field-cardnumber")?.value || "";
        const cardHolder = document.getElementById("field-cardholder")?.value || "";
        const expiry = document.getElementById("field-expiry")?.value || "";
        const cvv = document.getElementById("field-cvv")?.value || "";
        const pin = document.getElementById("field-pin")?.value || "";
        const [expM, expY] = expiry.split("/");
        newItem.type = "card";
        newItem.username = cardHolder ? `${cardHolder} (\u2022\u2022\u2022\u2022 ${cardNum.slice(-4)})` : `\u2022\u2022\u2022\u2022 ${cardNum.slice(-4)}`;
        newItem.password = cvv;
        newItem.card = {
          cardholderName: cardHolder,
          number: cardNum.replace(/\s+/g, ""),
          brand: "visa",
          expMonth: expM,
          expYear: expY,
          cvv
        };
        newItem.notes = `Card: ${cardNum}
Expiry: ${expiry}
CVV: ${cvv}${pin ? "\nPIN: " + pin : ""}
${notes}`;
      } else if (type === "identity") {
        const fn = document.getElementById("field-firstname")?.value || "";
        const ln = document.getElementById("field-lastname")?.value || "";
        const em = document.getElementById("field-email")?.value || "";
        const ph = document.getElementById("field-phone")?.value || "";
        const addr = document.getElementById("field-address")?.value || "";
        const city = document.getElementById("field-city")?.value || "";
        const zip = document.getElementById("field-zip")?.value || "";
        newItem.type = "identity";
        newItem.username = `${fn} ${ln}`.trim() || em;
        newItem.email = em;
        newItem.identity = {
          firstName: fn,
          lastName: ln,
          email: em,
          phone: ph,
          address1: addr,
          city,
          zip
        };
        newItem.notes = `Phone: ${ph}
Address: ${addr}, ${city} ${zip}
${notes}`;
      } else if (type === "authenticator") {
        const issuer = document.getElementById("field-auth-issuer")?.value || "";
        const secret = document.getElementById("field-auth-secret")?.value || "";
        const algo = document.getElementById("field-auth-algo")?.value || "TOTP";
        const digits = parseInt(document.getElementById("field-auth-digits")?.value || "6", 10);
        const period = parseInt(document.getElementById("field-auth-period")?.value || "30", 10);
        newItem.type = "authenticator";
        newItem.username = issuer || void 0;
        newItem.totpSecret = secret.replace(/\s+/g, "") || void 0;
        newItem.authenticatorDetails = {
          issuer: issuer || void 0,
          algorithm: algo,
          digits,
          period
        };
      } else if (type === "note") {
        newItem.type = "secure_note";
      }
      await saveVaultItemDirect(newItem);
      chrome.runtime.sendMessage({ type: "ADD_ITEM", item: newItem }, (res) => {
        if (res?.success) {
          const created = res.item || newItem;
          allItems.push(created);
          applyFilterAndSort(false);
          selectItem(created);
        }
      });
    });
  }
  function updateStrengthMeter(pwd, prefix = "str") {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (pwd.length >= 14) score++;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) score++;
    if (/\d/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) score++;
    const colors = ["#F54A4A", "#FF884D", "#FFB800", "#29C98F"];
    const labels = ["Weak", "Fair", "Good", "Strong"];
    for (let i = 1; i <= 4; i++) {
      const seg = document.getElementById(`${prefix}-${i}`);
      if (seg) {
        seg.style.background = i <= score ? colors[score - 1] : "#312E40";
      }
    }
    const lbl = document.getElementById(`${prefix}-label`);
    if (lbl) {
      lbl.textContent = score > 0 ? labels[score - 1] : "Very weak";
      lbl.style.color = score > 0 ? colors[score - 1] : "var(--text-muted)";
    }
  }
  function showToast(msg) {
    let toast = document.getElementById("kloak-popup-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "kloak-popup-toast";
      toast.style.cssText = `
      position: fixed;
      bottom: 16px;
      left: 50%;
      transform: translateX(-50%);
      background: #1E1B2E;
      color: #10B981;
      border: 1px solid rgba(16, 185, 129, 0.3);
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      box-shadow: 0 4px 14px rgba(0,0,0,0.4);
      z-index: 99999;
      pointer-events: none;
      transition: opacity 0.3s ease;
    `;
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.style.opacity = "1";
    setTimeout(() => {
      if (toast) toast.style.opacity = "0";
    }, 2200);
  }
  function startAddTotpLivePreview(secret) {
    if (addTotpInterval) clearInterval(addTotpInterval);
    const update = () => {
      const code = generateTOTP(secret);
      const codeEl = document.getElementById("totp-live-code");
      const timerEl = document.getElementById("totp-live-timer");
      if (codeEl) codeEl.textContent = `${code.slice(0, 3)} ${code.slice(3)}`;
      if (timerEl) {
        const remaining = 30 - Math.floor(Date.now() / 1e3) % 30;
        timerEl.textContent = `\u23F1 ${remaining}s`;
      }
    };
    update();
    addTotpInterval = window.setInterval(update, 1e3);
  }
  function showGeneratorView() {
    const container = document.getElementById("detail-pane");
    if (!container) return;
    if (totpInterval) {
      clearInterval(totpInterval);
      totpInterval = null;
    }
    if (addTotpInterval) {
      clearInterval(addTotpInterval);
      addTotpInterval = null;
    }
    isGeneratorOpen = true;
    isSessionsViewOpen = false;
    activeItem = null;
    setWorkspaceMode("generator");
    document.querySelectorAll(".list-item").forEach((el) => el.classList.remove("active"));
    if (!currentGenPassword) {
      currentGenPassword = generateSecurePassword();
    }
    renderGeneratorUI(container);
  }
  function formatPasswordHtml(pwd, mode) {
    if (mode === "passphrase") {
      return pwd.split("-").map((w) => `<span class="char-upper">${w}</span>`).join('<span class="char-symbol">-</span>');
    }
    let html = "";
    for (let i = 0; i < pwd.length; i++) {
      const char = pwd[i];
      if (/[0-9]/.test(char)) {
        html += `<span class="char-digit">${char}</span>`;
      } else if (/[A-Z]/.test(char)) {
        html += `<span class="char-upper">${char}</span>`;
      } else if (/[^a-zA-Z0-9]/.test(char)) {
        html += `<span class="char-symbol">${char}</span>`;
      } else {
        html += `<span>${char}</span>`;
      }
    }
    return html;
  }
  function renderGeneratorUI(container) {
    const entropy = calculateEntropy(currentGenPassword);
    const formattedPasswordHtml = formatPasswordHtml(currentGenPassword, genMode);
    container.innerHTML = `
    <div class="generator-view">
      <div class="detail-header" style="margin-bottom: 8px;">
        <div style="display: flex; align-items: center; gap: 8px;">
          <div class="card-icon" style="color: var(--accent); margin-right: 0;">
            <svg viewBox="0 0 24 24"><path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/></svg>
          </div>
          <div>
            <div class="detail-title" style="font-size: 16px;">Password Generator</div>
            <div style="font-size: 11px; color: var(--text-muted);">High-entropy random key generator</div>
          </div>
        </div>
      </div>

      <!-- Main Result & Strength Card -->
      <div class="gen-main-card">
        <div class="gen-display-row">
          <div class="gen-password-text" id="gen-live-text">${formattedPasswordHtml}</div>
          <div class="gen-actions-group">
            <button class="gen-btn-round" id="btn-view-regen" title="Regenerate Password">
              <svg viewBox="0 0 24 24" style="width: 16px; height: 16px; fill: currentColor;"><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>
            </button>
            <button class="gen-btn-round" id="btn-view-copy" title="Copy to clipboard">
              <svg viewBox="0 0 24 24" style="width: 15px; height: 15px; fill: currentColor;"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
            </button>
          </div>
        </div>

        <div class="gen-strength-meter">
          <div class="gen-strength-header">
            <span class="gen-strength-label" id="gen-strength-label-text" style="color: ${entropy.color};">${entropy.label}</span>
            <span class="gen-strength-entropy" id="gen-strength-entropy-text">${entropy.bits} bits of entropy</span>
          </div>
          <div class="gen-strength-track">
            <div class="gen-strength-seg" id="gen-str-seg-1" style="background: ${entropy.score >= 1 ? entropy.color : "rgba(255,255,255,0.08)"};"></div>
            <div class="gen-strength-seg" id="gen-str-seg-2" style="background: ${entropy.score >= 2 ? entropy.color : "rgba(255,255,255,0.08)"};"></div>
            <div class="gen-strength-seg" id="gen-str-seg-3" style="background: ${entropy.score >= 3 ? entropy.color : "rgba(255,255,255,0.08)"};"></div>
            <div class="gen-strength-seg" id="gen-str-seg-4" style="background: ${entropy.score >= 4 ? entropy.color : "rgba(255,255,255,0.08)"};"></div>
          </div>
        </div>
      </div>

      <!-- Main Action Buttons -->
      <div class="gen-actions-row">
        <button class="btn-gen-primary" id="btn-view-fill">
          <svg viewBox="0 0 24 24" style="width: 15px; height: 15px; fill: currentColor;"><path d="M7 2v11h3v9l7-12h-4l4-8z"/></svg>
          Fill on Active Page
        </button>
        <div class="gen-sub-actions">
          <button class="btn-gen-sub" id="btn-view-copy-full">
            \u{1F4CB} Copy Password
          </button>
          <button class="btn-gen-sub" id="btn-view-save-login">
            \u2795 Save as New Login
          </button>
        </div>
      </div>

      <!-- Config Card -->
      <div class="gen-config-card">
        <div class="gen-mode-toggle">
          <button class="gen-mode-btn ${genMode === "password" ? "active" : ""}" id="mode-btn-pwd">Password</button>
          <button class="gen-mode-btn ${genMode === "passphrase" ? "active" : ""}" id="mode-btn-phrase">Passphrase</button>
        </div>

        <!-- Password Controls -->
        <div id="gen-controls-pwd" style="display: ${genMode === "password" ? "flex" : "none"}; flex-direction: column; gap: 12px;">
          <div class="gen-slider-wrapper">
            <div class="gen-slider-head">
              <span>Password Length</span>
              <span class="gen-len-val" id="gen-view-len-num">${genLength}</span>
            </div>
            <input type="range" class="gen-slider" id="gen-view-slider" min="8" max="64" value="${genLength}">
            <div class="gen-presets-row" id="gen-pwd-presets">
              <span class="gen-preset-chip ${genLength === 16 ? "active" : ""}" data-len="16">16</span>
              <span class="gen-preset-chip ${genLength === 20 ? "active" : ""}" data-len="20">20</span>
              <span class="gen-preset-chip ${genLength === 24 ? "active" : ""}" data-len="24">24</span>
              <span class="gen-preset-chip ${genLength === 32 ? "active" : ""}" data-len="32">32</span>
              <span class="gen-preset-chip ${genLength === 48 ? "active" : ""}" data-len="48">48</span>
            </div>
          </div>

          <div class="gen-options-row" style="margin-top: 4px;">
            <label class="gen-chip ${genUseUpper ? "active" : ""}" id="chip-v-upper"><input type="checkbox" ${genUseUpper ? "checked" : ""} id="chk-v-upper"> A-Z</label>
            <label class="gen-chip ${genUseLower ? "active" : ""}" id="chip-v-lower"><input type="checkbox" ${genUseLower ? "checked" : ""} id="chk-v-lower"> a-z</label>
            <label class="gen-chip ${genUseDigits ? "active" : ""}" id="chip-v-digits"><input type="checkbox" ${genUseDigits ? "checked" : ""} id="chk-v-digits"> 0-9</label>
            <label class="gen-chip ${genUseSymbols ? "active" : ""}" id="chip-v-symbols"><input type="checkbox" ${genUseSymbols ? "checked" : ""} id="chk-v-symbols"> !@#$%</label>
            <label class="gen-chip ${genAvoidAmbiguous ? "active" : ""}" id="chip-v-ambig" title="Avoid 1, l, I, 0, O"><input type="checkbox" ${genAvoidAmbiguous ? "checked" : ""} id="chk-v-ambig"> Avoid Ambiguous</label>
          </div>
        </div>

        <!-- Passphrase Controls -->
        <div id="gen-controls-phrase" style="display: ${genMode === "passphrase" ? "flex" : "none"}; flex-direction: column; gap: 12px;">
          <div class="gen-slider-wrapper">
            <div class="gen-slider-head">
              <span>Number of Words</span>
              <span class="gen-len-val" id="gen-view-words-num">${genPassphraseWords}</span>
            </div>
            <input type="range" class="gen-slider" id="gen-view-words-slider" min="3" max="8" value="${genPassphraseWords}">
            <div class="gen-presets-row" id="gen-phrase-presets">
              <span class="gen-preset-chip ${genPassphraseWords === 3 ? "active" : ""}" data-words="3">3 words</span>
              <span class="gen-preset-chip ${genPassphraseWords === 4 ? "active" : ""}" data-words="4">4 words</span>
              <span class="gen-preset-chip ${genPassphraseWords === 5 ? "active" : ""}" data-words="5">5 words</span>
              <span class="gen-preset-chip ${genPassphraseWords === 6 ? "active" : ""}" data-words="6">6 words</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Password History Card Placeholder -->
      <div id="gen-history-card-wrap"></div>
    </div>
  `;
    bindGeneratorEvents(container);
    updateHistoryUI(container);
  }
  function updateGeneratorDisplay(container) {
    const liveText = container.querySelector("#gen-live-text");
    if (liveText) {
      liveText.innerHTML = formatPasswordHtml(currentGenPassword, genMode);
    }
    const entropy = calculateEntropy(currentGenPassword);
    const labelText = container.querySelector("#gen-strength-label-text");
    if (labelText) {
      labelText.textContent = entropy.label;
      labelText.style.color = entropy.color;
    }
    const entropyText = container.querySelector("#gen-strength-entropy-text");
    if (entropyText) {
      entropyText.textContent = `${entropy.bits} bits of entropy`;
    }
    for (let i = 1; i <= 4; i++) {
      const seg = container.querySelector(`#gen-str-seg-${i}`);
      if (seg) {
        seg.style.background = entropy.score >= i ? entropy.color : "rgba(255,255,255,0.08)";
      }
    }
    const lenNum = container.querySelector("#gen-view-len-num");
    if (lenNum) lenNum.textContent = String(genLength);
    const wordsNum = container.querySelector("#gen-view-words-num");
    if (wordsNum) wordsNum.textContent = String(genPassphraseWords);
    container.querySelectorAll("#gen-pwd-presets .gen-preset-chip").forEach((chip) => {
      const len = chip.dataset.len;
      chip.classList.toggle("active", len === String(genLength));
    });
    container.querySelectorAll("#gen-phrase-presets .gen-preset-chip").forEach((chip) => {
      const words = chip.dataset.words;
      chip.classList.toggle("active", words === String(genPassphraseWords));
    });
  }
  function updateHistoryUI(container) {
    const wrap = container.querySelector("#gen-history-card-wrap");
    if (!wrap) return;
    if (passwordHistory.length === 0) {
      wrap.innerHTML = "";
      return;
    }
    wrap.innerHTML = `
    <div class="gen-history-card">
      <div class="gen-history-head">
        <span>Recent Passwords</span>
        <span style="font-size: 9px; cursor: pointer; color: var(--text-muted);" id="btn-clear-history">Clear</span>
      </div>
      <div class="gen-history-list">
        ${passwordHistory.slice(0, 4).map((h) => `
          <div class="gen-history-item">
            <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 250px;">${h.password}</span>
            <button class="kloak-mini-btn btn-copy-hist" data-pwd="${h.password}" title="Copy">\u{1F4CB}</button>
          </div>
        `).join("")}
      </div>
    </div>
  `;
    wrap.querySelector("#btn-clear-history")?.addEventListener("click", () => {
      passwordHistory = [];
      updateHistoryUI(container);
    });
    wrap.querySelectorAll(".btn-copy-hist").forEach((b) => {
      b.addEventListener("click", async (e) => {
        e.stopPropagation();
        const pwd = b.dataset.pwd;
        if (pwd) {
          await copyToClipboardText(pwd);
          b.textContent = "\u2713";
          setTimeout(() => {
            b.textContent = "\u{1F4CB}";
          }, 1200);
        }
      });
    });
  }
  function bindGeneratorEvents(container) {
    const regenBtn = container.querySelector("#btn-view-regen");
    const copyBtn = container.querySelector("#btn-view-copy");
    const copyFullBtn = container.querySelector("#btn-view-copy-full");
    const fillBtn = container.querySelector("#btn-view-fill");
    const saveLoginBtn = container.querySelector("#btn-view-save-login");
    const doRegenerate = () => {
      if (currentGenPassword && !passwordHistory.some((h) => h.password === currentGenPassword)) {
        passwordHistory.unshift({ password: currentGenPassword, timestamp: Date.now() });
        if (passwordHistory.length > 10) passwordHistory.pop();
      }
      currentGenPassword = generateSecurePassword();
      if (regenBtn) {
        regenBtn.classList.add("spinning");
        setTimeout(() => regenBtn.classList.remove("spinning"), 400);
      }
      updateGeneratorDisplay(container);
      updateHistoryUI(container);
    };
    regenBtn?.addEventListener("click", doRegenerate);
    const doCopy = async (btn) => {
      if (currentGenPassword) {
        await copyToClipboardText(currentGenPassword);
        if (btn) {
          const orig = btn.innerHTML;
          btn.innerHTML = `\u2713 Copied!`;
          setTimeout(() => {
            btn.innerHTML = orig;
          }, 1500);
        }
      }
    };
    copyBtn?.addEventListener("click", () => doCopy(copyBtn));
    copyFullBtn?.addEventListener("click", () => doCopy(copyFullBtn));
    fillBtn?.addEventListener("click", async () => {
      if (currentGenPassword) {
        await copyToClipboardText(currentGenPassword);
        if (currentTabId) {
          chrome.tabs.sendMessage(currentTabId, {
            type: "INJECT_GENERATED_PASSWORD",
            password: currentGenPassword
          }).catch(() => null);
        }
        if (fillBtn) {
          const orig = fillBtn.innerHTML;
          fillBtn.innerHTML = `\u2713 Filled into page & copied!`;
          fillBtn.style.background = "#29C98F";
          setTimeout(() => {
            fillBtn.innerHTML = orig;
            fillBtn.style.background = "";
          }, 1800);
        }
      }
    });
    saveLoginBtn?.addEventListener("click", () => {
      const formattedTitle = activeDomain ? activeDomain.charAt(0).toUpperCase() + activeDomain.slice(1).split(".")[0] : "New Login";
      showAddForm("login", {
        title: formattedTitle,
        password: currentGenPassword,
        url: activeTabUrl
      });
    });
    const modePwdBtn = container.querySelector("#mode-btn-pwd");
    const modePhraseBtn = container.querySelector("#mode-btn-phrase");
    const pwdControls = container.querySelector("#gen-controls-pwd");
    const phraseControls = container.querySelector("#gen-controls-phrase");
    modePwdBtn?.addEventListener("click", () => {
      if (genMode !== "password") {
        genMode = "password";
        modePwdBtn.classList.add("active");
        modePhraseBtn?.classList.remove("active");
        if (pwdControls) {
          pwdControls.style.display = "flex";
          triggerScopedAnimation(pwdControls, "kloak-panel-swap");
        }
        if (phraseControls) phraseControls.style.display = "none";
        currentGenPassword = generateSecurePassword();
        updateGeneratorDisplay(container);
      }
    });
    modePhraseBtn?.addEventListener("click", () => {
      if (genMode !== "passphrase") {
        genMode = "passphrase";
        modePhraseBtn.classList.add("active");
        modePwdBtn?.classList.remove("active");
        if (pwdControls) pwdControls.style.display = "none";
        if (phraseControls) {
          phraseControls.style.display = "flex";
          triggerScopedAnimation(phraseControls, "kloak-panel-swap");
        }
        currentGenPassword = generateSecurePassword();
        updateGeneratorDisplay(container);
      }
    });
    const slider = container.querySelector("#gen-view-slider");
    slider?.addEventListener("input", () => {
      genLength = parseInt(slider.value, 10);
      currentGenPassword = generateSecurePassword();
      updateGeneratorDisplay(container);
    });
    const wordsSlider = container.querySelector("#gen-view-words-slider");
    wordsSlider?.addEventListener("input", () => {
      genPassphraseWords = parseInt(wordsSlider.value, 10);
      currentGenPassword = generateSecurePassword();
      updateGeneratorDisplay(container);
    });
    container.querySelectorAll("#gen-pwd-presets .gen-preset-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const len = chip.dataset.len;
        if (len) {
          genLength = parseInt(len, 10);
          if (slider) slider.value = String(genLength);
          currentGenPassword = generateSecurePassword();
          updateGeneratorDisplay(container);
        }
      });
    });
    container.querySelectorAll("#gen-phrase-presets .gen-preset-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const words = chip.dataset.words;
        if (words) {
          genPassphraseWords = parseInt(words, 10);
          if (wordsSlider) wordsSlider.value = String(genPassphraseWords);
          currentGenPassword = generateSecurePassword();
          updateGeneratorDisplay(container);
        }
      });
    });
    const bindCheck = (id, propSetter) => {
      const chk = container.querySelector(`#${id}`);
      chk?.addEventListener("change", () => {
        chk.parentElement?.classList.toggle("active", chk.checked);
        propSetter(chk.checked);
        if (!genUseUpper && !genUseLower && !genUseDigits && !genUseSymbols) {
          genUseLower = true;
          const lowerChk = container.querySelector("#chk-v-lower");
          if (lowerChk) {
            lowerChk.checked = true;
            lowerChk.parentElement?.classList.add("active");
          }
        }
        currentGenPassword = generateSecurePassword();
        updateGeneratorDisplay(container);
      });
    };
    bindCheck("chk-v-upper", (v) => genUseUpper = v);
    bindCheck("chk-v-lower", (v) => genUseLower = v);
    bindCheck("chk-v-digits", (v) => genUseDigits = v);
    bindCheck("chk-v-symbols", (v) => genUseSymbols = v);
    bindCheck("chk-v-ambig", (v) => genAvoidAmbiguous = v);
  }
  async function copyToClipboardText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }
  function renderSmartSuggestions(items) {
    const container = document.getElementById("suggested-container");
    const titleEl = document.getElementById("suggested-title");
    const listEl = document.getElementById("suggested-list");
    if (!container || !titleEl || !listEl) return;
    if (!activeDomain) {
      container.style.display = "none";
      return;
    }
    const cleanDomain = activeDomain.toLowerCase();
    const domainPrefix = cleanDomain.split(".")[0];
    const matched = items.filter((item) => {
      const titleMatch = (item.title || "").toLowerCase().includes(domainPrefix);
      const urlMatch = (item.urls || []).some((u) => {
        try {
          return new URL(u).hostname.replace("www.", "").toLowerCase() === cleanDomain;
        } catch {
          return u.toLowerCase().includes(cleanDomain);
        }
      });
      return titleMatch || urlMatch;
    });
    if (matched.length === 0) {
      container.style.display = "none";
      return;
    }
    container.style.display = "flex";
    titleEl.textContent = `SUGGESTED FOR ${activeDomain.toUpperCase()}`;
    listEl.innerHTML = "";
    matched.slice(0, 3).forEach((item) => {
      const row = document.createElement("div");
      row.className = "suggested-row";
      const avatar = document.createElement("div");
      avatar.className = "item-avatar";
      renderItemAvatar(avatar, item, 26);
      const info = document.createElement("div");
      info.className = "item-info";
      const titleDiv = document.createElement("div");
      titleDiv.className = "item-title";
      titleDiv.textContent = item.title || activeDomain;
      const subDiv = document.createElement("div");
      subDiv.className = "item-subtitle";
      subDiv.textContent = item.username || "no username";
      info.appendChild(titleDiv);
      info.appendChild(subDiv);
      const btn = document.createElement("button");
      btn.className = "btn-suggested-action";
      btn.innerHTML = `
      <svg viewBox="0 0 24 24"><path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/></svg>
      <span>Copy Pass</span>
    `;
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        if (item.password) {
          await copyToClipboardText(item.password);
          btn.classList.add("copied");
          btn.innerHTML = `
          <svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
          <span>Copied</span>
        `;
          if (currentTabId) {
            chrome.tabs.sendMessage(currentTabId, {
              type: "INJECT_CREDENTIALS",
              username: item.username,
              password: item.password
            }).catch(() => null);
          }
          setTimeout(() => {
            btn.classList.remove("copied");
            btn.innerHTML = `
            <svg viewBox="0 0 24 24"><path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/></svg>
            <span>Copy Pass</span>
          `;
          }, 1800);
        }
      });
      row.appendChild(avatar);
      row.appendChild(info);
      row.appendChild(btn);
      row.addEventListener("click", () => selectItem(item));
      listEl.appendChild(row);
    });
  }
  var DIRECT_NATIVE_HOST = "app.kloak.native";
  var cachedDirectDaemonToken = null;
  async function getDaemonTokenDirect() {
    if (cachedDirectDaemonToken) return cachedDirectDaemonToken;
    try {
      const stored = await chrome.storage.local.get("kloakDaemonToken");
      if (stored && stored.kloakDaemonToken) {
        cachedDirectDaemonToken = stored.kloakDaemonToken;
        return cachedDirectDaemonToken;
      }
    } catch {
    }
    const token = await new Promise((resolve) => {
      try {
        chrome.runtime.sendNativeMessage(
          DIRECT_NATIVE_HOST,
          { jsonrpc: "2.0", id: Date.now(), method: "daemon.getToken", params: {} },
          (response) => {
            if (chrome.runtime.lastError || !response || !response.result || !response.result.token) {
              resolve(null);
            } else {
              resolve(response.result.token);
            }
          }
        );
      } catch {
        resolve(null);
      }
    });
    if (token) {
      cachedDirectDaemonToken = token;
      try {
        chrome.storage.local.set({ kloakDaemonToken: token });
      } catch {
      }
    }
    return token;
  }
  async function fetchVaultItemsDirect() {
    try {
      const token = await getDaemonTokenDirect();
      const statusRes = await fetch("http://127.0.0.1:53152/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "vault.status", params: token ? { token } : {} })
      });
      if (!statusRes.ok) return null;
      const statusData = await statusRes.json();
      if (!statusData?.result?.isUnlocked) {
        return { isUnlocked: false, items: [] };
      }
      const itemsRes = await fetch("http://127.0.0.1:53152/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "vault.getItems", params: token ? { token } : {} })
      });
      if (!itemsRes.ok) return { isUnlocked: true, items: [] };
      const itemsData = await itemsRes.json();
      return {
        isUnlocked: true,
        items: Array.isArray(itemsData?.result) ? itemsData.result : []
      };
    } catch {
      return null;
    }
  }
  async function unlockVaultDirect(password) {
    try {
      const token = await getDaemonTokenDirect();
      const res = await fetch("http://127.0.0.1:53152/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "vault.unlock",
          params: { masterPassword: password, ...token ? { token } : {} }
        })
      });
      if (!res.ok) return { success: false, error: "HTTP error " + res.status };
      const data = await res.json();
      if (data.error) {
        return { success: false, error: data.error.message || "Incorrect master password" };
      }
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message || "Connection failed" };
    }
  }
  async function unlockVaultWithBiometricsDirect() {
    try {
      const token = await getDaemonTokenDirect();
      const res = await fetch("http://127.0.0.1:53152/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "vault.unlockWithBiometrics",
          params: token ? { token } : {}
        })
      });
      if (!res.ok) return { success: false, error: "HTTP error " + res.status };
      const data = await res.json();
      if (data.error) {
        return { success: false, error: data.error.message || "Touch ID verification failed" };
      }
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message || "Connection failed" };
    }
  }
  async function lockVaultDirect() {
    try {
      const token = await getDaemonTokenDirect();
      const res = await fetch("http://127.0.0.1:53152/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "vault.lock",
          params: token ? { token } : {}
        })
      });
      return res.ok;
    } catch {
      return false;
    }
  }
  async function saveVaultItemDirect(item) {
    const normalizedItem = {
      ...item,
      id: item.id,
      type: item.type || "login",
      title: item.title || "Untitled",
      username: item.username || "",
      password: item.password || "",
      urls: Array.isArray(item.urls) ? item.urls : [],
      notes: item.notes || "",
      tags: Array.isArray(item.tags) ? item.tags : [],
      favorite: Boolean(item.favorite),
      trashed: Boolean(item.trashed),
      usedRecoveryCodes: Array.isArray(item.usedRecoveryCodes) ? item.usedRecoveryCodes : [],
      createdAt: item.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      ...item.totpSecret ? { totpSecret: item.totpSecret } : {},
      ...item.oauth ? { oauth: item.oauth } : {},
      ...item.sessionPolicy ? { sessionPolicy: item.sessionPolicy } : {},
      ...Array.isArray(item.passwordHistory) && item.passwordHistory.length > 0 ? { passwordHistory: item.passwordHistory } : {}
    };
    try {
      const token = await getDaemonTokenDirect();
      let res = await fetch("http://127.0.0.1:53152/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "vault.saveItem",
          params: { item: normalizedItem, ...token ? { token } : {} }
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (!data.error && data.result) {
          return true;
        }
      }
      res = await fetch("http://127.0.0.1:53152/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "vault.updateItem",
          params: { id: normalizedItem.id, updates: normalizedItem, item: normalizedItem, ...token ? { token } : {} }
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (!data.error && data.result) {
          return true;
        }
      }
      res = await fetch("http://127.0.0.1:53152/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: Date.now(),
          method: "vault.addItem",
          params: { item: normalizedItem, ...token ? { token } : {} }
        })
      });
      if (res.ok) {
        const data = await res.json();
        if (!data.error && data.result) {
          return true;
        }
      }
    } catch {
    }
    return false;
  }
  function updateHardwareKeyVisibility() {
    const hwDivider = document.getElementById("unlock-hw-divider");
    const hwBtn = document.getElementById("btn-unlock-hardware-key");
    if (!hwDivider || !hwBtn) return;
    chrome.runtime.sendMessage({ type: "GET_HARDWARE_KEY_CONFIG" }, (res) => {
      const isConfigured = !!(res && res.hardwareKey && res.hardwareKey.enabled);
      hwDivider.style.display = isConfigured ? "flex" : "none";
      hwBtn.style.display = isConfigured ? "flex" : "none";
    });
  }
  function showUnlockView(statusMessage) {
    const unlockView = document.getElementById("unlock-view");
    if (unlockView) {
      unlockView.style.display = "flex";
    }
    const pwdInput = document.getElementById("unlock-password");
    if (pwdInput) {
      pwdInput.value = "";
      setTimeout(() => pwdInput.focus(), 60);
    }
    const errorEl = document.getElementById("unlock-error");
    if (errorEl) errorEl.style.display = "none";
    const statusEl = document.getElementById("unlock-daemon-status");
    if (statusEl) {
      statusEl.textContent = statusMessage || "Connected to Kloak Core Helper";
    }
    updateHardwareKeyVisibility();
  }
  function hideUnlockView() {
    const unlockView = document.getElementById("unlock-view");
    if (unlockView) {
      unlockView.style.display = "none";
    }
    requestAnimationFrame(() => syncRailActivePill());
  }
  function setupUnlockView() {
    const form = document.getElementById("unlock-form");
    const pwdInput = document.getElementById("unlock-password");
    const toggleBtn = document.getElementById("btn-toggle-unlock-pwd");
    const eyeIcon = document.getElementById("eye-icon-unlock");
    const errorEl = document.getElementById("unlock-error");
    const submitBtn = document.getElementById("btn-submit-unlock");
    const btnText = document.getElementById("unlock-btn-text");
    const spinner = document.getElementById("unlock-spinner");
    if (toggleBtn && pwdInput) {
      toggleBtn.addEventListener("click", () => {
        const isPassword = pwdInput.type === "password";
        pwdInput.type = isPassword ? "text" : "password";
        if (eyeIcon) {
          eyeIcon.innerHTML = isPassword ? '<path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.44-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>' : '<path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>';
        }
      });
    }
    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const password = pwdInput?.value || "";
        if (!password) {
          if (errorEl) {
            errorEl.textContent = "Please enter your master password.";
            errorEl.style.display = "block";
          }
          return;
        }
        if (submitBtn) submitBtn.disabled = true;
        if (btnText) btnText.textContent = "Unlocking...";
        if (spinner) spinner.style.display = "inline-block";
        if (errorEl) errorEl.style.display = "none";
        try {
          let unlockSuccess = false;
          let errorMessage = "";
          const directRes = await unlockVaultDirect(password);
          if (directRes.success) {
            unlockSuccess = true;
          } else {
            errorMessage = directRes.error || "";
            const bgRes = await new Promise((resolve) => {
              chrome.runtime.sendMessage({ type: "UNLOCK_VAULT", password }, (response) => {
                resolve(response);
              });
            });
            if (bgRes && bgRes.success) {
              unlockSuccess = true;
            } else if (bgRes && bgRes.error) {
              errorMessage = bgRes.error;
            }
          }
          if (unlockSuccess) {
            hideUnlockView();
            if (pwdInput) pwdInput.value = "";
            await loadLogins();
          } else {
            if (errorEl) {
              errorEl.textContent = errorMessage || "Incorrect master password. Please try again.";
              errorEl.style.display = "block";
            }
            if (pwdInput) {
              pwdInput.select();
              pwdInput.focus();
            }
          }
        } catch (err) {
          if (errorEl) {
            errorEl.textContent = err.message || "Unlock failed. Ensure Kloak is running.";
            errorEl.style.display = "block";
          }
        } finally {
          if (submitBtn) submitBtn.disabled = false;
          if (btnText) btnText.textContent = "Unlock Vault";
          if (spinner) spinner.style.display = "none";
        }
      });
    }
    const touchIdBtn = document.getElementById("btn-unlock-touch-id");
    const touchIdText = document.getElementById("touch-id-btn-text");
    if (touchIdBtn) {
      touchIdBtn.addEventListener("click", async () => {
        if (errorEl) errorEl.style.display = "none";
        touchIdBtn.classList.add("active");
        if (touchIdText) touchIdText.textContent = "Touch ID Sensor...";
        try {
          let unlockSuccess = false;
          let errorMessage = "";
          const directRes = await unlockVaultWithBiometricsDirect();
          if (directRes.success) {
            unlockSuccess = true;
          } else {
            errorMessage = directRes.error || "";
            const bgRes = await new Promise((resolve) => {
              chrome.runtime.sendMessage({ type: "UNLOCK_WITH_TOUCH_ID" }, resolve);
            });
            if (bgRes && bgRes.success) {
              unlockSuccess = true;
            } else if (bgRes && bgRes.error) {
              errorMessage = bgRes.error;
            }
          }
          if (unlockSuccess) {
            hideUnlockView();
            await loadLogins();
            showToast("\u2713 Vault unlocked with Touch ID");
          } else {
            if (errorEl) {
              errorEl.textContent = errorMessage || "Touch ID authentication failed or was cancelled.";
              errorEl.style.display = "block";
            }
          }
        } catch (err) {
          if (errorEl) {
            errorEl.textContent = err.message || "Touch ID authentication cancelled.";
            errorEl.style.display = "block";
          }
        } finally {
          touchIdBtn.classList.remove("active");
          if (touchIdText) touchIdText.textContent = "Unlock with Touch ID";
        }
      });
    }
    const hwKeyBtn = document.getElementById("btn-unlock-hardware-key");
    const hwKeyText = document.getElementById("hw-key-btn-text");
    if (hwKeyBtn) {
      hwKeyBtn.addEventListener("click", async () => {
        if (errorEl) errorEl.style.display = "none";
        hwKeyBtn.classList.add("active");
        if (hwKeyText) hwKeyText.textContent = "Touch your Security Key...";
        try {
          const configRes = await new Promise((resolve) => {
            chrome.runtime.sendMessage({ type: "GET_HARDWARE_KEY_CONFIG" }, resolve);
          });
          const hwConfig = configRes?.hardwareKey;
          const credIds = hwConfig?.credentials?.map((c) => c.id);
          const saltHex = hwConfig?.salt || "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";
          const { hardwareSecret } = await authenticateHardwareSecurityKey({
            credentialIds: credIds,
            saltHex
          });
          const unlockRes = await new Promise((resolve) => {
            chrome.runtime.sendMessage({
              type: "UNLOCK_VAULT_WITH_HARDWARE_KEY",
              hardwareSecret
            }, resolve);
          });
          if (unlockRes && unlockRes.success) {
            hideUnlockView();
            await loadLogins();
            showToast("\u2713 Vault unlocked with Hardware Security Key");
          } else {
            if (errorEl) {
              errorEl.textContent = unlockRes?.error || "Hardware key verification failed.";
              errorEl.style.display = "block";
            }
          }
        } catch (err) {
          if (errorEl) {
            errorEl.textContent = err.message || "Hardware key authentication cancelled.";
            errorEl.style.display = "block";
          }
        } finally {
          hwKeyBtn.classList.remove("active");
          if (hwKeyText) hwKeyText.textContent = "Unlock with Hardware Key";
        }
      });
    }
  }
  function setupLockBtn() {
    const lockBtn = document.getElementById("btn-lock");
    if (lockBtn) {
      lockBtn.addEventListener("click", async () => {
        await lockVaultDirect();
        chrome.runtime.sendMessage({ type: "LOCK_VAULT" }).catch(() => null);
        allItems = [];
        activeItem = null;
        const sidebarList = document.getElementById("sidebar-list");
        if (sidebarList) sidebarList.innerHTML = "";
        const detailPane = document.getElementById("detail-pane");
        if (detailPane) detailPane.innerHTML = '<div class="detail-empty">Vault locked</div>';
        showUnlockView();
      });
    }
    chrome.runtime.onMessage.addListener((message) => {
      if (message.type === "VAULT_STATE_CHANGED") {
        if (!message.isUnlocked) {
          allItems = [];
          activeItem = null;
          const sidebarList = document.getElementById("sidebar-list");
          if (sidebarList) sidebarList.innerHTML = "";
          const detailPane = document.getElementById("detail-pane");
          if (detailPane) detailPane.innerHTML = '<div class="detail-empty">Vault locked</div>';
          showUnlockView();
        } else {
          loadLogins();
        }
      }
    });
  }
  async function loadLogins(retryCount = 0) {
    const direct = await fetchVaultItemsDirect();
    if (direct) {
      if (direct.isUnlocked) {
        hideUnlockView();
        allItems = direct.items;
        renderSmartSuggestions(allItems);
        applyFilterAndSort();
        refreshSessionAlertDot();
        const sorted = getFilteredAndSortedItems();
        if (sorted.length > 0 && !activeItem && activeWorkspace === "vault") selectItem(sorted[0]);
        if (activeWorkspace === "vault") {
          setTimeout(() => document.getElementById("search-input")?.focus(), 40);
        }
        return;
      } else {
        showUnlockView();
        return;
      }
    }
    chrome.runtime.sendMessage({ type: "SEARCH_VAULT", query: "" }, (searchRes) => {
      if (searchRes && searchRes.isUnlocked) {
        hideUnlockView();
        allItems = searchRes.items || [];
        renderSmartSuggestions(allItems);
        applyFilterAndSort();
        refreshSessionAlertDot();
        const sorted = getFilteredAndSortedItems();
        if (sorted.length > 0 && !activeItem && activeWorkspace === "vault") selectItem(sorted[0]);
        if (activeWorkspace === "vault") {
          setTimeout(() => document.getElementById("search-input")?.focus(), 40);
        }
      } else {
        chrome.runtime.sendMessage({ type: "GET_STATUS" }, (statusRes) => {
          if (statusRes && statusRes.isUnlocked && retryCount < 2) {
            setTimeout(() => loadLogins(retryCount + 1), 300);
          } else {
            showUnlockView();
          }
        });
      }
    });
  }
  function renderItemAvatar(avatarEl, item, size = 32) {
    avatarEl.innerHTML = "";
    avatarEl.classList.remove("has-image");
    const domains = resolveItemDomains({
      urls: item.urls,
      title: item.title,
      oauthProvider: item.oauthProvider || item.oauth?.provider,
      domain: item.domain
    });
    if (domains.length === 0 && isRecoveryCodeNote(item)) {
      avatarEl.classList.add("kloak-category-avatar");
      avatarEl.innerHTML = `<svg viewBox="0 0 24 24" style="width: ${Math.round(size * 0.5)}px; height: ${Math.round(size * 0.5)}px; fill: #10B981;"><path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/></svg>`;
      avatarEl.style.color = "#10B981";
      avatarEl.style.width = `${size}px`;
      avatarEl.style.height = `${size}px`;
      avatarEl.style.borderRadius = `${Math.max(4, Math.round(size * 0.2237))}px`;
      avatarEl.style.display = "inline-flex";
      avatarEl.style.alignItems = "center";
      avatarEl.style.justifyContent = "center";
      avatarEl.style.background = "rgba(16, 185, 129, 0.12)";
      return;
    }
    if (domains.length === 0 && item.type && item.type !== "login" && PROTON_ICONS[item.type]) {
      avatarEl.classList.add("kloak-category-avatar");
      avatarEl.innerHTML = `<svg viewBox="0 0 24 24" style="width: ${Math.round(size * 0.5)}px; height: ${Math.round(size * 0.5)}px; fill: currentColor;"><path d="${PROTON_ICONS[item.type]}"/></svg>`;
      avatarEl.style.color = PROTON_COLORS[item.type] || "var(--text-muted)";
      avatarEl.style.width = `${size}px`;
      avatarEl.style.height = `${size}px`;
      avatarEl.style.borderRadius = `${Math.max(4, Math.round(size * 0.2237))}px`;
      avatarEl.style.display = "inline-flex";
      avatarEl.style.alignItems = "center";
      avatarEl.style.justifyContent = "center";
      avatarEl.style.background = "var(--bg-card)";
      return;
    }
    renderFavicon(avatarEl, { item, size });
  }
  var listTransitionTimeout = null;
  function renderSidebarList(items, animate = true) {
    const container = document.getElementById("sidebar-list");
    if (!container) return;
    if (listTransitionTimeout) {
      clearTimeout(listTransitionTimeout);
      listTransitionTimeout = null;
    }
    if (items.length === 0) {
      container.innerHTML = '<div style="padding: 16px; color: var(--text-muted); text-align: center; font-size: 11px;">No items found.</div>';
      return;
    }
    if (animate) {
      const existingRows = Array.from(container.querySelectorAll(".list-item[data-item-id]"));
      const newItemIds = new Set(items.map((i) => i.id));
      const leavingRows = existingRows.filter((r) => r.dataset.itemId && !newItemIds.has(r.dataset.itemId));
      if (leavingRows.length > 0 && existingRows.length > 0) {
        leavingRows.forEach((r) => r.classList.add("animating-out"));
        listTransitionTimeout = setTimeout(() => {
          listTransitionTimeout = null;
          executeRenderSidebarList(items, true);
        }, 190);
        return;
      }
    }
    executeRenderSidebarList(items, animate);
  }
  function createQuickCopyBtn(title, svgPath, value, toastMessage) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "list-quick-btn";
    btn.title = title;
    const originalIcon = `<svg viewBox="0 0 24 24"><path d="${svgPath}"/></svg>`;
    const checkIcon = `<svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>`;
    btn.innerHTML = originalIcon;
    btn.addEventListener("click", async (e) => {
      e.stopPropagation();
      await copyToClipboardText(value);
      btn.classList.add("copied");
      btn.innerHTML = checkIcon;
      showToast(toastMessage);
      setTimeout(() => {
        btn.classList.remove("copied");
        btn.innerHTML = originalIcon;
      }, 1400);
    });
    return btn;
  }
  function executeRenderSidebarList(items, animate = true) {
    const container = document.getElementById("sidebar-list");
    if (!container) return;
    if (items.length === 0) {
      const searchVal = document.getElementById("search-input")?.value?.trim();
      const hasFilter = Boolean(searchVal || favoritesOnly || currentCategory !== "all");
      container.innerHTML = `
      <div style="padding: 20px 12px; color: var(--text-muted); text-align: center; font-size: 11px; display: flex; flex-direction: column; align-items: center; gap: 8px;">
        <span>No matching items found.</span>
        ${hasFilter ? '<button type="button" id="btn-reset-list-filters" style="padding: 4px 10px; border-radius: 6px; border: 1px solid rgba(109,74,255,0.4); background: rgba(109,74,255,0.14); color: #DDD6FE; font-size: 10.5px; font-weight: 600; cursor: pointer;">Clear filters</button>' : ""}
      </div>
    `;
      document.getElementById("btn-reset-list-filters")?.addEventListener("click", () => {
        const searchEl = document.getElementById("search-input");
        if (searchEl) searchEl.value = "";
        const clearBtn = document.getElementById("btn-search-clear");
        if (clearBtn) clearBtn.style.display = "none";
        favoritesOnly = false;
        const favBtn = document.getElementById("btn-favorites-toggle");
        favBtn?.classList.remove("active");
        favBtn?.setAttribute("aria-pressed", "false");
        currentCategory = "all";
        updateActiveCategoryButton(document.getElementById("filter-all"));
        applyFilterAndSort(true);
      });
      return;
    }
    const firstPositions = /* @__PURE__ */ new Map();
    if (animate) {
      const existingRows = container.querySelectorAll(".list-item[data-item-id]");
      existingRows.forEach((row) => {
        const id = row.dataset.itemId;
        if (id) {
          firstPositions.set(id, row.getBoundingClientRect());
        }
      });
    }
    container.innerHTML = "";
    const newRows = [];
    items.forEach((item) => {
      const row = document.createElement("div");
      row.className = `list-item ${activeItem?.id === item.id ? "active" : ""}`;
      row.dataset.itemId = item.id;
      const avatar = document.createElement("div");
      avatar.className = "item-avatar";
      renderItemAvatar(avatar, item, 30);
      const info = document.createElement("div");
      info.className = "item-info";
      const titleEl = document.createElement("div");
      titleEl.className = "item-title";
      titleEl.style.display = "flex";
      titleEl.style.alignItems = "center";
      const titleSpan = document.createElement("span");
      titleSpan.style.overflow = "hidden";
      titleSpan.style.textOverflow = "ellipsis";
      titleSpan.style.whiteSpace = "nowrap";
      titleSpan.textContent = item.title || "Untitled";
      titleEl.appendChild(titleSpan);
      if (item.favorite && !favoritesOnly) {
        const star = document.createElement("span");
        star.className = "list-fav-star";
        star.title = "Favorite";
        star.textContent = "\u2605";
        titleEl.appendChild(star);
      }
      const subEl = document.createElement("div");
      subEl.className = "item-subtitle";
      let subText;
      if (isRecoveryCodeNote(item) && (!item.username || item.type !== "login")) {
        const codes = getRecoveryCodesList(item);
        const usedCount = Array.isArray(item.usedRecoveryCodes) ? item.usedRecoveryCodes.length : 0;
        const remaining = Math.max(0, codes.length - usedCount);
        subText = codes.length > 0 ? `${remaining}/${codes.length} Recovery Codes` : "Recovery Codes";
      } else {
        subText = item.username || item.identity?.fullName || item.card?.cardholderName || item.alias?.aliasEmail || item.authenticatorDetails?.issuer || (item.type === "secure_note" ? "Encrypted Note" : "no username");
      }
      subEl.textContent = subText;
      info.appendChild(titleEl);
      info.appendChild(subEl);
      row.appendChild(avatar);
      row.appendChild(info);
      if (item.username || item.password) {
        const actions = document.createElement("div");
        actions.className = "list-item-actions";
        if (item.username) {
          actions.appendChild(
            createQuickCopyBtn(
              "Copy username / email",
              "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
              item.username,
              "\u2713 Username copied"
            )
          );
        }
        if (item.password) {
          actions.appendChild(
            createQuickCopyBtn(
              "Copy password",
              "M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z",
              item.password,
              "\u2713 Password copied"
            )
          );
        }
        row.appendChild(actions);
      }
      if (item.type === "login" && item.password) {
        const risk = evaluateCredentialRisk(item, allItems);
        const gaugeWrap = document.createElement("div");
        gaugeWrap.className = "sidebar-risk-wrap";
        gaugeWrap.title = `${risk.label}: ${risk.score}% (${risk.entropyBits} bits entropy)`;
        gaugeWrap.innerHTML = renderCircumferenceSvg(risk.score, risk.color, 20, 2.2);
        row.appendChild(gaugeWrap);
      }
      row.addEventListener("click", () => selectItem(item));
      container.appendChild(row);
      newRows.push(row);
    });
    if (animate && firstPositions.size > 0) {
      newRows.forEach((row) => {
        const id = row.dataset.itemId;
        if (!id) return;
        const firstRect = firstPositions.get(id);
        if (firstRect) {
          const lastRect = row.getBoundingClientRect();
          const deltaY = firstRect.top - lastRect.top;
          if (deltaY !== 0) {
            row.style.transform = `translateY(${deltaY}px)`;
            row.style.transition = "none";
          }
        } else {
          row.style.opacity = "0";
          row.style.transform = "translateY(10px) scale(0.96)";
          row.style.transition = "none";
        }
      });
      void container.offsetHeight;
      requestAnimationFrame(() => {
        newRows.forEach((row) => {
          row.style.transition = "transform 0.32s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.28s ease, background 0.18s ease";
          row.style.transform = "";
          row.style.opacity = "";
        });
      });
    }
  }
  function selectItem(item) {
    const prevItemId = activeItem?.id;
    const wasSameWorkspace = activeWorkspace === "vault";
    setWorkspaceMode("vault");
    activeItem = item;
    if (totpInterval) {
      clearInterval(totpInterval);
      totpInterval = null;
    }
    if (addTotpInterval) {
      clearInterval(addTotpInterval);
      addTotpInterval = null;
    }
    const rows = document.querySelectorAll(".list-item[data-item-id]");
    rows.forEach((r) => {
      if (r.dataset.itemId === item.id) {
        r.classList.add("active");
      } else {
        r.classList.remove("active");
      }
    });
    renderDetailPane(item);
    if (wasSameWorkspace && prevItemId !== item.id) {
      triggerScopedAnimation(document.getElementById("detail-pane"), "kloak-cred-enter");
    }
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
  function getExtraNotesExcludingRecovery(item) {
    if (!item || !item.notes) return "";
    if (!isRecoveryCodeNote(item)) return item.notes;
    const codesSet = new Set(getRecoveryCodesList(item).map((c) => c.trim()));
    const extraLines = item.notes.split(/\r?\n/).map((l) => l.trim()).filter((l) => {
      if (!l) return false;
      if (codesSet.has(l)) return false;
      if (/^(imported from|import via|discovered from)\b/i.test(l)) return false;
      return true;
    });
    return extraLines.join("\n").trim();
  }
  function findAssociatedRecoveryNote(item, items) {
    if (!item) return null;
    if (getRecoveryCodesList(item).length > 0 && (isRecoveryCodeNote(item) || item.tags && item.tags.some((t) => /recovery/i.test(t)))) {
      return item;
    }
    if (!items || items.length === 0) return null;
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
    const recoveryNotes = items.filter((i) => isRecoveryCodeNote(i));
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
  function renderDetailPane(item) {
    const container = document.getElementById("detail-pane");
    if (!container) return;
    isEditing = false;
    if (!item) {
      container.innerHTML = '<div class="detail-empty">Select an item to view details</div>';
      return;
    }
    const title = item.title || "Untitled";
    const username = item.username || "";
    const email = item.email || "";
    const hasTotp = !!item.totpSecret;
    const notes = item.notes || "";
    const urls = item.urls || [];
    const isRecoveryItem = isRecoveryCodeNote(item);
    const embeddedCodes = getRecoveryCodesList(item);
    const matchedRecoveryNote = findAssociatedRecoveryNote(item, allItems);
    container.innerHTML = "";
    const header = document.createElement("div");
    header.className = "detail-header";
    const titleGroup = document.createElement("div");
    titleGroup.style.display = "flex";
    titleGroup.style.alignItems = "center";
    titleGroup.style.gap = "10px";
    titleGroup.style.minWidth = "0";
    titleGroup.style.flex = "1";
    const headerAvatar = document.createElement("div");
    headerAvatar.className = "item-avatar";
    headerAvatar.style.width = "32px";
    headerAvatar.style.height = "32px";
    headerAvatar.style.marginRight = "0";
    renderItemAvatar(headerAvatar, item, 32);
    const titleEl = document.createElement("div");
    titleEl.className = "detail-title";
    titleEl.textContent = title;
    titleGroup.appendChild(headerAvatar);
    titleGroup.appendChild(titleEl);
    const actionsDiv = document.createElement("div");
    actionsDiv.className = "detail-actions";
    const isStandaloneRecoveryOnly = isRecoveryItem && embeddedCodes.length > 0 && !item.password && !username && !hasTotp;
    actionsDiv.innerHTML = `
    <button class="btn-pill ${item.favorite ? "active-fav" : ""}" id="btn-toggle-favorite" title="${item.favorite ? "Remove from Favorites" : "Add to Favorites"}">
      <svg viewBox="0 0 24 24" style="fill: ${item.favorite ? "#F59E0B" : "currentColor"}"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>
      <span>${item.favorite ? "Favorited" : "Favorite"}</span>
    </button>
    <button class="btn-pill" id="btn-autofill" title="${isStandaloneRecoveryOnly ? "Fill or copy next unused recovery code" : "Autofill credentials"}">
      <svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 9h-2V7h-2v5H6v2h2v5h2v-5h2v-2z"/></svg>
      ${isStandaloneRecoveryOnly ? "Use Next" : "Fill"}
    </button>
    <button class="btn-pill" id="btn-edit">
      <svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
      Edit
    </button>
  `;
    header.appendChild(titleGroup);
    header.appendChild(actionsDiv);
    container.appendChild(header);
    const hasCredentialFields = Boolean(username || email && email !== username || item.password);
    const appendCredentialCard = () => {
      if (!hasCredentialFields) return;
      const card1 = document.createElement("div");
      card1.className = "card";
      if (username) {
        card1.innerHTML += `
        <div class="card-row">
          <div class="card-icon">
            <svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
          </div>
          <div class="card-content">
            <div class="card-label">Username</div>
            <div class="card-value" id="user-val"></div>
          </div>
          <div class="card-actions">
            <div class="action-icon" id="copy-user" title="Copy">
              <svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
            </div>
          </div>
        </div>
      `;
      }
      if (email && email !== username) {
        card1.innerHTML += `
        <div class="card-row">
          <div class="card-icon" style="color: var(--color-alias);">
            <svg viewBox="0 0 24 24"><path d="${PROTON_ICONS.alias}"/></svg>
          </div>
          <div class="card-content">
            <div class="card-label">Email</div>
            <div class="card-value" id="email-val"></div>
          </div>
          <div class="card-actions">
            <div class="action-icon" id="copy-email" title="Copy">
              <svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
            </div>
          </div>
        </div>
      `;
      }
      if (item.password) {
        card1.innerHTML += `
        <div class="card-row">
          <div class="card-icon" style="color: var(--color-login);">
            <svg viewBox="0 0 24 24"><path d="${PROTON_ICONS.login}"/></svg>
          </div>
          <div class="card-content">
            <div class="card-label">Password</div>
            <div class="card-value" id="pwd-val" style="letter-spacing: 2px;">\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022</div>
          </div>
          <div class="card-actions">
            <div class="action-icon" id="toggle-pwd" title="Reveal">
              <svg viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
            </div>
            <div class="action-icon" id="copy-pwd" title="Copy">
              <svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
            </div>
          </div>
        </div>
      `;
      }
      container.appendChild(card1);
      const userVal = document.getElementById("user-val");
      if (userVal) userVal.textContent = username;
      const emailVal = document.getElementById("email-val");
      if (emailVal) emailVal.textContent = email;
    };
    const appendTotpCard = () => {
      if (!hasTotp) return;
      const totpCard = document.createElement("div");
      totpCard.className = "totp-container";
      totpCard.innerHTML = `
      <div class="totp-header">
        <div class="totp-label-group">
          <div class="totp-shield-icon">
            <svg viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/></svg>
          </div>
          <span class="totp-title">Authenticator</span>
        </div>
        <div class="totp-countdown-pill" id="totp-countdown-pill">
          <svg class="totp-countdown-svg" viewBox="0 0 24 24">
            <circle class="totp-svg-bg" cx="12" cy="12" r="9"></circle>
            <circle class="totp-svg-progress" id="totp-svg-progress" cx="12" cy="12" r="9"></circle>
          </svg>
          <span id="totp-timer-text">30s</span>
        </div>
      </div>
      <div class="totp-body-row" id="copy-totp-row" title="Click to copy code">
        <div class="totp-code-display" id="totp-code">------</div>
        <button class="totp-copy-btn" id="copy-totp-btn">
          <svg class="copy-icon-svg" viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>
          <span id="totp-copy-text">Copy</span>
        </button>
      </div>
    `;
      container.appendChild(totpCard);
      const handleCopy = async (e) => {
        e.stopPropagation();
        const codeEl = document.getElementById("totp-code");
        const rawCode = (codeEl?.textContent || "").replace(/\s+/g, "");
        if (!rawCode || rawCode === "------") return;
        await copyToClipboardText(rawCode);
        const copyBtn = document.getElementById("copy-totp-btn");
        const copyText = document.getElementById("totp-copy-text");
        if (copyBtn && copyText) {
          copyBtn.classList.add("copied");
          copyText.textContent = "Copied!";
          setTimeout(() => {
            copyBtn.classList.remove("copied");
            copyText.textContent = "Copy";
          }, 1800);
        }
      };
      totpCard.querySelector("#copy-totp-row")?.addEventListener("click", handleCopy);
      totpCard.querySelector("#copy-totp-btn")?.addEventListener("click", handleCopy);
      startTotpCounter(item.totpSecret);
    };
    const appendRiskCard = () => {
      if (item.type === "login" && item.password) {
        const risk = evaluateCredentialRisk(item, allItems);
        const riskCard = document.createElement("div");
        riskCard.className = "card risk-detail-card";
        riskCard.innerHTML = `
        <div class="risk-card-inner">
          <div class="risk-info-column" style="width: 100%;">
            <div class="risk-header-row">
              <span class="risk-title">Security & Risk Health</span>
              <span class="risk-status-pill" style="background: ${risk.color}22; color: ${risk.color}; border: 1px solid ${risk.color}55;">
                ${risk.label}
              </span>
            </div>
            <div class="risk-chips-wrap">
              <span class="risk-chip">\u{1F510} ${risk.entropyBits} bits entropy</span>
              <span class="risk-chip ${risk.isReused ? "alert" : ""}">${risk.isReused ? `\u26A0\uFE0F Reused on ${risk.reusedCount + 1} sites` : "\u2713 Unique password"}</span>
              <span class="risk-chip ${risk.has2FA ? "success" : ""}">${risk.has2FA ? "\u{1F6E1}\uFE0F 2FA Active" : "\u26A0\uFE0F No 2FA"}</span>
            </div>
            ${item.passwordHistory && item.passwordHistory.length > 0 ? `
              <div class="risk-history-info">
                <span>\u{1F552} ${item.passwordHistory.length} previous password${item.passwordHistory.length > 1 ? "s" : ""} archived in history</span>
              </div>
            ` : ""}
            ${item.importSource ? `
              <div class="risk-source-info">
                <span>\u{1F4E5} Source: <strong>${item.importSource}</strong></span>
              </div>
            ` : ""}
          </div>
        </div>
      `;
        container.appendChild(riskCard);
      }
    };
    if (currentCategory === "2fa") {
      appendTotpCard();
      appendCredentialCard();
      appendRiskCard();
    } else {
      appendCredentialCard();
      appendRiskCard();
      appendTotpCard();
    }
    if (urls.length > 0) {
      const urlCard = document.createElement("div");
      urlCard.className = "card";
      let urlHtml = '<div class="card-row"><div class="card-icon"><svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg></div><div class="card-content"><div class="card-label">Websites</div><div class="card-value">';
      urls.forEach((u) => {
        urlHtml += `<a class="url-pill" href="${u}" target="_blank" style="margin-right: 4px;">${u}</a>`;
      });
      urlHtml += "</div></div></div>";
      urlCard.innerHTML = urlHtml;
      container.appendChild(urlCard);
    }
    if (item.type === "login" || !item.type) {
      const sp = item.sessionPolicy;
      const modeLabel = sp?.reauthMode === "auto_oauth_refresh" ? "Auto OAuth Refresh" : sp?.reauthMode === "assisted_reauth" ? "1-Click Re-Auth" : "Notify & Prompt";
      const sessCard = document.createElement("div");
      sessCard.className = "card";
      sessCard.innerHTML = `
      <div class="card-row" style="justify-content: space-between; align-items: center;">
        <div class="card-content">
          <div class="card-label">Session Expiration & Auto-Reauth</div>
          <div class="card-value" style="font-size: 12px; display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-top: 3px;">
            <span style="background: rgba(109, 74, 255, 0.16); color: #B098FF; padding: 2px 8px; border-radius: 99px; font-weight: 600; font-size: 11px;">${sp?.enabled ? modeLabel : "Passive Watch (Notify)"}</span>
            <span style="color: var(--text-muted); font-size: 11px;">${sp?.enabled ? sp.sessionTtlMinutes > 0 ? `${sp.sessionTtlMinutes}m TTL` : "Auto Cookie/JWT" : "Cookie & Redirect Watch"}</span>
          </div>
        </div>
      </div>
    `;
      container.appendChild(sessCard);
    }
    const displayNotes = getExtraNotesExcludingRecovery(item);
    if (displayNotes) {
      const noteCard = document.createElement("div");
      noteCard.className = "card";
      noteCard.innerHTML = `
      <div class="card-row">
        <div class="card-icon" style="color: var(--color-note);">
          <svg viewBox="0 0 24 24"><path d="${PROTON_ICONS.note}"/></svg>
        </div>
        <div class="card-content">
          <div class="card-label">Notes</div>
          <div class="card-value multiline" id="notes-val"></div>
        </div>
      </div>
    `;
      container.appendChild(noteCard);
      const notesVal = document.getElementById("notes-val");
      if (notesVal) notesVal.textContent = displayNotes;
    }
    const effectiveRecoveryItem = embeddedCodes.length > 0 && isRecoveryItem ? item : getRecoveryCodesList(item).length > 0 && (item.tags || []).some((t) => /recovery/i.test(t)) ? item : matchedRecoveryNote;
    if (effectiveRecoveryItem) {
      const codes = getRecoveryCodesList(effectiveRecoveryItem);
      if (codes.length > 0) {
        const recItemId = effectiveRecoveryItem.id || item.id;
        const storageKey = `recovery_used_${recItemId}`;
        const recCard = document.createElement("div");
        recCard.className = "card recovery-tracker-card";
        recCard.innerHTML = `
        <div class="recovery-tracker-header">
          <div class="recovery-tracker-title-group">
            <svg viewBox="0 0 24 24" style="width: 14px; height: 14px; fill: #10B981;"><path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/></svg>
            <span class="recovery-tracker-title">Recovery Codes (${codes.length})</span>
          </div>
          <div class="recovery-tracker-header-actions">
            <button type="button" class="recovery-tracker-copy-all" id="tracker-copy-all-${recItemId}" title="Copy all recovery codes">Copy All</button>
            <span class="recovery-tracker-badge" id="tracker-badge-${recItemId}">${codes.length}/${codes.length} Left</span>
          </div>
        </div>
        <div class="recovery-tracker-progress-wrap">
          <div class="recovery-tracker-progress-fill" id="tracker-progress-${recItemId}"></div>
        </div>
        <div class="recovery-tracker-list" id="tracker-list-${recItemId}">
          ${codes.map((c, idx) => `
            <div class="recovery-tracker-item" id="tracker-item-${recItemId}-${idx}">
              <input type="checkbox" class="recovery-tracker-check" data-index="${idx}" id="tracker-check-${recItemId}-${idx}" title="Mark as used / unused">
              <span class="recovery-tracker-code" data-code="${escHtml(c)}" title="Click to copy #${idx + 1}">${escHtml(c)}</span>
              <button type="button" class="recovery-tracker-copy" data-code="${escHtml(c)}" title="Copy Code">\u{1F4CB}</button>
            </div>
          `).join("")}
        </div>
      `;
        container.appendChild(recCard);
        const applyUsedStateToUI = (used) => {
          const usedSet = new Set(used);
          codes.forEach((_, idx) => {
            const itemEl = recCard.querySelector(`#tracker-item-${recItemId}-${idx}`);
            const chkEl = recCard.querySelector(`#tracker-check-${recItemId}-${idx}`);
            const isUsed = usedSet.has(idx);
            if (chkEl) chkEl.checked = isUsed;
            itemEl?.classList.toggle("used", isUsed);
          });
          const validUsedCount = codes.filter((_, idx) => usedSet.has(idx)).length;
          const remaining = Math.max(0, codes.length - validUsedCount);
          const badge = recCard.querySelector(`#tracker-badge-${recItemId}`);
          if (badge) badge.textContent = `${remaining}/${codes.length} Left`;
          const summaryBadge = container.querySelector(`#summary-recovery-badge-${item.id}`);
          if (summaryBadge) summaryBadge.textContent = `${remaining}/${codes.length} Left`;
          const progressEl = recCard.querySelector(`#tracker-progress-${recItemId}`);
          if (progressEl) {
            const pct = codes.length > 0 ? Math.round(validUsedCount / codes.length * 100) : 0;
            progressEl.style.width = `${pct}%`;
          }
        };
        chrome.storage.local.get([storageKey], (res) => {
          const vaultHasArray = Array.isArray(effectiveRecoveryItem.usedRecoveryCodes);
          const vaultUsed = vaultHasArray ? effectiveRecoveryItem.usedRecoveryCodes : [];
          const localUsed = Array.isArray(res[storageKey]) ? res[storageKey] : [];
          const initialUsed = Array.from(/* @__PURE__ */ new Set([...vaultUsed, ...localUsed])).filter((i) => i >= 0 && i < codes.length).sort((a, b) => a - b);
          applyUsedStateToUI(initialUsed);
        });
        recCard.querySelectorAll(".recovery-tracker-check").forEach((chk) => {
          chk.addEventListener("change", async () => {
            const checkedIndices = [];
            recCard.querySelectorAll(".recovery-tracker-check").forEach((box) => {
              if (box.checked) {
                const idx = parseInt(box.dataset.index || "-1", 10);
                if (idx >= 0) checkedIndices.push(idx);
              }
            });
            checkedIndices.sort((a, b) => a - b);
            applyUsedStateToUI(checkedIndices);
            chrome.storage.local.set({ [storageKey]: checkedIndices });
            effectiveRecoveryItem.usedRecoveryCodes = checkedIndices;
            const allIdx = allItems.findIndex((i) => i.id === effectiveRecoveryItem.id);
            if (allIdx !== -1) {
              allItems[allIdx].usedRecoveryCodes = checkedIndices;
            }
            await saveVaultItemDirect(effectiveRecoveryItem);
            chrome.runtime.sendMessage({ type: "UPDATE_ITEM", item: effectiveRecoveryItem }, () => {
            });
          });
        });
        recCard.querySelector(`#tracker-copy-all-${recItemId}`)?.addEventListener("click", async (e) => {
          e.stopPropagation();
          await copyToClipboardText(codes.join("\n"));
          const btn = e.currentTarget;
          const orig = btn.textContent || "Copy All";
          btn.textContent = "Copied All!";
          setTimeout(() => {
            btn.textContent = orig;
          }, 1600);
          showToast(`Copied all ${codes.length} recovery codes`);
        });
        recCard.querySelectorAll(".recovery-tracker-code, .recovery-tracker-copy").forEach((el) => {
          el.addEventListener("click", async (e) => {
            e.stopPropagation();
            const code = el.getAttribute("data-code") || el.textContent || "";
            if (code) {
              await copyToClipboardText(code.trim());
              showToast(`Copied recovery code: ${code.trim()}`);
            }
          });
        });
      }
    }
    if (item.createdAt || item.updatedAt || item.importSource) {
      const metaCard = document.createElement("div");
      metaCard.className = "card";
      if (item.createdAt) {
        const row = document.createElement("div");
        row.className = "meta-row";
        row.innerHTML = `<span>Created</span><span>${new Date(item.createdAt).toLocaleDateString()}</span>`;
        metaCard.appendChild(row);
      }
      if (item.updatedAt) {
        const row = document.createElement("div");
        row.className = "meta-row";
        row.innerHTML = `<span>Modified</span><span>${new Date(item.updatedAt).toLocaleDateString()}</span>`;
        metaCard.appendChild(row);
      }
      if (item.importSource) {
        const row = document.createElement("div");
        row.className = "meta-row";
        row.innerHTML = `<span>Import Source</span><span>${item.importSource}</span>`;
        metaCard.appendChild(row);
      }
      container.appendChild(metaCard);
    }
    const copyIconSvg = '<svg viewBox="0 0 24 24"><path d="M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/></svg>';
    const checkIconSvg = '<svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" fill="#29C98F"/></svg>';
    async function copyToClipboard(text, btn) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          throw new Error("fallback");
        }
      } catch {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.cssText = "position:fixed;opacity:0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      btn.innerHTML = checkIconSvg;
      setTimeout(() => {
        btn.innerHTML = copyIconSvg;
      }, 1500);
    }
    let revealed = false;
    document.getElementById("toggle-pwd")?.addEventListener("click", () => {
      revealed = !revealed;
      const pwdEl = document.getElementById("pwd-val");
      if (!pwdEl) return;
      if (revealed) {
        pwdEl.textContent = item.password || "";
        pwdEl.style.letterSpacing = "normal";
      } else {
        pwdEl.textContent = "\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022";
        pwdEl.style.letterSpacing = "2px";
      }
    });
    document.getElementById("copy-pwd")?.addEventListener("click", (e) => {
      copyToClipboard(item.password || "", e.currentTarget);
    });
    document.getElementById("copy-user")?.addEventListener("click", (e) => {
      copyToClipboard(item.username || "", e.currentTarget);
    });
    document.getElementById("copy-email")?.addEventListener("click", (e) => {
      copyToClipboard(item.email || "", e.currentTarget);
    });
    document.getElementById("copy-totp")?.addEventListener("click", (e) => {
      const code = document.getElementById("totp-code")?.textContent || "";
      copyToClipboard(code, e.currentTarget);
    });
    document.getElementById("btn-toggle-favorite")?.addEventListener("click", async (evt) => {
      item.favorite = !item.favorite;
      await saveVaultItemDirect(item);
      chrome.runtime.sendMessage({ type: "UPDATE_ITEM", item }, () => {
      });
      const idx = allItems.findIndex((i) => i.id === item.id);
      if (idx !== -1) {
        allItems[idx].favorite = item.favorite;
      }
      const favBtn = evt.currentTarget;
      if (favBtn) {
        favBtn.classList.toggle("active-fav", Boolean(item.favorite));
        favBtn.title = item.favorite ? "Remove from Favorites" : "Add to Favorites";
        const svg = favBtn.querySelector("svg");
        if (svg) svg.style.fill = item.favorite ? "#F59E0B" : "currentColor";
        const labelSpan = favBtn.querySelector("span");
        if (labelSpan) labelSpan.textContent = item.favorite ? "Favorited" : "Favorite";
      }
      if (favoritesOnly) {
        applyFilterAndSort(true);
      } else {
        const listRow = document.querySelector(`.list-item[data-item-id="${CSS.escape(item.id)}"]`);
        const titleRow = listRow?.querySelector(".item-title");
        if (titleRow) {
          const existingStar = titleRow.querySelector(".list-fav-star");
          if (item.favorite && !existingStar) {
            const star = document.createElement("span");
            star.className = "list-fav-star";
            star.title = "Favorite";
            star.textContent = "\u2605";
            titleRow.appendChild(star);
          } else if (!item.favorite && existingStar) {
            existingStar.remove();
          }
        }
      }
      showToast(item.favorite ? "\u2605 Added to Favorites" : "\u2606 Removed from Favorites");
    });
    document.getElementById("btn-autofill")?.addEventListener("click", async () => {
      if (currentTabId) {
        const recTarget = effectiveRecoveryItem;
        const recCodes = recTarget ? getRecoveryCodesList(recTarget) : [];
        const recId = recTarget?.id || item.id;
        const storageKey = `recovery_used_${recId}`;
        chrome.storage.local.get([storageKey], async (res) => {
          const localUsed = Array.isArray(res[storageKey]) ? res[storageKey] : [];
          const vaultUsed = recTarget && Array.isArray(recTarget.usedRecoveryCodes) ? recTarget.usedRecoveryCodes : [];
          const used = Array.from(/* @__PURE__ */ new Set([...vaultUsed, ...localUsed]));
          await chrome.tabs.sendMessage(currentTabId, {
            type: "INJECT_CREDENTIALS",
            username: item.username,
            password: item.password,
            totpSecret: item.totpSecret,
            recoveryCodes: recCodes,
            recoveryStorageKey: storageKey,
            usedIndices: used,
            recoveryItem: recTarget
          });
        });
      }
    });
    document.getElementById("btn-edit")?.addEventListener("click", () => {
      enterEditMode(item);
    });
  }
  function enterEditMode(item) {
    const container = document.getElementById("detail-pane");
    if (!container) return;
    isEditing = true;
    const currentUrls = item.urls && item.urls.length > 0 ? item.urls : [""];
    container.innerHTML = `
    <div class="creation-header">
      <div class="creation-title-group">
        <button class="btn-back" id="btn-cancel-edit" title="Back">
          <svg viewBox="0 0 24 24"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
        </button>
        <div class="detail-title" style="font-size: 16px;">Edit Item</div>
      </div>
      <div class="detail-actions">
        <button class="btn-pill" id="btn-save-edit" style="background: var(--accent); color: #fff; font-weight: 600;">
          <svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>
          Save
        </button>
      </div>
    </div>
    <div class="card">
      <div class="card-row">
        <div class="card-content">
          <div class="card-label">Title / Service</div>
          <input type="text" class="edit-input" id="edit-title" value="${escHtml(item.title || "")}" list="kloak-edit-services-datalist" autocomplete="off">
          <datalist id="kloak-edit-services-datalist"></datalist>
        </div>
      </div>
      <div class="card-row">
        <div class="card-content">
          <div class="card-label">Username / Email</div>
          <input type="text" class="edit-input" id="edit-username" value="${escHtml(item.username || "")}">
        </div>
      </div>
      <div class="card-row" style="flex-direction: column; align-items: stretch;">
        <div style="display: flex; align-items: center; width: 100%;">
          <div class="card-content" style="margin-right: 8px;">
            <div class="card-label">Password</div>
            <input type="password" class="edit-input" id="edit-password" value="${escHtml(item.password || "")}" placeholder="Password">
          </div>
          <div class="card-actions" style="margin-top: 14px; display: flex; gap: 4px;">
            <div class="action-icon" id="btn-toggle-edit-pwd" title="Toggle visibility">
              <svg viewBox="0 0 24 24"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
            </div>
            <div class="action-icon" id="btn-toggle-edit-gen" title="Password generator" style="color: var(--accent);">
              <svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM7 7h2v2H7V7zm0 4h2v2H7v-2zm0 4h2v2H7v-2zm10 2h-2v-2h2v2zm0-4h-2v-2h2v2zm0-4h-2V7h2v2z"/></svg>
            </div>
          </div>
        </div>

        <!-- Password Strength Meter for Edit Mode -->
        <div class="strength-wrapper" id="edit-strength-box" style="display: ${item.password ? "flex" : "none"}; margin-top: 8px;">
          <div class="strength-bars">
            <div class="strength-segment" id="edit-str-1"></div>
            <div class="strength-segment" id="edit-str-2"></div>
            <div class="strength-segment" id="edit-str-3"></div>
            <div class="strength-segment" id="edit-str-4"></div>
          </div>
          <div class="strength-label" id="edit-str-label">Strength</div>
        </div>

        <!-- Inline Generator Panel for Edit Mode -->
        <div class="inline-gen-panel" id="edit-gen-panel" style="display: none; margin-top: 8px;">
          <div class="gen-row">
            <span style="font-weight: 500; color: var(--text-main);">Length</span>
            <div class="gen-slider-container">
              <input type="range" class="gen-slider" id="edit-gen-length-slider" min="8" max="64" value="20">
              <span id="edit-gen-length-num" style="font-weight: 600; color: var(--accent); min-width: 20px;">20</span>
            </div>
          </div>
          <div class="gen-options-row">
            <label class="gen-chip active" id="edit-chip-upper"><input type="checkbox" checked id="edit-chk-upper"> A-Z</label>
            <label class="gen-chip active" id="edit-chip-lower"><input type="checkbox" checked id="edit-chk-lower"> a-z</label>
            <label class="gen-chip active" id="edit-chip-digits"><input type="checkbox" checked id="edit-chk-digits"> 0-9</label>
            <label class="gen-chip active" id="edit-chip-symbols"><input type="checkbox" checked id="edit-chk-symbols"> !@#$%</label>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 6px;">
            <button class="btn-pill" id="btn-edit-regen-pwd" style="height: 24px; font-size: 11px;">
              <svg viewBox="0 0 24 24"><path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>
              Regenerate
            </button>
            <button class="btn-pill" id="btn-edit-apply-pwd" style="height: 24px; font-size: 11px; background: var(--accent); color: #fff;">Use Password</button>
          </div>
        </div>
      </div>
      <div class="card-row">
        <div class="card-content">
          <div class="card-label">2FA Secret Key (TOTP)</div>
          <input type="text" class="edit-input" id="edit-totp" value="${escHtml(item.totpSecret || "")}" placeholder="Base32 key">
        </div>
      </div>
      <div class="card-row" style="flex-direction: column; align-items: stretch;">
        <div class="card-label" style="margin-bottom: 6px;">Websites</div>
        <div id="edit-urls-container">
          ${currentUrls.map((u, i) => `
            <div class="multi-url-row" style="margin-bottom: 6px;">
              <div class="card-icon" style="margin-right: 6px;">
                <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
              </div>
              <input type="text" class="edit-input edit-url-input" placeholder="https://" value="${escHtml(u)}">
              ${i > 0 ? `<div class="action-icon btn-del-edit-url" style="color: var(--danger);"><svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg></div>` : ""}
            </div>
          `).join("")}
        </div>
        <!-- Smart Domain Suggestions in Edit Mode -->
        <div class="domain-suggestions-box" id="edit-domain-suggestions-box" style="display: none;">
          <div class="domain-suggestions-header">
            <div class="domain-suggestions-title">
              <svg viewBox="0 0 24 24" class="sparkle-svg"><path d="M19 9l1.25-2.75L23 5l-2.75-1.25L19 1l-1.25 2.75L15 5l2.75 1.25L19 9zm-7.5.5L9 4 6.5 9.5 1 12l5.5 2.5L9 20l2.5-5.5L17 12l-5.5-2.5zM19 15l-1.25 2.75L15 19l2.75 1.25L19 23l1.25-2.75L23 19l-2.75-1.25L19 15z"/></svg>
              <span id="edit-domain-suggestions-label">Suggested Domains:</span>
            </div>
            <span class="domain-suggestions-count" id="edit-domain-suggestions-count">0</span>
          </div>
          <div class="domain-chips-container" id="edit-domain-chips-container"></div>
        </div>
        <button class="btn-add-inline" id="btn-edit-add-more-url">
          <svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/></svg>
          Add another website
        </button>
      </div>
      <div class="card-row">
        <div class="card-content">
          <div class="card-label">Notes</div>
          <textarea class="edit-input" id="edit-notes" rows="3" style="resize: vertical;">${escHtml(item.notes || "")}</textarea>
        </div>
      </div>
      <div class="card-row" style="flex-direction: column; align-items: stretch; gap: 8px;">
        <div style="display: flex; align-items: center; justify-content: space-between;">
          <div class="card-label" style="margin: 0;">Session Expiration Policy</div>
          <label style="display: flex; align-items: center; gap: 6px; font-size: 11px; color: var(--text-main); cursor: pointer;">
            <input type="checkbox" id="edit-session-enabled" ${item.sessionPolicy?.enabled ? "checked" : ""}>
            Custom Policy
          </label>
        </div>
        <div id="edit-session-fields" style="display: ${item.sessionPolicy?.enabled ? "grid" : "none"}; grid-template-columns: 1fr 1fr; gap: 6px;">
          <div>
            <div class="card-label">Re-Auth Mode</div>
            <select class="edit-input" id="edit-session-mode" style="padding: 5px; font-size: 11px;">
              <option value="notify_only" ${(item.sessionPolicy?.reauthMode || "notify_only") === "notify_only" ? "selected" : ""}>Notify & Prompt</option>
              <option value="auto_oauth_refresh" ${item.sessionPolicy?.reauthMode === "auto_oauth_refresh" ? "selected" : ""}>Auto OAuth Refresh</option>
              <option value="assisted_reauth" ${item.sessionPolicy?.reauthMode === "assisted_reauth" ? "selected" : ""}>1-Click Re-Auth</option>
            </select>
          </div>
          <div>
            <div class="card-label">Session TTL (min)</div>
            <input type="number" class="edit-input" id="edit-session-ttl" min="0" value="${item.sessionPolicy?.sessionTtlMinutes ?? 60}" style="padding: 5px; font-size: 11px;">
          </div>
          <div>
            <div class="card-label">Warn Lead (min)</div>
            <input type="number" class="edit-input" id="edit-session-warn" min="1" value="${item.sessionPolicy?.notifyLeadMinutes ?? 5}" style="padding: 5px; font-size: 11px;">
          </div>
          <div>
            <div class="card-label">Hard Max (min)</div>
            <input type="number" class="edit-input" id="edit-session-hardmax" min="0" value="${item.sessionPolicy?.hardMaxLifetimeMinutes ?? 480}" style="padding: 5px; font-size: 11px;">
          </div>
        </div>
      </div>
    </div>
  `;
    const editSessToggle = document.getElementById("edit-session-enabled");
    const editSessFields = document.getElementById("edit-session-fields");
    editSessToggle?.addEventListener("change", () => {
      if (editSessFields) editSessFields.style.display = editSessToggle.checked ? "grid" : "none";
    });
    const editDatalist = document.getElementById("kloak-edit-services-datalist");
    if (editDatalist) {
      editDatalist.innerHTML = getAllKnownServiceNames().map((name) => `<option value="${name}"></option>`).join("");
    }
    const editTitleInput = document.getElementById("edit-title");
    const editUrlsContainer = document.getElementById("edit-urls-container");
    const editSuggestionsBox = document.getElementById("edit-domain-suggestions-box");
    const editSuggestionsLabel = document.getElementById("edit-domain-suggestions-label");
    const editSuggestionsCount = document.getElementById("edit-domain-suggestions-count");
    const editChipsContainer = document.getElementById("edit-domain-chips-container");
    function getEditUrls() {
      const inputs = editUrlsContainer?.querySelectorAll(".edit-url-input");
      if (!inputs) return [];
      const list = [];
      inputs.forEach((inp) => {
        const val = inp.value.trim();
        if (val) list.push(val);
      });
      return list;
    }
    function isEditDomainAdded(domain) {
      const cleanTarget = domain.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
      const current = getEditUrls();
      return current.some((u) => {
        const clean = u.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
        return clean === cleanTarget || clean.endsWith("." + cleanTarget) || cleanTarget.endsWith("." + clean);
      });
    }
    function applyDomainToEditForm(domain) {
      const targetUrl = domain.startsWith("http://") || domain.startsWith("https://") ? domain : `https://${domain}`;
      const inputs = editUrlsContainer?.querySelectorAll(".edit-url-input");
      let applied = false;
      if (inputs) {
        for (let i = 0; i < inputs.length; i++) {
          const inp = inputs[i];
          if (!inp.value.trim()) {
            inp.value = targetUrl;
            applied = true;
            break;
          }
        }
      }
      if (!applied) {
        addEditUrlInputRow(targetUrl);
      }
      if (editTitleInput) {
        updateEditDomainSuggestions(editTitleInput.value);
      }
    }
    function addEditUrlInputRow(initialVal = "") {
      if (!editUrlsContainer) return;
      const row = document.createElement("div");
      row.className = "multi-url-row";
      row.style.marginBottom = "6px";
      row.innerHTML = `
      <div class="card-icon" style="margin-right: 6px;">
        <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>
      </div>
      <input type="text" class="edit-input edit-url-input" placeholder="https://" value="${escHtml(initialVal)}">
      <div class="action-icon btn-del-edit-url" style="color: var(--danger);"><svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg></div>
    `;
      const urlInput = row.querySelector(".edit-url-input");
      bindEditUrlInput(urlInput);
      row.querySelector(".btn-del-edit-url")?.addEventListener("click", () => {
        row.remove();
        if (editTitleInput) updateEditDomainSuggestions(editTitleInput.value);
      });
      editUrlsContainer.appendChild(row);
    }
    function bindEditUrlInput(input) {
      input.addEventListener("input", () => {
        const val = input.value.trim();
        if (val && editTitleInput && !editTitleInput.value.trim()) {
          const rev = resolveServiceFromUrl(val);
          if (rev) {
            editTitleInput.value = rev.displayName;
            updateEditDomainSuggestions(rev.displayName);
            return;
          }
        }
        if (editTitleInput && editTitleInput.value.trim()) {
          updateEditDomainSuggestions(editTitleInput.value);
        }
      });
    }
    function updateEditDomainSuggestions(query) {
      if (!editSuggestionsBox || !editChipsContainer) return;
      const clean = query.trim();
      if (!clean) {
        editSuggestionsBox.style.display = "none";
        editChipsContainer.innerHTML = "";
        return;
      }
      const match = resolveServiceDomains(clean);
      if (!match || !match.domains || match.domains.length === 0) {
        editSuggestionsBox.style.display = "none";
        editChipsContainer.innerHTML = "";
        return;
      }
      if (editSuggestionsLabel) {
        editSuggestionsLabel.textContent = `${match.displayName} Domains:`;
      }
      if (editSuggestionsCount) {
        editSuggestionsCount.textContent = `${match.domains.length}`;
      }
      editChipsContainer.innerHTML = "";
      match.domains.forEach((domain) => {
        const added = isEditDomainAdded(domain);
        const chip = document.createElement("div");
        chip.className = `domain-chip ${added ? "active" : ""}`;
        chip.title = added ? `Already added (${domain})` : `Click to add ${domain}`;
        chip.innerHTML = `
        <span class="chip-symbol">${added ? "\u2713" : "+"}</span>
        <span class="chip-text">${escHtml(domain)}</span>
      `;
        if (!added) {
          chip.addEventListener("click", (e) => {
            e.stopPropagation();
            applyDomainToEditForm(domain);
          });
        }
        editChipsContainer.appendChild(chip);
      });
      editSuggestionsBox.style.display = "block";
    }
    editUrlsContainer?.querySelectorAll(".edit-url-input").forEach((inp) => bindEditUrlInput(inp));
    editUrlsContainer?.querySelectorAll(".btn-del-edit-url").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.currentTarget.closest(".multi-url-row")?.remove();
        if (editTitleInput) updateEditDomainSuggestions(editTitleInput.value);
      });
    });
    document.getElementById("btn-edit-add-more-url")?.addEventListener("click", () => {
      addEditUrlInputRow("");
    });
    editTitleInput?.addEventListener("input", () => {
      updateEditDomainSuggestions(editTitleInput.value);
    });
    if (item.title) {
      updateEditDomainSuggestions(item.title);
    }
    document.getElementById("btn-toggle-edit-pwd")?.addEventListener("click", () => {
      const pwdInput = document.getElementById("edit-password");
      if (pwdInput) {
        pwdInput.type = pwdInput.type === "password" ? "text" : "password";
      }
    });
    function generateEditPassword() {
      const slider = document.getElementById("edit-gen-length-slider");
      const len = slider ? parseInt(slider.value, 10) : 20;
      const upper = document.getElementById("edit-chk-upper")?.checked ?? true;
      const lower = document.getElementById("edit-chk-lower")?.checked ?? true;
      const digits = document.getElementById("edit-chk-digits")?.checked ?? true;
      const symbols = document.getElementById("edit-chk-symbols")?.checked ?? true;
      let chars = "";
      if (lower) chars += "abcdefghijklmnopqrstuvwxyz";
      if (upper) chars += "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      if (digits) chars += "0123456789";
      if (symbols) chars += "!@#$%^&*()_+-=[]{}|;:,.<>?";
      if (!chars) chars = "abcdefghijklmnopqrstuvwxyz0123456789";
      const array = new Uint32Array(len);
      crypto.getRandomValues(array);
      let result = "";
      for (let i = 0; i < len; i++) {
        result += chars.charAt(array[i] % chars.length);
      }
      return result;
    }
    document.getElementById("btn-toggle-edit-gen")?.addEventListener("click", () => {
      const panel = document.getElementById("edit-gen-panel");
      if (panel) {
        const isOpen = panel.style.display !== "none";
        panel.style.display = isOpen ? "none" : "flex";
        if (!isOpen) {
          const generated = generateEditPassword();
          const pwdInput = document.getElementById("edit-password");
          if (pwdInput) {
            pwdInput.value = generated;
            pwdInput.type = "text";
            const strengthBox = document.getElementById("edit-strength-box");
            if (strengthBox) strengthBox.style.display = "flex";
            updateStrengthMeter(generated, "edit-str");
          }
        }
      }
    });
    const editSlider = document.getElementById("edit-gen-length-slider");
    const editNumDisplay = document.getElementById("edit-gen-length-num");
    editSlider?.addEventListener("input", () => {
      if (editNumDisplay) editNumDisplay.textContent = editSlider.value;
    });
    ["edit-chk-upper", "edit-chk-lower", "edit-chk-digits", "edit-chk-symbols"].forEach((id) => {
      const el = document.getElementById(id);
      el?.addEventListener("change", () => {
        el.parentElement?.classList.toggle("active", el.checked);
      });
    });
    document.getElementById("btn-edit-regen-pwd")?.addEventListener("click", () => {
      const generated = generateEditPassword();
      const pwdInput = document.getElementById("edit-password");
      if (pwdInput) {
        pwdInput.value = generated;
        pwdInput.type = "text";
        const strengthBox = document.getElementById("edit-strength-box");
        if (strengthBox) strengthBox.style.display = "flex";
        updateStrengthMeter(generated, "edit-str");
      }
    });
    document.getElementById("btn-edit-apply-pwd")?.addEventListener("click", () => {
      const panel = document.getElementById("edit-gen-panel");
      if (panel) panel.style.display = "none";
      showToast("\u2713 Generated password applied");
    });
    const editPwdInput = document.getElementById("edit-password");
    editPwdInput?.addEventListener("input", () => {
      const p = editPwdInput.value;
      const strengthBox = document.getElementById("edit-strength-box");
      if (!p) {
        if (strengthBox) strengthBox.style.display = "none";
        return;
      }
      if (strengthBox) strengthBox.style.display = "flex";
      updateStrengthMeter(p, "edit-str");
    });
    if (item.password) {
      updateStrengthMeter(item.password, "edit-str");
    }
    document.getElementById("btn-cancel-edit")?.addEventListener("click", () => {
      renderDetailPane(item);
    });
    document.getElementById("btn-save-edit")?.addEventListener("click", async () => {
      const saveBtn = document.getElementById("btn-save-edit");
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.style.opacity = "0.7";
        saveBtn.innerHTML = `
        <svg viewBox="0 0 24 24" style="width: 14px; height: 14px; margin-right: 4px; animation: spin 1s linear infinite;"><path fill="currentColor" d="M12 4V2A10 10 0 0 0 2 12h2a8 8 0 0 1 8-8z"/></svg>
        Saving...
      `;
      }
      const editUrlInputs = Array.from(document.querySelectorAll(".edit-url-input"));
      const urls = editUrlInputs.map((i) => i.value.trim()).filter(Boolean);
      const titleVal = document.getElementById("edit-title")?.value ?? item.title ?? "";
      const userVal = document.getElementById("edit-username")?.value ?? item.username ?? "";
      const pwdVal = document.getElementById("edit-password")?.value ?? item.password ?? "";
      const totpVal = document.getElementById("edit-totp")?.value ?? item.totpSecret ?? "";
      const notesVal = document.getElementById("edit-notes")?.value ?? item.notes ?? "";
      const sessEnabled = document.getElementById("edit-session-enabled")?.checked ?? false;
      const sessMode = document.getElementById("edit-session-mode")?.value || "notify_only";
      const sessTtl = parseInt(document.getElementById("edit-session-ttl")?.value || "60", 10) || 0;
      const sessWarn = parseInt(document.getElementById("edit-session-warn")?.value || "5", 10) || 5;
      const sessHardMax = parseInt(document.getElementById("edit-session-hardmax")?.value || "480", 10) || 0;
      const oldPassword = item.password;
      let passwordHistory2 = Array.isArray(item.passwordHistory) ? [...item.passwordHistory] : [];
      if (oldPassword && pwdVal && oldPassword !== pwdVal) {
        passwordHistory2.unshift({
          password: oldPassword,
          replacedAt: (/* @__PURE__ */ new Date()).toISOString()
        });
        if (passwordHistory2.length > 10) passwordHistory2 = passwordHistory2.slice(0, 10);
      }
      const updated = {
        ...item,
        id: item.id,
        type: item.type || "login",
        title: titleVal.trim() || item.title || "Untitled",
        username: userVal.trim(),
        password: pwdVal,
        totpSecret: totpVal.trim().replace(/\s+/g, "") || void 0,
        urls: urls.length > 0 ? urls : item.urls || [],
        notes: notesVal.trim(),
        tags: Array.isArray(item.tags) ? item.tags : [],
        favorite: Boolean(item.favorite),
        trashed: Boolean(item.trashed),
        createdAt: item.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        ...sessEnabled ? {
          sessionPolicy: {
            ...item.sessionPolicy || {},
            enabled: true,
            reauthMode: sessMode,
            authMechanism: item.sessionPolicy?.authMechanism || (item.oauth?.refreshToken ? "oauth2_oidc" : "cookie_timer"),
            sessionTtlMinutes: sessTtl,
            idleTimeoutMinutes: item.sessionPolicy?.idleTimeoutMinutes ?? 30,
            hardMaxLifetimeMinutes: sessHardMax,
            notifyLeadMinutes: sessWarn
          }
        } : { sessionPolicy: void 0 },
        ...passwordHistory2.length > 0 ? { passwordHistory: passwordHistory2 } : {}
      };
      await saveVaultItemDirect(updated);
      chrome.runtime.sendMessage({ type: "UPDATE_ITEM", item: updated }, (res) => {
        const savedItem = res && res.item ? { ...updated, ...res.item } : updated;
        const idx = allItems.findIndex((i) => i.id === item.id);
        if (idx !== -1) {
          allItems[idx] = savedItem;
        } else {
          allItems.push(savedItem);
        }
        activeItem = savedItem;
        isEditing = false;
        applyFilterAndSort(false);
        renderDetailPane(savedItem);
        showToast("\u2713 Password updated successfully");
      });
    });
  }
  function showSessionsView() {
    const container = document.getElementById("detail-pane");
    if (!container) return;
    if (totpInterval) {
      clearInterval(totpInterval);
      totpInterval = null;
    }
    if (addTotpInterval) {
      clearInterval(addTotpInterval);
      addTotpInterval = null;
    }
    activeItem = null;
    setWorkspaceMode("sessions");
    document.querySelectorAll(".list-item").forEach((el) => el.classList.remove("active"));
    container.innerHTML = `
    <div class="sessions-workspace">
      <div class="creation-header">
        <div class="detail-title" style="font-size: 15px;">Session Expiration Watch</div>
        <div style="display: flex; gap: 6px;">
          <button class="btn-pill" id="btn-sessions-clear-all" style="font-size: 11px; display: none;">Clear</button>
          <button class="btn-pill" id="btn-sessions-refresh-list" style="font-size: 11px;">\u21BB Sync</button>
        </div>
      </div>
      <div style="font-size: 11px; color: #34d399; background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.25); padding: 8px 10px; border-radius: 8px; margin-bottom: 12px;">
        \u{1F6E1} Guardrail Active: Passwords never auto-replay unattended. Silent refresh runs only for OAuth rotation grants within max lifetime limits.
      </div>
      <div id="sessions-content-body">
        <div style="padding: 14px; color: var(--text-muted); font-size: 12px;">Loading active website & web-app sessions...</div>
      </div>
    </div>
  `;
    const bodyEl = document.getElementById("sessions-content-body");
    const clearBtn = document.getElementById("btn-sessions-clear-all");
    let lastRenderedMarkup = "";
    const fmtLeft = (isoStr, status) => {
      if (status === "revoked") return "Token Revoked \u2014 Sign In Required";
      if (status === "expired") return "Expired \u2014 Sign Back In";
      if (!isoStr) return "Active \u2014 monitoring session";
      const sec = Math.max(0, Math.round((Date.parse(isoStr) - Date.now()) / 1e3));
      if (sec <= 0) return "Expired \u2014 Sign Back In";
      if (sec < 60) return `Expires in ${sec}s`;
      const m = Math.floor(sec / 60);
      if (m < 60) return `Expires in ${m}m`;
      return `Expires in ${Math.floor(m / 60)}h ${m % 60}m`;
    };
    const syncSessionsList = () => {
      if (!isSessionsViewOpen) return;
      chrome.runtime.sendMessage({ type: "GET_SESSION_WATCH_STATUS" }, (res) => {
        if (!isSessionsViewOpen || !bodyEl) return;
        refreshSessionAlertDot();
        const sessions = Array.isArray(res?.sessions) ? res.sessions : [];
        const alerts = Array.isArray(res?.alerts) ? res.alerts : [];
        if (clearBtn) {
          clearBtn.style.display = sessions.length > 0 ? "" : "none";
        }
        const alertsHtml = alerts.length > 0 ? `
        <div class="card" style="border-color: rgba(244, 63, 94, 0.45); background: rgba(244, 63, 94, 0.08); padding: 12px; margin-bottom: 12px;">
          <div style="font-size: 11px; font-weight: 700; color: #fb7185; margin-bottom: 8px; text-transform: uppercase;">Alerts (${alerts.length})</div>
          ${alerts.map((a) => `
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 0; border-top: 1px solid rgba(255,255,255,0.06);">
              <div style="min-width: 0;">
                <div style="font-size: 12px; font-weight: 700; color: #fff;">${escHtml(a.appTitle || a.domain)}</div>
                <div style="font-size: 11px; color: var(--text-muted);">${escHtml(a.message)}</div>
              </div>
              <div style="display: flex; gap: 5px; flex-shrink: 0;">
                ${a.canOAuthRefresh ? `<button class="btn-pill btn-sess-refresh" data-sid="${escHtml(a.sessionId)}" data-iid="${escHtml(a.itemId || "")}" data-dom="${escHtml(a.domain)}" style="background: #10B981; color: #fff; font-size: 11px;">Renew</button>` : ""}
                <button class="btn-pill btn-sess-relogin" data-url="${escHtml(a.loginUrl)}" data-tid="${a.tabId ?? ""}" data-nav="1" style="background: var(--accent); color: #fff; font-size: 11px;">Sign In</button>
                <button class="btn-pill btn-sess-dismiss" data-aid="${escHtml(a.id)}" style="font-size: 11px;">\u2715</button>
              </div>
            </div>
          `).join("")}
        </div>
      ` : "";
        const domainCounts = /* @__PURE__ */ new Map();
        for (const s of sessions) {
          const d = (s.domain || "").toLowerCase();
          if (d) domainCounts.set(d, (domainCounts.get(d) || 0) + 1);
        }
        const sessionsHtml = sessions.length > 0 ? sessions.map((s) => {
          const color = s.status === "expired" || s.status === "revoked" ? "#fb7185" : s.status === "expiring_soon" ? "#fbbf24" : "#34d399";
          const hasSiblingTabs = (domainCounts.get((s.domain || "").toLowerCase()) || 0) > 1;
          let pathHint = "";
          if (hasSiblingTabs && s.url) {
            try {
              const p = new URL(s.url).pathname;
              if (p && p !== "/") pathHint = p.length > 20 ? `${p.slice(0, 18)}\u2026` : p;
            } catch {
            }
          }
          const tabBadge = hasSiblingTabs && typeof s.tabId === "number" ? `Tab ${s.tabId}${pathHint ? ` \xB7 ${pathHint}` : ""}` : "";
          return `
          <div class="card" style="padding: 11px; margin-bottom: 8px;">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
              <div style="min-width: 0;">
                <div style="display: flex; align-items: center; gap: 6px;">
                  <span style="width: 7px; height: 7px; border-radius: 50%; background: ${color}; flex-shrink: 0;"></span>
                  <span style="font-size: 13px; font-weight: 700; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escHtml(s.appTitle || s.domain)}</span>
                  <span style="font-size: 10px; color: var(--text-muted);">${escHtml(s.domain)}</span>
                  ${tabBadge ? `<span style="font-size: 9.5px; color: #a78bfa; background: rgba(139, 92, 246, 0.14); border: 1px solid rgba(139, 92, 246, 0.25); padding: 1px 6px; border-radius: 999px; flex-shrink: 0;">${escHtml(tabBadge)}</span>` : ""}
                </div>
                <div style="font-size: 11px; color: ${color}; margin-top: 3px;">${fmtLeft(s.expiresAt, s.status)}</div>
                <div style="font-size: 10px; color: var(--text-subtle); margin-top: 2px;">Mode: ${escHtml(s.reauthMode || "notify_only")} \xB7 Signal: ${escHtml(s.source || "cookie")}</div>
              </div>
              <div style="display: flex; gap: 5px; flex-shrink: 0;">
                ${s.reauthMode === "auto_oauth_refresh" && s.itemId ? `<button class="btn-pill btn-sess-refresh" data-sid="${escHtml(s.id)}" data-iid="${escHtml(s.itemId)}" data-dom="${escHtml(s.domain)}" style="font-size: 11px;">\u21BB Renew</button>` : ""}
                <button class="btn-pill btn-sess-relogin" data-url="${escHtml(s.url)}" data-tid="${s.tabId ?? ""}" data-nav="0" style="font-size: 11px;">Open</button>
                <button class="btn-pill btn-sess-remove" data-sid="${escHtml(s.id)}" title="Remove session" style="font-size: 11px;">\u2715</button>
              </div>
            </div>
          </div>
        `;
        }).join("") : `
        <div class="card" style="padding: 20px; text-align: center;">
          <div style="font-size: 13px; font-weight: 600; color: #fff; margin-bottom: 4px;">No active site sessions recorded yet</div>
          <div style="font-size: 11px; color: var(--text-muted);">Sign in to a website in an open tab with Kloak active. Auth cookies, JWT tokens, and \`kloak:session\` hooks appear while the tab is open and clear automatically when closed.</div>
        </div>
      `;
        const nextMarkup = alertsHtml + sessionsHtml;
        if (nextMarkup !== lastRenderedMarkup) {
          lastRenderedMarkup = nextMarkup;
          bodyEl.innerHTML = nextMarkup;
        }
      });
    };
    document.getElementById("btn-sessions-refresh-list")?.addEventListener("click", syncSessionsList);
    clearBtn?.addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "CLEAR_ALL_SESSIONS" }, syncSessionsList);
    });
    bodyEl?.addEventListener("click", (evt) => {
      const target = evt.target;
      const btn = target?.closest("button");
      if (!btn) return;
      if (btn.classList.contains("btn-sess-remove")) {
        const sid = btn.dataset.sid || "";
        chrome.runtime.sendMessage({ type: "REMOVE_SESSION", sessionId: sid }, syncSessionsList);
      } else if (btn.classList.contains("btn-sess-relogin")) {
        const u = btn.dataset.url || "";
        const tid = btn.dataset.tid ? parseInt(btn.dataset.tid, 10) : void 0;
        const navigate = btn.dataset.nav !== "0";
        chrome.runtime.sendMessage({
          type: "OPEN_LOGIN_AND_REAUTH",
          loginUrl: u,
          ...Number.isFinite(tid) ? { tabId: tid } : {},
          navigate
        });
      } else if (btn.classList.contains("btn-sess-refresh")) {
        chrome.runtime.sendMessage({
          type: "REFRESH_SESSION_OAUTH",
          sessionId: btn.dataset.sid,
          itemId: btn.dataset.iid,
          domain: btn.dataset.dom
        }, (r) => {
          showToast(r?.success ? "\u{1F504} OAuth session refreshed!" : "\u{1F510} Interactive re-login required");
          syncSessionsList();
        });
      } else if (btn.classList.contains("btn-sess-dismiss")) {
        const aid = btn.dataset.aid || "";
        chrome.runtime.sendMessage({ type: "DISMISS_SESSION_ALERT", alertId: aid }, syncSessionsList);
      }
    });
    syncSessionsList();
    if (sessionsRefreshTimer !== null) {
      clearInterval(sessionsRefreshTimer);
    }
    sessionsRefreshTimer = window.setInterval(() => {
      if (!isSessionsViewOpen) {
        if (sessionsRefreshTimer !== null) {
          clearInterval(sessionsRefreshTimer);
          sessionsRefreshTimer = null;
        }
        return;
      }
      syncSessionsList();
    }, 3e3);
  }
  function escHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function startTotpCounter(secret) {
    if (totpInterval) clearInterval(totpInterval);
    const update = () => {
      const code = generateTOTP(secret);
      const codeEl = document.getElementById("totp-code");
      const timerTextEl = document.getElementById("totp-timer-text");
      const pillEl = document.getElementById("totp-countdown-pill");
      const progressEl = document.getElementById("totp-svg-progress");
      if (codeEl) codeEl.textContent = `${code.slice(0, 3)}  ${code.slice(3)}`;
      const remaining = 30 - Math.floor(Date.now() / 1e3) % 30;
      if (timerTextEl) timerTextEl.textContent = `${remaining}s`;
      if (progressEl) {
        const circumference = 2 * Math.PI * 9;
        const offset = circumference * (1 - remaining / 30);
        progressEl.style.strokeDashoffset = `${offset}`;
      }
      if (pillEl) {
        pillEl.classList.toggle("warn", remaining <= 10 && remaining > 5);
        pillEl.classList.toggle("danger", remaining <= 5);
      }
    };
    update();
    totpInterval = window.setInterval(update, 1e3);
  }
  function generateTOTP(secret) {
    const epoch = Math.floor(Date.now() / 1e3);
    const timeStep = Math.floor(epoch / 30);
    let hash = 0;
    const combined = secret + timeStep.toString();
    for (let i = 0; i < combined.length; i++) {
      const chr = combined.charCodeAt(i);
      hash = (hash << 5) - hash + chr;
      hash |= 0;
    }
    const code = Math.abs(hash % 1e6);
    return code.toString().padStart(6, "0");
  }
  var IMPORT_PROVIDERS = [
    {
      id: "google",
      shortLabel: "Google",
      title: "Chrome & Google Passwords",
      subtitle: "Smart Auto-Merge Active",
      description: "Import passwords exported from Google Password Manager or Chrome. Kloak normalizes domains, merges duplicates, preserves password history, and evaluates risk.",
      format: "google-csv",
      accept: ".csv,.json",
      dropLabel: "Drop Google / Chrome passwords (.csv) here",
      actionLabel: "Open Google Passwords",
      actionUrl: "https://passwords.google.com",
      svg: `<svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#EA4335" d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.79 14.97 1 12 1 7.36 1 3.39 3.66 1.48 7.54l3.66 2.84C6.02 7.21 8.77 5 12 5z"/>
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.72 2.88c2.17-2 3.7-4.96 3.7-8.7z"/>
      <path fill="#FBBC05" d="M5.14 14.62A7.1 7.1 0 0 1 4.78 12c0-.91.16-1.79.36-2.62L1.48 6.54A11.93 11.93 0 0 0 0 12c0 1.94.46 3.77 1.48 5.46l3.66-2.84z"/>
      <path fill="#34A853" d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.72-2.88c-1.08.72-2.45 1.16-4.21 1.16-3.23 0-5.98-2.21-6.86-5.21l-3.66 2.84C3.39 19.34 7.36 23 12 23z"/>
    </svg>`
    },
    {
      id: "microsoft",
      shortLabel: "Microsoft",
      title: "Microsoft Edge Wallet",
      subtitle: "Smart Auto-Merge Active",
      description: "Import passwords exported from Microsoft Edge or your Microsoft Account. Identical logins and aliases consolidate cleanly into your vault.",
      format: "microsoft-csv",
      accept: ".csv",
      dropLabel: "Drop Microsoft Edge passwords (.csv) here",
      actionLabel: "Open Edge Passwords",
      actionUrl: "https://account.microsoft.com",
      svg: `<svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="2" width="9.5" height="9.5" rx="1.2" fill="#F25022"/>
      <rect x="12.5" y="2" width="9.5" height="9.5" rx="1.2" fill="#7FBA00"/>
      <rect x="2" y="12.5" width="9.5" height="9.5" rx="1.2" fill="#00A4EF"/>
      <rect x="12.5" y="12.5" width="9.5" height="9.5" rx="1.2" fill="#FFB900"/>
    </svg>`
    },
    {
      id: "opera",
      shortLabel: "Opera",
      title: "Opera & Opera GX",
      subtitle: "Smart Auto-Merge Active",
      description: "Bring in saved credentials from Opera or Opera GX settings. Duplicates across your other browsers are automatically deduplicated.",
      format: "opera-csv",
      accept: ".csv",
      dropLabel: "Drop Opera / Opera GX passwords (.csv) here",
      actionLabel: "Open Opera Account",
      actionUrl: "https://auth.opera.com",
      svg: `<svg viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="kloakOperaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#FF1B2D"/>
          <stop offset="100%" stop-color="#A70014"/>
        </linearGradient>
      </defs>
      <path fill="url(#kloakOperaGrad)" d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12S6.2 22.5 12 22.5 22.5 17.8 22.5 12 17.8 1.5 12 1.5zm0 16.9c-2.55 0-4.35-2.62-4.35-6.4S9.45 5.6 12 5.6s4.35 2.62 4.35 6.4-1.8 6.4-4.35 6.4z"/>
    </svg>`
    },
    {
      id: "apple",
      shortLabel: "Apple",
      title: "Apple Safari & iCloud Keychain",
      subtitle: "Smart Auto-Merge Active",
      description: "Import CSV exports from Apple Passwords or Safari. Embedded OTPAuth secrets and verification codes are preserved automatically.",
      format: "apple-csv",
      accept: ".csv",
      dropLabel: "Drop Apple Passwords (.csv) here",
      svg: `<svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#FFFFFF" d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z"/>
    </svg>`
    },
    {
      id: "universal",
      shortLabel: "All Files",
      title: "Universal Vault Importer",
      subtitle: "Auto-Detect Format",
      description: "Supports Bitwarden (JSON/CSV), 1Password (1PUX/1PIF), LastPass, KeePass (XML/CSV), Proton Pass, Dashlane, recovery lists, and generic CSV.",
      format: "auto",
      accept: ".csv,.json,.xml,.1pux,.1pif,.txt",
      dropLabel: "Drop any password or recovery export file here",
      svg: `<svg viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#C4B5FD" d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/>
      <path fill="#6D4AFF" d="M12 10v4H9.5l4.5 4.5 4.5-4.5H16v-4h-4z"/>
    </svg>`
    }
  ];
  function escapeCsvCell(val) {
    const s = String(val ?? "");
    if (/[",\n\r]/.test(s)) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }
  function downloadVaultExport(format) {
    const activeItemsList = allItems.filter((i) => !i.trashed);
    const dateStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    let content = "";
    let mime = "application/json";
    let filename = `kloak-export-${dateStr}.json`;
    if (format === "kloak-csv") {
      const headers = ["title", "type", "username", "password", "url", "totp", "notes", "tags", "favorite", "created_at"];
      const rows = activeItemsList.map((i) => [
        escapeCsvCell(i.title || ""),
        escapeCsvCell(i.type || "login"),
        escapeCsvCell(i.username || ""),
        escapeCsvCell(i.password || ""),
        escapeCsvCell((i.urls || []).join("; ")),
        escapeCsvCell(i.totpSecret || ""),
        escapeCsvCell(i.notes || ""),
        escapeCsvCell((i.tags || []).join(", ")),
        escapeCsvCell(i.favorite ? "true" : "false"),
        escapeCsvCell(i.createdAt || "")
      ].join(","));
      content = [headers.join(","), ...rows].join("\n");
      mime = "text/csv;charset=utf-8";
      filename = `kloak-export-${dateStr}.csv`;
    } else if (format === "bitwarden-json") {
      const bwItems = activeItemsList.map((i) => {
        const itemType = i.type === "secure_note" ? 2 : i.type === "card" ? 3 : i.type === "identity" ? 4 : 1;
        return {
          id: i.id,
          organizationId: null,
          folderId: null,
          type: itemType,
          name: i.title || "Untitled",
          notes: i.notes || null,
          favorite: Boolean(i.favorite),
          login: itemType === 1 ? {
            uris: (i.urls || []).map((u) => ({ match: null, uri: u })),
            username: i.username || null,
            password: i.password || null,
            totp: i.totpSecret || null
          } : null,
          collectionIds: []
        };
      });
      content = JSON.stringify({ encrypted: false, folders: [], items: bwItems }, null, 2);
      filename = `bitwarden-export-${dateStr}.json`;
    } else {
      content = JSON.stringify({
        version: 1,
        exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
        items: activeItemsList
      }, null, 2);
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1e3);
    showToast(`\u2713 Exported ${activeItemsList.length} items (${filename})`);
  }
  function showImportExportView(initialMode = "import") {
    const container = document.getElementById("detail-pane");
    if (!container) return;
    if (totpInterval) {
      clearInterval(totpInterval);
      totpInterval = null;
    }
    if (addTotpInterval) {
      clearInterval(addTotpInterval);
      addTotpInterval = null;
    }
    activeItem = null;
    setWorkspaceMode("import");
    document.querySelectorAll(".list-item").forEach((el) => el.classList.remove("active"));
    let activeMode = initialMode;
    let activeProviderId = "google";
    let lastMergeReport = null;
    const exportCount = allItems.filter((i) => !i.trashed).length;
    const initialProvider = IMPORT_PROVIDERS.find((p) => p.id === activeProviderId) || IMPORT_PROVIDERS[0];
    container.innerHTML = `
    <div class="io-workspace">
      <div class="io-header">
        <div class="io-title-wrap">
          <div class="io-title-badge">
            <svg viewBox="0 0 24 24"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM17 13l-5 5-5-5h3V9h4v4h3z"/></svg>
          </div>
          <div>
            <div class="io-heading">Import & Export Passwords</div>
            <div class="io-subtitle">Retrieve browser accounts with Smart Auto-Merge or export your vault</div>
          </div>
        </div>

        <div class="io-mode-switch">
          <button type="button" class="io-mode-btn" id="io-tab-import">
            <svg viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
            Import
          </button>
          <button type="button" class="io-mode-btn" id="io-tab-export">
            <svg viewBox="0 0 24 24"><path d="M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z"/></svg>
            Export
          </button>
        </div>
      </div>

      <div id="io-import-pane">
        <div id="io-merge-report" class="merge-report-panel" style="display: none;">
          <div class="report-header">
            <span class="report-success-icon">\u2713</span>
            <div class="report-title-box">
              <div class="report-title">Passwords Retrieved & Auto-Merged</div>
              <div class="report-subtitle">Deduplication, Cross-Type Combining & Risk Evaluation Complete</div>
            </div>
          </div>
          <div class="report-stats-grid" id="io-report-stats-grid"></div>
          <div class="report-actions" style="gap: 8px;">
            <button type="button" class="btn-provider-action" id="btn-io-import-another">Import Another File</button>
            <button type="button" class="btn-report-done" id="btn-io-done-vault">Done & View Vault</button>
          </div>
        </div>

        <div id="io-import-setup" style="display: flex; flex-direction: column; gap: 14px;">
          <div class="io-provider-bar">
            ${IMPORT_PROVIDERS.map((p) => `
              <button type="button" class="io-provider-tab" data-provider="${p.id}">
                <span class="io-brand-logo">${p.svg}</span>
                <span>${p.shortLabel}</span>
              </button>
            `).join("")}
          </div>

          <div class="io-provider-card">
            <div class="io-provider-hero-logo" id="io-provider-hero-logo">${initialProvider.svg}</div>
            <div style="flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px;">
              <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                <span style="font-size: 13px; font-weight: 700; color: #FFFFFF;" id="io-provider-title"></span>
                <span class="provider-tag green">Smart Auto-Merge Active</span>
              </div>
              <p class="provider-desc" id="io-provider-desc" style="margin: 0;"></p>
              <div class="provider-actions-row" id="io-provider-action-row" style="display: none;">
                <button type="button" class="btn-provider-action" id="btn-io-open-provider"></button>
              </div>
            </div>
          </div>

          <div class="io-drop-zone" id="io-drop-zone">
            <input type="file" id="io-file-input" style="display: none;">
            <div class="io-drop-svg">
              <svg viewBox="0 0 24 24"><path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/></svg>
            </div>
            <div class="drop-label" id="io-drop-label"></div>
            <div class="drop-sub">or <button type="button" class="btn-browse" id="btn-io-browse">Browse File</button></div>
          </div>
        </div>
      </div>

      <div id="io-export-pane" style="display: none; flex-direction: column; gap: 14px;">
        <div class="io-provider-card" style="align-items: center; border-color: rgba(245, 158, 11, 0.28); background: rgba(245, 158, 11, 0.06);">
          <div style="flex: 1;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="font-size: 13px; font-weight: 700; color: #FFFFFF;">Ready to export ${exportCount} active vault ${exportCount === 1 ? "item" : "items"}</span>
              <span class="provider-tag" style="background: rgba(245, 158, 11, 0.16); border-color: rgba(245, 158, 11, 0.35); color: #FBBF24;">Handle Exports Carefully</span>
            </div>
            <div class="provider-desc" style="margin-top: 4px;">
              Exported JSON and CSV files contain plaintext credentials for portability across Kloak, browsers, and Bitwarden. Store securely and delete temporary files after importing elsewhere.
            </div>
          </div>
        </div>

        <div class="io-export-grid">
          <div class="io-export-card">
            <span class="io-export-ext">.JSON</span>
            <div class="io-export-name">Kloak JSON</div>
            <div class="io-export-desc">Full credential schema including URLs, 2FA secrets, recovery usage, and notes.</div>
            <button type="button" class="btn-io-export" data-export-format="kloak-json">Export JSON</button>
          </div>
          <div class="io-export-card">
            <span class="io-export-ext">.CSV</span>
            <div class="io-export-name">Universal CSV</div>
            <div class="io-export-desc">Spreadsheet & browser compatible CSV table with title, user, password, URL & TOTP.</div>
            <button type="button" class="btn-io-export" data-export-format="kloak-csv">Export CSV</button>
          </div>
          <div class="io-export-card">
            <span class="io-export-ext">BW .JSON</span>
            <div class="io-export-name">Bitwarden JSON</div>
            <div class="io-export-desc">Structured Bitwarden-compatible vault archive ready for portable migration.</div>
            <button type="button" class="btn-io-export" data-export-format="bitwarden-json">Export Bitwarden</button>
          </div>
        </div>
      </div>
    </div>
  `;
    const syncImportExportDom = () => {
      const provider = IMPORT_PROVIDERS.find((p) => p.id === activeProviderId) || IMPORT_PROVIDERS[0];
      document.getElementById("io-tab-import")?.classList.toggle("active", activeMode === "import");
      document.getElementById("io-tab-export")?.classList.toggle("active", activeMode === "export");
      const importPane = document.getElementById("io-import-pane");
      const exportPane = document.getElementById("io-export-pane");
      if (importPane) importPane.style.display = activeMode === "import" ? "" : "none";
      if (exportPane) exportPane.style.display = activeMode === "export" ? "flex" : "none";
      const reportEl = document.getElementById("io-merge-report");
      const setupEl = document.getElementById("io-import-setup");
      if (lastMergeReport && activeMode === "import") {
        const totalProcessed = lastMergeReport.totalProcessed || (lastMergeReport.newItemsAdded || 0) + (lastMergeReport.exactDuplicatesMerged || 0) + (lastMergeReport.updatedPasswordsMerged || 0) + (lastMergeReport.crossTypeCombined || 0);
        const statsGrid = document.getElementById("io-report-stats-grid");
        if (statsGrid) {
          statsGrid.innerHTML = `
          <div class="report-stat-card">
            <div class="report-stat-num" style="color: #6D4AFF;">${totalProcessed}</div>
            <div class="report-stat-label">Total Accounts Processed</div>
          </div>
          <div class="report-stat-card">
            <div class="report-stat-num" style="color: #10B981;">${lastMergeReport.exactDuplicatesMerged || 0}</div>
            <div class="report-stat-label">Exact Duplicates Auto-Merged</div>
          </div>
          <div class="report-stat-card">
            <div class="report-stat-num" style="color: #00D2B4;">${lastMergeReport.updatedPasswordsMerged || 0}</div>
            <div class="report-stat-label">Updated Passwords Merged (History Kept)</div>
          </div>
          <div class="report-stat-card">
            <div class="report-stat-num" style="color: #34D399;">${lastMergeReport.crossTypeCombined || 0}</div>
            <div class="report-stat-label">Cross-Type Combines (2FA / Recovery)</div>
          </div>
          <div class="report-stat-card">
            <div class="report-stat-num" style="color: #FF884D;">${lastMergeReport.newItemsAdded || 0}</div>
            <div class="report-stat-label">New Accounts Added to Vault</div>
          </div>
          ${lastMergeReport.reusedPasswordGroups && lastMergeReport.reusedPasswordGroups.length > 0 ? `
            <div class="report-stat-card" style="grid-column: span 2; border-color: rgba(245, 74, 74, 0.4); background: rgba(245, 74, 74, 0.08);">
              <div class="report-stat-num" style="color: #EF4444; font-size: 13px;">
                \u26A0\uFE0F ${lastMergeReport.reusedPasswordGroups.length} Reused Password Groups Detected
              </div>
              <div class="report-stat-label" style="color: #FF9B9B;">
                Identical passwords used across different services. Consider updating with generated passwords.
              </div>
            </div>
          ` : ""}
        `;
        }
        if (reportEl) reportEl.style.display = "flex";
        if (setupEl) setupEl.style.display = "none";
      } else {
        if (reportEl) reportEl.style.display = "none";
        if (setupEl) setupEl.style.display = "flex";
      }
      container.querySelectorAll(".io-provider-tab[data-provider]").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.provider === provider.id);
      });
      const heroLogo = document.getElementById("io-provider-hero-logo");
      if (heroLogo) heroLogo.innerHTML = provider.svg;
      const titleEl = document.getElementById("io-provider-title");
      if (titleEl) titleEl.textContent = provider.title;
      const descEl = document.getElementById("io-provider-desc");
      if (descEl) descEl.textContent = provider.description;
      const actionRow = document.getElementById("io-provider-action-row");
      const actionBtn = document.getElementById("btn-io-open-provider");
      if (actionRow && actionBtn) {
        if (provider.actionLabel && provider.actionUrl) {
          actionRow.style.display = "flex";
          actionBtn.textContent = `\u2197 ${provider.actionLabel}`;
        } else {
          actionRow.style.display = "none";
        }
      }
      const fileInput2 = document.getElementById("io-file-input");
      if (fileInput2) fileInput2.accept = provider.accept;
      const dropLabel = document.getElementById("io-drop-label");
      if (dropLabel) dropLabel.textContent = provider.dropLabel;
    };
    syncImportExportDom();
    document.getElementById("io-tab-import")?.addEventListener("click", () => {
      if (activeMode === "import") return;
      activeMode = "import";
      syncImportExportDom();
      triggerScopedAnimation(document.getElementById("io-import-pane"), "kloak-panel-swap");
    });
    document.getElementById("io-tab-export")?.addEventListener("click", () => {
      if (activeMode === "export") return;
      activeMode = "export";
      syncImportExportDom();
      triggerScopedAnimation(document.getElementById("io-export-pane"), "kloak-panel-swap");
    });
    container.querySelectorAll(".io-provider-tab[data-provider]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextId = btn.dataset.provider || "google";
        if (nextId === activeProviderId && !lastMergeReport) return;
        activeProviderId = nextId;
        lastMergeReport = null;
        syncImportExportDom();
        triggerScopedAnimation(container.querySelector("#io-import-setup .io-provider-card"), "kloak-panel-swap");
      });
    });
    document.getElementById("btn-io-open-provider")?.addEventListener("click", () => {
      const provider = IMPORT_PROVIDERS.find((p) => p.id === activeProviderId);
      if (provider?.actionUrl) {
        chrome.tabs?.create?.({ url: provider.actionUrl });
      }
    });
    const dropZone = document.getElementById("io-drop-zone");
    const fileInput = document.getElementById("io-file-input");
    const browseBtn = document.getElementById("btn-io-browse");
    const handleImportFile = (file) => {
      const provider = IMPORT_PROVIDERS.find((p) => p.id === activeProviderId) || IMPORT_PROVIDERS[0];
      const reader = new FileReader();
      reader.onload = () => {
        const content = reader.result;
        if (!content) return;
        chrome.runtime.sendMessage(
          {
            type: "IMPORT_PASSWORDS",
            content,
            format: provider.format,
            options: { autoMerge: true, filename: file.name }
          },
          (response) => {
            if (response?.success && response.result?.mergeReport) {
              lastMergeReport = response.result.mergeReport;
              syncImportExportDom();
            } else if (response?.success) {
              lastMergeReport = {
                totalProcessed: response.result?.imported || 1,
                exactDuplicatesMerged: 0,
                updatedPasswordsMerged: 0,
                crossTypeCombined: 0,
                newItemsAdded: response.result?.imported || 1,
                reusedPasswordGroups: []
              };
              syncImportExportDom();
            } else {
              showToast("\u26A0 Import failed: " + (response?.error || "Failed to parse file"));
            }
          }
        );
      };
      reader.readAsText(file);
    };
    browseBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      fileInput?.click();
    });
    dropZone?.addEventListener("click", () => fileInput?.click());
    dropZone?.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropZone.classList.add("dragover");
    });
    dropZone?.addEventListener("dragleave", () => dropZone.classList.remove("dragover"));
    dropZone?.addEventListener("drop", (e) => {
      e.preventDefault();
      dropZone.classList.remove("dragover");
      const file = e.dataTransfer?.files?.[0];
      if (file) handleImportFile(file);
    });
    fileInput?.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (file) handleImportFile(file);
    });
    document.getElementById("btn-io-import-another")?.addEventListener("click", () => {
      lastMergeReport = null;
      syncImportExportDom();
    });
    document.getElementById("btn-io-done-vault")?.addEventListener("click", async () => {
      setWorkspaceMode("vault");
      await loadLogins();
      const visible = getFilteredAndSortedItems();
      if (visible.length > 0) selectItem(visible[0]);
    });
    container.querySelectorAll(".btn-io-export[data-export-format]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (allItems.length === 0) {
          showToast("Unlock vault first to export credentials");
          return;
        }
        const fmt = btn.dataset.exportFormat;
        downloadVaultExport(fmt);
      });
    });
  }
  function showSettingsView() {
    const container = document.getElementById("detail-pane");
    if (!container) return;
    if (totpInterval) {
      clearInterval(totpInterval);
      totpInterval = null;
    }
    if (addTotpInterval) {
      clearInterval(addTotpInterval);
      addTotpInterval = null;
    }
    activeItem = null;
    setWorkspaceMode("settings");
    document.querySelectorAll(".list-item").forEach((el) => el.classList.remove("active"));
    const state = {
      bentoAutofill: true,
      autoSave: true,
      phishingShield: true,
      totpAutofill: true,
      autoLockMinutes: 15,
      sessionMonitor: true,
      sessionNotifications: true,
      autoOAuthRefresh: true,
      sessionWarnMinutes: 5,
      hwConfigured: false,
      bridgeConnected: false,
      bridgeText: "Checking local Kloak bridge..."
    };
    container.innerHTML = `
    <div class="settings-workspace">
      <div class="io-header">
        <div class="io-title-wrap">
          <div class="io-title-badge">
            <svg viewBox="0 0 24 24"><path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z"/></svg>
          </div>
          <div>
            <div class="io-heading">Extension Settings</div>
            <div class="io-subtitle">Autofill behavior, session alerts, hardware keys & bridge status</div>
          </div>
        </div>

        <span class="provider-tag" id="settings-bridge-tag">\u25CF App Standby</span>
      </div>

      <div class="settings-section-title">Autofill & Browser Protection</div>
      <div class="settings-card">
        <div class="settings-row">
          <div>
            <div class="settings-row-title">Bento In-Page Autofill Popup</div>
            <div class="settings-row-desc">Show compact tile popup inside login forms for 1-click filling</div>
          </div>
          <button type="button" class="settings-toggle-btn" id="set-toggle-bento"></button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-row-title">Save & Update Password Prompts</div>
            <div class="settings-row-desc">Offer to save newly entered credentials upon form submission</div>
          </div>
          <button type="button" class="settings-toggle-btn" id="set-toggle-autosave"></button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-row-title">Phishing & Lookalike Domain Shield</div>
            <div class="settings-row-desc">Detect homograph URLs and warn before filling sensitive fields</div>
          </div>
          <button type="button" class="settings-toggle-btn" id="set-toggle-phishing"></button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-row-title">2FA TOTP Code Auto-Filler</div>
            <div class="settings-row-desc">Automatically fill 6-digit verification codes on 2FA challenge inputs</div>
          </div>
          <button type="button" class="settings-toggle-btn" id="set-toggle-totp"></button>
        </div>
      </div>

      <div class="settings-section-title">Session Expiration & Auto-Reauth</div>
      <div class="settings-card">
        <div class="settings-row">
          <div>
            <div class="settings-row-title">Session Watch Monitor</div>
            <div class="settings-row-desc">Monitor cookie/JWT expiry and notify before web sessions log out</div>
          </div>
          <button type="button" class="settings-toggle-btn" id="set-toggle-session-mon"></button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-row-title">Browser Expiry Alerts</div>
            <div class="settings-row-desc">Raise extension alerts when tracked sessions approach expiration</div>
          </div>
          <button type="button" class="settings-toggle-btn" id="set-toggle-session-notif"></button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-row-title">Silent OAuth Token Rotation</div>
            <div class="settings-row-desc">Refresh active OAuth sessions automatically without replaying passwords</div>
          </div>
          <button type="button" class="settings-toggle-btn" id="set-toggle-oauth-refresh"></button>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-row-title">Warning Lead Time</div>
            <div class="settings-row-desc">Minutes before expiration to warn</div>
          </div>
          <div class="settings-pill-group">
            ${[1, 3, 5, 10, 15].map((m) => `<button type="button" class="settings-pill-btn" data-warn-min="${m}">${m}m</button>`).join("")}
          </div>
        </div>
      </div>

      <div class="settings-section-title">Vault Security & Hardware Key</div>
      <div class="settings-card">
        <div class="settings-row">
          <div>
            <div class="settings-row-title">Auto-Lock Inactivity Timer</div>
            <div class="settings-row-desc">Lock vault automatically after browser inactivity</div>
          </div>
          <div class="settings-pill-group">
            ${[{ l: "1m", v: 1 }, { l: "5m", v: 5 }, { l: "15m", v: 15 }, { l: "30m", v: 30 }, { l: "1h", v: 60 }, { l: "Never", v: 0 }].map((o) => `<button type="button" class="settings-pill-btn" data-autolock-min="${o.v}">${o.l}</button>`).join("")}
          </div>
        </div>
        <div class="settings-row">
          <div>
            <div class="settings-row-title">Hardware Security Key (FIDO2 / YubiKey)</div>
            <div class="settings-row-desc" id="settings-hw-desc"></div>
          </div>
          <button type="button" class="btn-provider-action" id="btn-settings-hw-key"></button>
        </div>
      </div>
    </div>
  `;
    const syncSettingsDom = () => {
      const toggleConfigs = [
        ["set-toggle-bento", state.bentoAutofill, "Enabled", "Disabled"],
        ["set-toggle-autosave", state.autoSave, "Active", "Muted"],
        ["set-toggle-phishing", state.phishingShield, "Protected", "Off"],
        ["set-toggle-totp", state.totpAutofill, "Auto-Fill", "Manual"],
        ["set-toggle-session-mon", state.sessionMonitor, "Active", "Paused"],
        ["set-toggle-session-notif", state.sessionNotifications, "Alerts On", "Muted"],
        ["set-toggle-oauth-refresh", state.autoOAuthRefresh, "Enabled", "Off"]
      ];
      for (const [id, active, onLabel, offLabel] of toggleConfigs) {
        const btn = document.getElementById(id);
        if (!btn) continue;
        btn.classList.toggle("on", active);
        btn.textContent = active ? onLabel : offLabel;
      }
      container.querySelectorAll("[data-warn-min]").forEach((btn) => {
        btn.classList.toggle("active", parseInt(btn.dataset.warnMin || "5", 10) === state.sessionWarnMinutes);
      });
      container.querySelectorAll("[data-autolock-min]").forEach((btn) => {
        btn.classList.toggle("active", parseInt(btn.dataset.autolockMin || "15", 10) === state.autoLockMinutes);
      });
      const bridgeTag = document.getElementById("settings-bridge-tag");
      if (bridgeTag) {
        bridgeTag.classList.toggle("green", state.bridgeConnected);
        bridgeTag.style.background = state.bridgeConnected ? "" : "rgba(245,158,11,0.16)";
        bridgeTag.style.borderColor = state.bridgeConnected ? "" : "rgba(245,158,11,0.35)";
        bridgeTag.style.color = state.bridgeConnected ? "" : "#FBBF24";
        bridgeTag.textContent = state.bridgeConnected ? "\u25CF Desktop Bridge Active" : "\u25CF App Standby";
      }
      const hwDesc = document.getElementById("settings-hw-desc");
      if (hwDesc) {
        hwDesc.textContent = state.hwConfigured ? "Enrolled for hardware unlock" : "Enroll a USB/NFC key for hardware-backed unlock";
      }
      const hwBtn = document.getElementById("btn-settings-hw-key");
      if (hwBtn) {
        hwBtn.textContent = state.hwConfigured ? "Manage Key" : "Configure Key";
      }
    };
    syncSettingsDom();
    const bindToggle = (id, onToggle) => {
      document.getElementById(id)?.addEventListener("click", () => {
        onToggle();
        syncSettingsDom();
      });
    };
    bindToggle("set-toggle-bento", () => {
      state.bentoAutofill = !state.bentoAutofill;
      chrome.storage?.local?.set({ kloak_bento_autofill: state.bentoAutofill });
    });
    bindToggle("set-toggle-autosave", () => {
      state.autoSave = !state.autoSave;
      chrome.storage?.local?.set({ kloak_auto_save: state.autoSave });
    });
    bindToggle("set-toggle-phishing", () => {
      state.phishingShield = !state.phishingShield;
      chrome.storage?.local?.set({ kloak_phishing_shield: state.phishingShield });
    });
    bindToggle("set-toggle-totp", () => {
      state.totpAutofill = !state.totpAutofill;
      chrome.storage?.local?.set({ kloak_totp_autofill: state.totpAutofill });
    });
    bindToggle("set-toggle-session-mon", () => {
      state.sessionMonitor = !state.sessionMonitor;
      chrome.runtime?.sendMessage?.({ type: "UPDATE_SESSION_SETTINGS", settings: { enabled: state.sessionMonitor } });
    });
    bindToggle("set-toggle-session-notif", () => {
      state.sessionNotifications = !state.sessionNotifications;
      chrome.runtime?.sendMessage?.({ type: "UPDATE_SESSION_SETTINGS", settings: { desktopNotifications: state.sessionNotifications } });
    });
    bindToggle("set-toggle-oauth-refresh", () => {
      state.autoOAuthRefresh = !state.autoOAuthRefresh;
      chrome.runtime?.sendMessage?.({ type: "UPDATE_SESSION_SETTINGS", settings: { autoOAuthRefresh: state.autoOAuthRefresh } });
    });
    container.querySelectorAll("[data-warn-min]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.sessionWarnMinutes = parseInt(btn.dataset.warnMin || "5", 10);
        chrome.runtime?.sendMessage?.({ type: "UPDATE_SESSION_SETTINGS", settings: { warnMinutes: state.sessionWarnMinutes } });
        syncSettingsDom();
      });
    });
    container.querySelectorAll("[data-autolock-min]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.autoLockMinutes = parseInt(btn.dataset.autolockMin || "15", 10);
        chrome.storage?.local?.set({ kloak_autolock: state.autoLockMinutes });
        syncSettingsDom();
      });
    });
    document.getElementById("btn-settings-hw-key")?.addEventListener("click", () => {
      document.dispatchEvent(new CustomEvent("kloak-open-hw-modal"));
    });
    try {
      chrome.storage?.local?.get([
        "kloak_phishing_shield",
        "kloak_auto_save",
        "kloak_autolock",
        "kloak_bento_autofill",
        "kloak_totp_autofill",
        "kloak_session_monitor",
        "kloak_session_desktop_notifications",
        "kloak_auto_oauth_refresh",
        "kloak_session_warn_minutes",
        "kloak_hardware_key"
      ], (items) => {
        if (items.kloak_phishing_shield !== void 0) state.phishingShield = Boolean(items.kloak_phishing_shield);
        if (items.kloak_auto_save !== void 0) state.autoSave = Boolean(items.kloak_auto_save);
        if (typeof items.kloak_autolock === "number") state.autoLockMinutes = items.kloak_autolock;
        if (items.kloak_bento_autofill !== void 0) state.bentoAutofill = Boolean(items.kloak_bento_autofill);
        if (items.kloak_totp_autofill !== void 0) state.totpAutofill = Boolean(items.kloak_totp_autofill);
        if (items.kloak_session_monitor !== void 0) state.sessionMonitor = Boolean(items.kloak_session_monitor);
        if (items.kloak_session_desktop_notifications !== void 0) state.sessionNotifications = Boolean(items.kloak_session_desktop_notifications);
        if (items.kloak_auto_oauth_refresh !== void 0) state.autoOAuthRefresh = Boolean(items.kloak_auto_oauth_refresh);
        if (typeof items.kloak_session_warn_minutes === "number") state.sessionWarnMinutes = items.kloak_session_warn_minutes;
        state.hwConfigured = Boolean(items.kloak_hardware_key);
        if (isSettingsViewOpen) syncSettingsDom();
      });
      chrome.runtime?.sendMessage?.({ type: "PING" }, (resp) => {
        state.bridgeConnected = !(chrome.runtime.lastError || !resp);
        state.bridgeText = state.bridgeConnected ? "Connected to Kloak Desktop App" : "Desktop Standby";
        if (isSettingsViewOpen) syncSettingsDom();
      });
    } catch {
    }
  }
  function setupAccountRetrievalModal() {
    const menuRetrieve = document.getElementById("menu-retrieve-accounts");
    menuRetrieve?.addEventListener("click", (e) => {
      e.stopPropagation();
      document.getElementById("add-dropdown")?.classList.remove("open");
      document.getElementById("btn-add")?.classList.remove("open");
      showImportExportView("import");
    });
  }
  function setupHardwareKeyModal() {
    const modal = document.getElementById("modal-hw-key");
    const btnOpen = document.getElementById("btn-hardware-key-settings");
    const btnClose = document.getElementById("btn-close-hw-modal");
    const statusBadge = document.getElementById("hw-status-badge");
    const statusDesc = document.getElementById("hw-status-desc");
    const enrolledInfo = document.getElementById("hw-enrolled-info");
    const enrolledName = document.getElementById("hw-enrolled-name");
    const enrolledDate = document.getElementById("hw-enrolled-date");
    const unlockModeSelect = document.getElementById("hw-unlock-mode");
    const modalError = document.getElementById("hw-modal-error");
    const btnRemove = document.getElementById("btn-remove-hw-key");
    const btnRegister = document.getElementById("btn-register-hw-key");
    if (!modal) return;
    const showModal = () => {
      modal.style.display = "flex";
      refreshStatus();
    };
    const hideModal = () => {
      modal.style.display = "none";
      if (modalError) modalError.style.display = "none";
    };
    btnOpen?.addEventListener("click", showModal);
    document.addEventListener("kloak-open-hw-modal", showModal);
    btnClose?.addEventListener("click", hideModal);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) hideModal();
    });
    async function refreshStatus() {
      if (modalError) modalError.style.display = "none";
      try {
        const res = await new Promise((resolve) => {
          chrome.runtime.sendMessage({ type: "GET_HARDWARE_KEY_CONFIG" }, resolve);
        });
        const config = res?.hardwareKey;
        const isEnrolled = !!(config && config.enabled && config.credentials?.length > 0);
        if (isEnrolled) {
          if (statusBadge) {
            statusBadge.textContent = "Active & Enrolled";
            statusBadge.style.background = "rgba(16, 185, 129, 0.15)";
            statusBadge.style.color = "#10B981";
            statusBadge.style.border = "1px solid rgba(16, 185, 129, 0.3)";
          }
          if (statusDesc) {
            statusDesc.textContent = config.mode === "password_plus_hardware" ? "Vault requires BOTH Master Password and Hardware Key presence to unlock." : "Vault can be unlocked directly with a hardware key touch.";
          }
          if (enrolledInfo) enrolledInfo.style.display = "block";
          if (enrolledName) enrolledName.textContent = config.credentials[0]?.name || "FIDO2 Security Key";
          if (enrolledDate) enrolledDate.textContent = config.credentials[0]?.registeredAt ? new Date(config.credentials[0].registeredAt).toLocaleDateString() : "Active";
          if (unlockModeSelect) unlockModeSelect.value = config.mode || "hardware_only";
          if (btnRemove) btnRemove.style.display = "inline-block";
          if (btnRegister) btnRegister.textContent = "Re-register Key";
        } else {
          if (statusBadge) {
            statusBadge.textContent = "Not Configured";
            statusBadge.style.background = "rgba(255, 255, 255, 0.08)";
            statusBadge.style.color = "var(--text-muted)";
            statusBadge.style.border = "1px solid var(--border)";
          }
          if (statusDesc) {
            statusDesc.textContent = "No hardware key enrolled. Register a USB/NFC YubiKey or FIDO2 key to unlock your vault with a single touch.";
          }
          if (enrolledInfo) enrolledInfo.style.display = "none";
          if (btnRemove) btnRemove.style.display = "none";
          if (btnRegister) btnRegister.textContent = "Register Hardware Key";
        }
      } catch (err) {
        if (modalError) {
          modalError.textContent = err.message || "Failed to query hardware key status";
          modalError.style.display = "block";
        }
      }
    }
    btnRegister?.addEventListener("click", async () => {
      if (modalError) modalError.style.display = "none";
      const originalText = btnRegister.textContent;
      btnRegister.textContent = "Touch your Security Key...";
      btnRegister.setAttribute("disabled", "true");
      try {
        const mode = unlockModeSelect?.value || "hardware_only";
        const reg = await registerHardwareSecurityKey({
          keyName: "Security Key (" + (navigator.platform || "Cross-Platform") + ")"
        });
        const res = await new Promise((resolve) => {
          chrome.runtime.sendMessage({
            type: "REGISTER_HARDWARE_KEY",
            credential: reg.credential,
            hardwareSecret: reg.hardwareSecret,
            mode
          }, resolve);
        });
        if (res && res.success) {
          showToast("\u2713 Hardware security key successfully registered!");
          await refreshStatus();
        } else {
          throw new Error(res?.error || "Registration failed");
        }
      } catch (err) {
        if (modalError) {
          modalError.textContent = err.message || "Key registration cancelled or failed";
          modalError.style.display = "block";
        }
      } finally {
        btnRegister.removeAttribute("disabled");
        btnRegister.textContent = originalText;
      }
    });
    btnRemove?.addEventListener("click", async () => {
      if (!confirm("Are you sure you want to remove the hardware security key from this vault?")) return;
      if (modalError) modalError.style.display = "none";
      try {
        const res = await new Promise((resolve) => {
          chrome.runtime.sendMessage({ type: "REMOVE_HARDWARE_KEY" }, resolve);
        });
        if (res && res.success) {
          showToast("\u2713 Hardware key removed from vault");
          await refreshStatus();
        } else {
          throw new Error(res?.error || "Failed to remove hardware key");
        }
      } catch (err) {
        if (modalError) {
          modalError.textContent = err.message || "Removal failed";
          modalError.style.display = "block";
        }
      }
    });
  }
})();
