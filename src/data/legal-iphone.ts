// The iPhone app's own words, exported from lucento-ios Packages/LucentoCore/Sources/LucentoCore/Legal/LegalDocuments.swift.
// Approved by the owner on 2026-12-27. Change the Swift file and this one together; don't edit this one alone.
import type { LegalDocument } from './legal';

export const UPDATED = "27 December 2026";

export const terms: LegalDocument = {
  "title": "Terms of Use",
  "intro": "These terms cover your use of the Lucento app on iPhone, iPad and Apple Watch, its optional online services and Lucento Pro. By creating a Lucento account or buying Lucento Pro you agree to them. “Phone” below also means your iPad.",
  "sections": [
    {
      "title": "What Lucento is",
      "items": [
        "Lucento helps you record and understand your own money: wallets, spending, budgets, goals, debts and scheduled payments. It works fully on your phone; an account is optional and only needed for cloud sync, Lucento Shared and the AI features that use the internet.",
        "Lucento isn’t a bank. It doesn’t connect to your bank, hold or move money, or make payments. Everything in it is what you entered, imported or let your phone’s automations pass on."
      ]
    },
    {
      "title": "Not financial advice",
      "items": [
        "Totals, budgets, projections, insights and Ask Lucento answers are information to help you think, not financial, investment, tax or legal advice. They can be wrong, especially when entries are missing or exchange rates are out of date.",
        "Check anything important — and talk to a qualified adviser — before making a financial decision."
      ]
    },
    {
      "title": "Your account",
      "items": [
        "Use an email address you own and keep your password to yourself. You’re responsible for what happens with your account.",
        "One account is for one person. To share your finances with someone, use Lucento Shared instead of sharing a password.",
        "You can stop using Lucento at any time. Signing out removes your account’s data from that phone.",
        "You can delete your account at any time in Settings › Account & sync › Delete my account, or by writing to us. It deletes the account and everything stored with it in Lucento’s cloud."
      ]
    },
    {
      "title": "Your data",
      "items": [
        "Your records are yours. We store a copy only to provide the features you turn on, as described in the Privacy Policy.",
        "Keep a backup of anything you can’t afford to lose — cloud sync or a backup file from Settings › Your data. We work hard to protect your records, but we can’t promise they will never be lost."
      ]
    },
    {
      "title": "Lucento Shared",
      "items": [
        "When you share your finances, the person you let in can see the shared records and add, change or delete transactions. An invite code only lets someone ask to join: let in only people you trust. The owner can remove access at any time."
      ]
    },
    {
      "title": "Lucento Pro and purchases",
      "items": [
        "Lucento’s core features are free. On iPhone and iPad, Lucento Pro is sold through Apple’s App Store as a subscription (monthly or yearly) or as a one-time Lifetime purchase. The price, in your currency, is shown in the app and by the App Store before you pay.",
        "Subscriptions renew automatically until you cancel them, at least 24 hours before the period ends, in the Settings app (your name › Subscriptions). When a free trial is offered, it becomes a paid subscription at its end unless you cancel before then. Cancelling stops the next renewal; Pro stays until the end of the period you paid for. Deleting the app or your Lucento account doesn’t cancel a subscription.",
        "Lifetime unlocks every Pro feature on your phone with no end date, and includes 12 months of the online services (cloud sync, Lucento Shared and the Pro AI allowance). After those 12 months, the online services continue with the optional Lucento Cloud add-on.",
        "Apple processes payments, refunds and billing under its own terms. Ask for a refund at reportaproblem.apple.com. Lucento never sees your card or payment details.",
        "A purchase belongs to the Lucento account that first confirmed it. If you need it on a different account, write to us. Pro bought on Android works here with the same account, and is managed in the store where you bought it."
      ]
    },
    {
      "title": "Fair use",
      "items": [
        "Don’t try to reach other people’s data, disrupt or overload Lucento’s services, or use them for anything unlawful. AI features have an allowance that depends on your plan.",
        "We may suspend an account that abuses the service."
      ]
    },
    {
      "title": "Services Lucento relies on",
      "items": [
        "Online features use other companies’ services: Supabase (accounts and sync), Apple (sign-in and App Store purchases), Google (sign-in, and Gemini for the AI features you use), Resend (account emails), Vercel (Lucento’s server) and public exchange-rate sources. They may be unavailable at times."
      ]
    },
    {
      "title": "Apple",
      "items": [
        "Your licence to use the app is Apple’s standard one, the Licensed Application End User License Agreement at apple.com/legal/internet-services/itunes/dev/stdeula. These terms add to it. They are between you and Lucento, not Apple, and Lucento, not Apple, is responsible for the app and its support."
      ]
    },
    {
      "title": "Names and logos of banks and other companies",
      "items": [
        "Names, logos and colors of banks, wallets and cards belong to their owners. Lucento shows them only so you can recognize your own accounts. Lucento isn’t connected with, sponsored by or approved by any of them."
      ]
    },
    {
      "title": "Changes and availability",
      "items": [
        "Features may change or stop, and online services may be interrupted. Your records on your phone keep working without them.",
        "When these terms change in a way that matters, we’ll tell you in the app before the change applies."
      ]
    },
    {
      "title": "Responsibility",
      "items": [
        "Lucento is provided as it is. As far as the law allows, we aren’t responsible for losses from decisions based on what the app shows, or from data you didn’t back up. Nothing here limits rights you have under consumer law where you live."
      ]
    },
    {
      "title": "Contact",
      "items": [
        "Questions, requests and complaints: email lucentoapp@gmail.com."
      ]
    }
  ]
};

