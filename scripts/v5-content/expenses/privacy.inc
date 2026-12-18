<h1>Privacy Policy</h1>
<p class="meta">
  <strong>Expenses</strong> by gLitCh Labs<br />
  App ID: <code>com.glitchlabs.expenses</code>
</p>

<p>You can use Expenses without an account. Signing in turns on Personal sync and lets you join online groups. In versions with Business, <a href="#business-sync">Business sync</a> is on by default for each signed-in account on each device. You can pause it for one business or all of them.</p>
<p>gLitCh Labs uses these records to run Expenses, restore your data and support the features you choose. We do not sell your personal or financial data or use it to target ads.</p>

<h2>1. Using Expenses without signing in</h2>
<p>Expenses stores your entries on this device. They can include your name, expenses, income, budgets, categories, people, private groups, splits, settlements, activity, preferences and reminders. If your version includes Business, you can also keep separate records for your businesses.</p>
<p>If you sign in later, Personal data and private groups can sync to your account. <strong>Businesses created while signed out stay separate on this device.</strong> Signing in does not automatically upload those businesses.</p>
<p>Keep your own backup of anything stored only on the device. Uninstalling the app, erasing its data or losing the device can remove your only copy.</p>

<h2>2. Signing in and syncing</h2>
<p>Supabase processes account and sync data on our behalf to authenticate users and store and restore records. The app connects to Supabase over HTTPS. Account and group access rules limit who can read and update records.</p>
<ul>
  <li><strong>Account.</strong> We use your Google or Apple account identifier, email when supplied, and display name to recognise your account. Sign in with Apple is available on supported iOS devices. An installation identifier helps us keep one device active for your account at a time. Signing in on a new phone can sign you out and clear local Personal data on the previous phone. <a href="support.html#changing-phones">Back up before switching devices</a>.</li>
  <li><strong>Personal.</strong> Your private cloud backup can include expenses and income, amounts, dates, notes, categories, budgets, people, activity, settings, reminders and private group records. Private group member names and entries can sync without inviting the people you list.</li>
  <li><strong>Online groups.</strong> Members can access the group roster, shared bills, splits, payments and settlements. The group can contain member names, phone numbers and, when linked to an account, an email address. Group access does not give members access to your private Personal or Business records.</li>
</ul>
<p>You enter and confirm your own phone number for group invitations. We match it to the number added by the group owner. We also update linked group details when you change your name or number. There is no SMS or WhatsApp verification. See <a href="#contacts">how adding people works</a>.</p>

<h3 id="business-sync" tabindex="-1">Business sync</h3>
<p>Business sync saves existing records, new entries and unfinished drafts to your signed-in account so you can restore them. Each business has separate books. The information we save depends on what you enter.</p>
<ul>
  <li>Business names, currencies, invoice colours, resized logos and contact details.</li>
  <li>Clients’ names and any email addresses, phone numbers or postal addresses you provide.</li>
  <li>Drafts, invoice numbers, issue dates, services, amounts and the business and client details shown when each invoice was issued.</li>
  <li>Payment instructions, which may include bank details or a payment address. These instructions also appear on invoices you share.</li>
  <li>Payments received, outstanding balances, write-offs, reversals, other income, expenses, dates, descriptions and optional project or client references.</li>
</ul>
<p>Expenses records the payments you enter. It does not collect or transfer money. Only include details you have permission to store and sync. Never enter banking passwords, PINs or security codes.</p>
<ul>
  <li><strong>When creating a business,</strong> Cloud sync starts on if Business sync is enabled. You can turn it off on the currency screen before you create the business.</li>
  <li><strong>For one business,</strong> open it and go to <strong>Home → Business settings → Cloud sync</strong>.</li>
  <li><strong>For all businesses in this account on this device,</strong> choose <strong>Settings → Business sync → Turn off business sync</strong>. Personal sync and online groups continue independently.</li>
  <li><strong>After an update,</strong> previous opt-outs stay in effect. If an older version saved businesses under your account without a sync choice, they stay local until you choose <strong>Enable sync for this account</strong>. Choose <strong>Keep on this device</strong> to leave sync off.</li>
</ul>
<p>While a business is paused, new edits stay on this device and changes from the cloud are not applied to that business here. Its existing cloud copy remains. When other businesses sync, the app may read and send back that existing copy unchanged. Resuming sync can upload edits made while sync was paused. If both copies changed, the app may report a <a href="support.html#sync-conflicts">sync conflict</a>. Turning account sync back on preserves individual business pauses. See <a href="#account-deletion">how to delete cloud data</a>.</p>

