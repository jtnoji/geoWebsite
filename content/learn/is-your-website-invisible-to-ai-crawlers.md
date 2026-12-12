---
title: "Is your website invisible to AI crawlers?"
description: "Many websites block AI crawlers without knowing it. Firewalls and CDN bot protection silently serve challenge pages to GPTBot and PerplexityBot."
date: "2026-07-21"
---

Many business websites block AI crawlers without their owners knowing. Firewalls and CDN bot-protection settings serve challenge pages or errors to crawlers like GPTBot, ClaudeBot and PerplexityBot. If those crawlers can't read your site, the engines answer your customers from other sites' pages.

## How does a website end up blocking AI crawlers by accident?

Bot protection gets switched on for good reasons, like scrapers and attack traffic, and AI crawlers get caught in the same net. Since July 2025 it can also be the default: Cloudflare, which sits in front of about 20% of web traffic, blocks AI crawlers on newly added domains unless the owner allows them, and over a million sites had opted into blocking before that. "Bot fight" and attack-challenge modes, strict firewall rules and robots.txt files that disallow everything can do the same. Nobody notices, because the site looks normal in a human browser.

## How can I check if AI bots can read my site?

Fetch your pages the way the bots do. Request them with the user agents of GPTBot, ClaudeBot and PerplexityBot, and look at what comes back. If you get your page's text with a 200 status, the crawler can read it. A challenge page, CAPTCHA, 403 or empty shell means it is blocked. While you're there, check that your robots.txt allows these crawlers by name.

## Does JavaScript-heavy rendering cause the same problem?

Yes, because the major AI crawlers do not run JavaScript. Vercel and MERJ analyzed 500 million GPTBot fetches and found no JavaScript execution: the crawler downloads script files but never runs them, and Claude's and Perplexity's crawlers behave the same way. If your content only appears after scripts run, those crawlers see an empty page even when nothing blocks them. To test it, turn off JavaScript in your browser and reload your site. Anything that disappears is missing for those crawlers too.

## Should I just allow every bot then?

No. Allow the crawlers of the engines you want naming you. For most businesses that means OpenAI, Anthropic, Google and Perplexity, with your protection against abusive traffic left on. Decide bot by bot, starting with what your site serves each crawler today.