export const privacy: LegalDocument = {
  "title": "Privacy Policy",
  "intro": "Lucento is built to work without sending your money anywhere. This explains what stays on your iPhone, iPad or Apple Watch, what leaves it, and when — only for the features you choose. “Phone” below also means your iPad.",
  "sections": [
    {
      "title": "On your phone",
      "items": [
        "Your wallets, transactions, budgets, goals, debts, scheduled payments and settings are stored in a database on your phone. Every core feature works offline.",
        "Scanned receipts, bills and statements, and PDFs you import or share to Lucento, are read on your phone and aren’t uploaded (see “Scanning documents and codes”). A profile photo stays on your phone too.",
        "Lucento keeps your financial data out of your phone’s automatic iCloud backup, so nothing is copied to a backup you didn’t choose.",
        "App lock uses Face ID, Touch ID or your passcode. Your phone does the checking, and Lucento learns only whether it was you."
      ]
    },
    {
      "title": "Voice input",
      "items": [
        "When you tap the microphone, Apple’s speech recognition turns what you say into text, and Lucento keeps only the text. Lucento asks it to work offline. It listens only while its listening screen is open, and never keeps a recording.",
        "Your phone can’t do that offline in every language. If you turn on online voice (Lucento asks first, and you can turn it off in Settings › Privacy & security), your phone may send your recording to Apple to turn it into text, under Apple’s own privacy policy."
      ]
    },
    {
      "title": "Scanning documents and codes",
      "items": [
        "Photos and scans of receipts, bills and statements, and Lucento Shared invite codes, are read on your phone by Apple’s text and code recognition. Lucento doesn’t keep the photo.",
        "A PDF you import is read on your phone; it isn’t uploaded. If it is locked, its password is used once to open it and isn’t kept. Something you share to Lucento from another app waits in Lucento’s own storage until it has been read, for three days at most.",
        "To suggest a category and an account, Lucento compares a scan with your own saved transactions and the merchant lists built into the app, on your phone."
      ]
    },
    {
      "title": "Siri, Shortcuts, widgets, search and Apple Watch",
      "items": [
        "So that Siri and Shortcuts can find them, Lucento gives your phone the names of your wallets, categories, goals and quick expenses, never a balance. What you say to Siri is handled by Apple under Apple’s privacy policy.",
        "If you set up the Apple Pay automation in Shortcuts, your phone passes Lucento the amount, the shop and the name of the card for each payment. That stays on your phone until you save it as a transaction. Lucento never receives a card number and can’t read your Wallet.",
        "Widgets, notifications and Lock Screen updates are made on your phone. Notifications and phone search are off until you turn them on.",
        "The Apple Watch app gets what it shows from your iPhone, and sends what you record back to it, over Apple’s own connection between the two."
      ]
    },
    {
      "title": "Suggestions on your phone",
      "items": [
        "On a phone with Apple Intelligence, Lucento can ask Apple’s model on the phone to suggest a category or read a message. Nothing is sent, and you can turn it off in Settings › Privacy & security."
      ]
    },
    {
      "title": "Your account (optional)",
      "items": [
        "An account stores your email address, when you agreed to these terms if you signed up on Android, a scrambled form of your password if you use one (never the password itself), and — for Google sign-in — the name and picture link on your Google account.",
        "With Sign in with Apple, Lucento asks only for your email address, which you can hide. Apple also gives Lucento a number that stands for you.",
        "We send emails only about your account, such as a code to reset your password. Our email provider, Resend, delivers them. They never include your records.",
        "When you choose a password, Lucento checks it against known data leaks by sending only the first five characters of a scrambled version (Have I Been Pwned). Your password is never sent there."
      ]
    },
    {
      "title": "Cloud sync (with an account)",
      "items": [
        "With sync on, a copy of your records is kept in Lucento’s cloud database (Supabase), so they’re backed up and the same on every phone you sign in to.",
        "Your settings are kept there too — your theme, the features you use, your name, your default wallet and similar choices — so a new phone starts the way you left the old one. What you allowed on a phone, like online voice, AI answers or reading messages with Gemini, and your app lock stay on that phone.",
        "Database rules let only your signed-in account — and people you share with through Lucento Shared — read or change your records.",
        "Signing out removes your account’s data from that phone; the cloud copy stays for when you sign in again. The cloud copy is kept while your account exists."
      ]
    },
    {
      "title": "Lucento Shared",
      "items": [
        "Members of a Shared Space see its records and the name each member chose.",
        "To invite someone, the owner shows an invite code as a QR code or sends it as a link. Someone who asks to join with it shares the name they chose and their account’s email address with the owner, who decides whether to let them in. Until then they see only the owner’s name and part of the owner’s email address. A code works for seven days; requests are kept with the Shared Space."
      ]
    },
    {
      "title": "Lucento Pro purchases",
      "items": [
        "Apple handles the payment. Lucento receives from the App Store what you bought, its transaction numbers, status and dates — never your card or payment details.",
        "When you are signed in, the app gives that record, signed by Apple, to Lucento’s server. The server keeps, with your account, the plan it gives, Apple’s number for the purchase and a scrambled form of it. When you buy while signed in, the app gives Apple a scrambled form of your account id so the purchase can be matched to you. Apple also tells Lucento’s server when a subscription renews, ends or is refunded.",
        "Without an account, your purchase is checked on your phone and nothing about it is sent to Lucento."
      ]
    },
    {
      "title": "Exchange rates",
      "items": [
        "For wallets in other currencies, Lucento downloads public exchange rates (jsDelivr’s currency data, with Cloudflare and Frankfurter as fallbacks). Only currency codes and dates are requested — nothing about you or your money. This is on by default; turn it off in Settings › Money."
      ]
    },
    {
      "title": "AI features (Google’s Gemini)",
      "items": [
        "Read messages with Gemini (Lucento Pro) is off until you turn it on. It sends the message you type or speak, today’s date, your main currency and your category and account names to Lucento’s server, which asks Google’s Gemini to read it.",
        "Ask Lucento’s AI answers are on for a signed-in account, but nothing is sent until you confirm your first question: Ask Lucento shows what would be sent and waits for you. From then on, your questions go with a summary of your finances, including your transactions from the last 60 days.",
        "Lucento’s server doesn’t keep these messages; it counts each account’s requests per day for the plan’s allowance. You can turn either feature off at any time, in Settings › Privacy & security.",
        "Lucento uses Gemini’s paid service: Google doesn’t use what Gemini receives to improve its products, and keeps it only for a limited time, to prevent misuse and where the law requires. If that isn’t acceptable to you, keep Ask Lucento’s answers on your phone and leave Read messages with Gemini off: everything else in Lucento works without them."
      ]
    },
    {
      "title": "Crash reports and usage counts",
      "items": [
        "Lucento has no crash reporting of its own. If you share analytics with app developers in the Settings app, Apple may send us its crash reports, which don’t include your records.",
        "Usage counts are off until you turn them on. They send event names and timings (such as which setup screen was opened), with a random number for this install and the app version — never amounts or what you type. They’re kept for 90 days, and turning them off deletes what was sent."
      ]
    },
    {
      "title": "Rating, sharing and contacting us",
      "items": [
        "Lucento may ask the App Store to show its rating card after you save — only after a week of use, and at most once every 90 days. Apple decides whether the card appears, and Lucento never learns whether or how you rated it.",
        "Rate Lucento, Share Lucento, Contact support and Lucento’s pages open the App Store, your share sheet, your email app or your browser, only when you tap them; Lucento itself sends nothing. A support email starts with the app version, the system version and the kind of phone below your message, and you can delete them before sending."
      ]
    },
    {
      "title": "Deleting your account and data",
      "items": [
        "In the app: Settings › Account & sync › Delete my account. It deletes your account and everything stored with it on Lucento’s servers straight away — your synced records, plan records, Shared Space and AI request counts — and erases this phone’s records.",
        "After you delete your account, the server keeps what Apple last said about a purchase (the product, its dates and any refund) under a scrambled number, with no account or name, so a refunded purchase stays refunded.",
        "Without the app: follow the steps at www.lucentoapp.com/delete-account, or email lucentoapp@gmail.com from your account’s address. We delete the account within 30 days and reply to confirm.",
        "Usage counts aren’t linked to your account: they’re deleted after 90 days, or as soon as you turn them off. Short-lived technical logs at our hosting providers expire on their own. Records on a phone without an account stay on it until you delete them or the app."
      ]
    },
    {
      "title": "Children",
      "items": [
        "Lucento is made for adults managing their own money and isn’t directed at children."
      ]
    },
    {
      "title": "Sharing",
      "items": [
        "We don’t sell your data, track you across other apps and websites, or use your data for advertising. The services named here handle it only to run the features you use, and must protect it as this policy does."
      ]
    },
    {
      "title": "Changes and contact",
      "items": [
        "When this policy changes in a way that matters, we’ll tell you in the app.",
        "Privacy questions and data requests: email lucentoapp@gmail.com."
      ]
    }
  ]
};