<h2>3. Backups and files you share</h2>
<p>Cloud sync and files you export are separate. JSON backups are readable and can include personal details, group member information and transaction history. Keep them somewhere private.</p>
<ul>
  <li><strong>Personal backups</strong> exclude businesses. Restoring an older Personal backup while signed in can remove synced expenses and income missing from that file. Save a current backup first. Online groups reload from the server.</li>
  <li><strong>Business backups</strong> can include one or all businesses, including paused books. They exclude sync preferences. Restoring adds new businesses. If account sync is on, <strong>Sync restored businesses</strong> starts on for the entire import. Turn it off before confirming to keep those copies local.</li>
  <li><strong>Activity PDFs, invoice PDFs and CSVs</strong> can contain financial records and other people’s details. Expenses prepares files on your device. Review the file and destination before saving or sharing it. Recipients and storage services you choose may keep their own copies.</li>
</ul>

<h2>4. Contacts and device features</h2>
<h3 id="contacts" tabindex="-1">Adding people to groups</h3>
<p><strong>Contacts permission is optional.</strong> If you choose Add from Contacts, Expenses reads accessible names and phone numbers on your device so you can choose people. Opening the picker does not upload your address book. You can enter details manually and share an invitation link without granting access.</p>
<p>Before you add people to an online group, Expenses shows the names and phone numbers you selected or typed. When you choose <strong>Agree and add</strong>, Expenses saves that batch for upload to our server hosted by Supabase to identify members, match them when they join and sync the group. Group members can access those details. Cancelling leaves that batch unsaved and unsent. A different batch requires a new confirmation. Your entire address book is not uploaded.</p>
<p>For a private group, you review names before adding them. They can be included in your private backup when you sign in. Adding those names does not send invitations.</p>
<p>You can turn off Contacts access in your phone’s settings. This stops future access to your address book. Details already saved in a group remain there. To ask about correcting or removing them, <a href="#topic-8">contact us</a>.</p>
<h3>Other features</h3>
<ul>
  <li><strong>Business logo.</strong> The app resizes the image you choose on your device. The resized logo can appear in synced records, backups and invoices. The rest of your photo library is not uploaded.</li>
  <li><strong>Notifications.</strong> If enabled, reminders run on your device. A business reminder prompts you to review your books. It does not message clients.</li>
  <li><strong>Connectivity.</strong> Sign-in, sync and online invitations use the internet. The app can also check the App Store or Google Play for updates while signed out. Recording a personal expense requires no microphone, camera or location access.</li>
</ul>

<h2 id="account-deletion">5. Retention and deletion</h2>
<p>We keep the records you sync while your account is active so you can use and restore them. Shared records can remain in other members’ groups after you leave. Deleting an individual entry can leave activity history or a record of the deletion for sync. Signing out manually stops sync on this device. Your account, local expenses and groups remain. <strong>Settings → Erase local data</strong> clears local data for the current account or signed-out workspace and leaves cloud copies in place.</p>
<p>If your version offers in-app deletion, choose <strong>Settings → Delete account → Permanently delete account</strong> to remove your login, profile, device sessions, personal expenses and income, private cloud backup and all synced businesses, including paused cloud copies. <strong>Every group you own is deleted for all members.</strong> This also removes linked copies of those group bills from synced Personal records. After the server confirms deletion, the app clears this account’s data on the device, including unsynced business changes.</p>
<p>In other people’s groups, shared amounts and splits remain under “Deleted member”. We remove the linked name, phone and email from the member record and corresponding copies in synced Personal backups. Free-text notes and files already shared can still identify someone.</p>
<p>We keep limited internal identifiers and deletion confirmations to handle retries and help prevent older devices from restoring deleted groups or identities. These records contain no names, contact details or financial entries. Restricted recovery backups may retain earlier copies until those backups are replaced or removed.</p>
<p>See <a href="delete-account.html">Delete your Expenses account</a> for the steps and what stays on other devices. You can also <a href="delete-account.html#without-app">request deletion by email</a>.</p>

<h2>6. Children</h2>
<p>Expenses is not directed at children under 13. Only enter information about a child if you have authority to do so.</p>

<h2>7. Policy changes</h2>
<p>We update this page when we make material changes to this policy.</p>

<h2>8. Contact and website</h2>
<p>For privacy questions or to ask about details someone added about you, contact gLitCh Labs at <a href="mailto:hello@theglitchlabs.com">hello@theglitchlabs.com</a>. For app help, visit <a href="support.html">Expenses support</a>. If you contact us, we use the email address, message and attachments you send to handle your request. Please remove sensitive information from screenshots.</p>
<p>This site uses <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection">GitHub Pages</a>, which logs visitor IP addresses for security. When you open a group invitation, the website receives a URL containing the invitation token. The page uses the token to open the invitation in Expenses. Share that link only with the intended recipient.</p>
