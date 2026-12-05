import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Privacy Policy",
    description: "How PAWSE handles local application data and information submitted through its website.",
    alternates: { canonical: "/privacy" },
};

export default function PrivacyPolicy() {
    return (
        <section className="bg-white px-6 py-20 sm:px-10 lg:px-40">
            <div className="mx-auto max-w-4xl text-black">
                <div className="mb-16 text-center">
                    <h1 className="mb-8 font-pixel text-5xl font-semibold text-accent sm:text-6xl">Privacy Policy</h1>
                    <div className="font-sans text-[#141414] pt-4">
                        <p><strong className="text-[#141414]">Effective: </strong>December 3, 2026</p> 
                        <p><strong className="text-[#141414]">Last updated: </strong>December 3, 2026</p>
                    </div>
                </div>
                <div className="space-y-12 font-sans text-base leading-relaxed text-[#141414]">
                    <section className="space-y-4" aria-labelledby="privacy-1">
                        <h2 id="privacy-1" className="font-pixel text-3xl font-semibold text-[#232323]">1. Who we are and what this policy covers</h2>
                        <p>PAWSE is a desktop productivity application with focus and break timers, animated cat companions, and local session statistics.</p>
                        <p>PAWSE is operated by Jasmin Joyce Obligado, Jude Keith Escritor, and Marie Ysabel Delos Santos, working together as meowskrrt, based in the Republic of the Philippines (“we,” “our,” or “us”). We are responsible as the personal information controllers for personal information processed through our website and support activities.</p>
                        <p>This Privacy Policy explains how information is handled in connection with the PAWSE desktop application, our website, and communications you send to us.</p>
                        <p>The current desktop application does not provide user accounts, Google Sign-In, or cloud synchronization. Its core timer, companion, and statistics features work offline.</p>
                        <p>For questions or privacy requests, contact <a className="text-accent no-underline underline-offset-4 hover:underline" href="mailto:pawseapp.team@gmail.com">pawseapp.team@gmail.com</a>.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="privacy-2">
                        <h2 id="privacy-2" className="font-pixel text-3xl font-semibold text-[#232323]">2. Information stored on your device</h2>
                        <p>PAWSE stores information locally to operate its features. This includes:</p>

                        <ul className="list-disc space-y-2 pl-6">
                            <li>Session history: focus and break durations, completed sessions and sets, dates, selected companions, and locally generated session identifiers.</li>
                            <li>Statistics: information calculated from session history, such as daily focus time, streaks, and companion usage.</li>
                            <li>Preferences: sound levels, companion sound settings, Strict Mode, automatic phase-start settings, window preferences, and other application settings.</li>
                            <li>Recovery information: the current timer phase, remaining time, accumulated session time, companion, and related state used to recover from an interruption.</li>
                            <li>Update information: the locally recorded time of an update check.</li>
                        </ul>
                        <p>This information is stored in a local SQLite database, local application storage, and a session-recovery file.</p>
                        <p>The current desktop application does not automatically upload your session history, statistics, preferences, or recovery snapshots to us. We do not maintain a cloud copy of that information.</p>
                        <p>The app’s progress dashboard is calculated locally; it is not a website analytics or advertising service.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="privacy-3">
                        <h2 id="privacy-3" className="font-pixel text-3xl font-semibold text-[#232323]">3. Companion dialogue and AI</h2>
                        <p>PAWSE selects companion messages from text included with the application. Selection can use local information such as the timer phase, session progress, previous focus statistics, and time of day.</p>
                        <p>The current app does not send this information to an online AI service to generate messages. Its companion voices and other sounds are played from bundled audio assets.</p>
                        <p>AI assistance used during the development of PAWSE’s creative materials is separate from the application’s handling of your information. Intellectual property rights in PAWSE materials are addressed in our <a className="text-accent no-underline underline-offset-4 hover:underline" href="/terms">Terms of Service</a>, <a className="text-accent no-underline underline-offset-4 hover:underline" href="https://github.com/educ-jkescritor/Pawse-Releases/blob/main/LICENSE">software license</a>, and <a className="text-accent no-underline underline-offset-4 hover:underline" href="https://github.com/educ-jkescritor/Pawse-Releases/blob/main/THIRD_PARTY_NOTICES.md">third-party notices</a>.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="privacy-4">
                        <h2 id="privacy-4" className="font-pixel text-3xl font-semibold text-[#232323]">4. Information you choose to send us</h2>
                        <p>If you contact us for support, provide feedback, or report a problem, we receive the information you choose to include. This may include your email address, name, message, screenshots, attachments, or diagnostic information.</p>
                        <p>We use this information to respond, investigate reported problems, and improve or support PAWSE.</p>
                        <p>Please share only information needed for your request. Screenshots, logs, and database files may contain personal information or session history.</p>
                        <p>Support messages sent to pawseapp.team@gmail.com are received and stored through Google’s Gmail service.</p>
                        <p>The website contact form sends your email address, optional name, subject, message, detected desktop operating system (when available), and an anti-spam field through Web3Forms to our team inbox. The form does not include file uploads; attachments may be sent separately by email. Section 6 explains this processing.</p>
                        <p>Permission to use feedback under our Terms of Service does not authorize us to publish personal information included in that feedback.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="privacy-5">
                        <h2 id="privacy-5" className="font-pixel text-3xl font-semibold text-[#232323]">5. Update checks, downloads, and external links</h2>
                        <p>When you select Check for Updates, the application contacts GitHub-hosted services to obtain release information.</p>
                        <p>On supported Windows and Linux AppImage builds, an available update may then download automatically. On macOS and Linux .deb builds, the application directs you to our website for a manual download.</p>
                        <p>These requests expose ordinary connection information to the services handling them, including your IP address and requested resource. The requested update files can also indicate the platform or build you are using. GitHub describes its collection of request and device information in its Privacy Statement.</p>
                        <p>PAWSE does not attach your local session history, statistics, or recovery snapshot to update requests.</p>
                        <p>Our public Pawse-Releases repository distributes application releases and related documentation. The desktop app does not upload your local session records to that repository.</p>
                        <p>Opening our website or an external link creates a separate browser connection to that destination. The destination’s applicable privacy practices govern its handling of that visit.</p>
                        <p>You can use PAWSE’s core desktop features offline. Update checks and downloads require internet access.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="privacy-6">
                        <h2 id="privacy-6" className="font-pixel text-3xl font-semibold text-[#232323]">6. Website information and browser storage</h2>
                        <h3 className="font-semibold">Hosting</h3>
                        <p>Our website is hosted by Vercel. Serving and securing website visits involves processing connection and request information, such as IP addresses, requested resources, approximate location derived from IP addresses, and device or system information. <a className="text-accent no-underline underline-offset-4 hover:underline" href="https://vercel.com/legal/privacy-notice">Vercel&apos;s Privacy Notice</a> describes its information-handling practices.</p>
                        <h3 className="font-semibold">Website analytics and performance</h3>
                        <p>We use <a className="text-accent no-underline underline-offset-4 hover:underline" href="https://vercel.com/docs/analytics/privacy-policy">Vercel Web Analytics</a> to understand website traffic and improve our website. It processes information such as page URLs, referring websites, visit timestamps, approximate geographic location, browser, operating system, and device type, and provides aggregated traffic statistics.</p>
                        <p>Vercel states that Web Analytics does not use third-party cookies and uses a request-derived identifier to distinguish visitors within a limited period. Its visitor-session identifier is discarded after 24 hours; this does not mean all analytics statistics are deleted after 24 hours.</p>
                        <p>We also use <a className="text-accent no-underline underline-offset-4 hover:underline" href="https://vercel.com/docs/speed-insights/privacy-policy">Vercel Speed Insights</a> to measure loading speed, responsiveness, and visual stability. It sends performance measurements and associated information, such as page URL, browser, device type, operating system, network characteristics, and country, to Vercel.</p>
                        <p>These website services are separate from the desktop application&apos;s locally calculated session statistics.</p>
                        <h3 className="font-semibold">Contact form</h3>
                        <p>When you submit our website contact form, your browser sends the information described in Section 4 directly to Web3Forms for processing and delivery to our team inbox.</p>
                        <p>Web3Forms stores form submissions. <a className="text-accent no-underline underline-offset-4 hover:underline" href="https://web3forms.com/privacy">Its Privacy Policy</a> states a maximum retention period of three years, unless a shorter period applies to the plan or data is deleted earlier. Our retention policy for form submissions and inbox copies is set out in Section 11. Web3Forms also uses infrastructure and spam-prevention providers as described in its policy.</p>
                        <h3 className="font-semibold">Browser information and storage</h3>
                        <p>Our website uses information provided by your browser to suggest a download for your device. It uses your device&apos;s local time to adjust the illustrated scene. These features run in your browser without saving cookies or data in persistent browser storage.</p>
                        <p>Information entered in the contact form is held temporarily while the page is open. The website sends it to Web3Forms when you submit the form, including your detected desktop operating system when available.</p>
                        <p>Our retention periods for form submissions and support-inbox copies are explained in Section 11.</p>
                        <p>Sending a support message does not subscribe you to marketing emails. Reading this policy does not constitute consent to optional tracking.</p>
                        <p>Desktop local storage for functionality and preferences is separate from website browser storage.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="privacy-7">
                        <h2 id="privacy-7" className="font-pixel text-3xl font-semibold text-[#232323]">7. Why information is processed</h2>
                        <p>Local application information is used to run timers, preserve session progress, display statistics, remember settings, and select companion messages.</p>
                        <p>We use website request information, traffic statistics, and performance measurements to deliver and secure the website, understand its use, diagnose problems, and improve its performance.</p>
                        <p>For personal information processed in connection with our website and support activities, we process it only where an applicable legal basis permits us to do so. Depending on the circumstances, this may include:</p>

                        <ul className="list-disc space-y-2 pl-6">
                            <li>Our legitimate interests in responding to support requests, investigating reported problems, and maintaining, securing, and improving PAWSE, where processing is necessary and those interests are not overridden by your rights and freedoms.</li>
                            <li>Complying with applicable legal obligations.</li>
                            <li>Your consent for an optional activity that requires it.</li>
                        </ul>
                        <p>Where processing relies on consent, you may withdraw that consent. Withdrawal does not affect the lawfulness of processing that occurred beforehand.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="privacy-8">
                        <h2 id="privacy-8" className="font-pixel text-3xl font-semibold text-[#232323]">8. Sharing and service providers</h2>
                        <p>We do not sell your personal information.</p>
                        <p>Information may be handled by:</p>

                        <ul className="list-disc space-y-2 pl-6">
                            <li>Google/Gmail, for support messages and attachments you send to our support address.</li>
                            <li>GitHub and its delivery infrastructure, when you check for or download releases or visit our public repository.</li>
                            <li>Vercel, for website hosting, delivery, security, traffic analytics, and performance monitoring.</li>
                            <li>Web3Forms and its infrastructure and spam-prevention providers, for processing website contact-form submissions as described in Section 6.</li>
                            <li>Authorities or other recipients, where disclosure is required by applicable law or valid legal process.</li>
                        </ul>
                        <p>Local session data is not automatically shared with these providers by the current desktop application.</p>
                        <p>Provider privacy policies explain their own processing, including <a className="text-accent no-underline underline-offset-4 hover:underline" href="https://policies.google.com/privacy">Google’s Privacy Policy</a> and <a className="text-accent no-underline underline-offset-4 hover:underline" href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub’s Privacy Statement</a>. Using a provider does not remove responsibilities we have for personal information under our control.</p>
                        <p>If you independently post information in a public GitHub discussion, issue, or another public channel, that information may be visible to others. Avoid posting private session files or personal information publicly.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="privacy-9">
                        <h2 id="privacy-9" className="font-pixel text-3xl font-semibold text-[#232323]">9. International processing</h2>
                        <p>We are based in the Philippines. Information you send through online services, and technical information associated with website visits or update requests, may be processed outside the Philippines by the relevant providers.</p>
                        <p>This does not mean that the desktop app automatically transfers your local session history overseas.</p>
                        <p>Where we arrange international processing of personal information under our control, applicable data-protection obligations continue to apply.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="privacy-10">
                        <h2 id="privacy-10" className="font-pixel text-3xl font-semibold text-[#232323]">10. Storage and security</h2>
                        <p>PAWSE does not apply its own encryption to the local session database or recovery file. Device encryption, operating-system permissions, and access controls may provide separate protection.</p>
                        <p>Someone with sufficient access to your device or its backups may be able to read local application information.</p>
                        <p>For information under our control, we use reasonable safeguards appropriate to the information and processing involved. No storage or transmission method can be guaranteed completely secure.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="privacy-11">
                        <h2 id="privacy-11" className="font-pixel text-3xl font-semibold text-[#232323]">11. Retention and deletion</h2>
                        <h3 className="font-semibold">Local application information</h3>
                        <p>Session history and preferences generally remain on your device until removed. Recovery information is updated, replaced, or cleared as sessions progress and end. Recovery eligibility limits are not a guarantee that every underlying file is deleted after a fixed period.</p>
                        <p>Uninstalling PAWSE may leave application data behind.</p>
                        <p>To remove the installed app’s local history, preferences, and recovery information:</p>
                        <ol className="list-decimal space-y-2 pl-6">
                            <li>Fully close PAWSE.</li>
                            <li>Locate its application-data folder. Default locations are:
                                <ul className="mt-2 list-disc space-y-1 pl-6">
                                    <li>Windows: %APPDATA%\pawse</li>
                                    <li>macOS: ~/Library/Application Support/pawse</li>
                                    <li>Linux: ~/.config/pawse, or the corresponding folder under a customized configuration directory.</li>
                                </ul>
                            </li>
                            <li>Delete that PAWSE folder only if you intend to permanently remove its saved data.</li>
                        </ol>
                        <p>Custom installations may use a different location. Contact us if you are unsure which folder belongs to PAWSE.</p>
                        <p>Reopening the application creates new local data. Removing the folder does not remove separate copies in device backups, the Recycle Bin or Trash, or files you previously shared.</p>
                        <h3 className="font-semibold">Support and feedback</h3>
                        {/* Publication prerequisite: verify provider deletion and inbox cleanup implement these periods. */}
                        <p>We retain contact-form submissions in Web3Forms for up to 30 days from submission. Copies received in our support inbox, including attachments and messages sent directly by email, are normally deleted within 90 days after your request is resolved, unless needed for an ongoing issue or legal obligation. Contact <a className="text-accent no-underline underline-offset-4 hover:underline" href="mailto:pawseapp.team@gmail.com">pawseapp.team@gmail.com</a> to request deletion of information we hold.</p>
                        <h3 className="font-semibold">Website logs and monitoring records</h3>
                        <p>Our current Vercel dashboard provides runtime-log views covering the last hour and firewall/request-log views covering up to the past day. These describe the history available to our team, rather than a guarantee that all underlying provider records are deleted within those periods.</p>
                        <p>We have no configured log drains or external logging integrations and do not currently maintain manually exported copies of hosting logs.</p>
                        <p>Website analytics and performance records are separate from runtime and firewall logs. Their retention is governed by the applicable Vercel service arrangements. <a className="text-accent no-underline underline-offset-4 hover:underline" href="https://vercel.com/legal/privacy-notice">Vercel&apos;s handling of records it independently retains is described in its Privacy Notice.</a></p>
                        <h3 className="font-semibold">Provider records</h3>
                        <p>Records independently maintained by providers, such as GitHub’s update-request logs, are subject to their applicable retention practices.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="privacy-12">
                        <h2 id="privacy-12" className="font-pixel text-3xl font-semibold text-[#232323]">12. Your rights and choices</h2>
                        <p>Subject to applicable law and its exceptions, you may have rights to:</p>

                        <ul className="list-disc space-y-2 pl-6">
                            <li>Be informed about processing of your personal information.</li>
                            <li>Access and correct information held about you.</li>
                            <li>Request deletion or blocking of information.</li>
                            <li>Object to processing or withdraw consent where applicable.</li>
                            <li>Obtain a portable copy where applicable.</li>
                            <li>Seek remedies or complain to the relevant privacy authority.</li>
                        </ul>
                        <p>In the Philippines, the relevant authority is the <a className="text-accent no-underline underline-offset-4 hover:underline" href="https://privacy.gov.ph/data-privacy-act/">National Privacy Commission</a>. Its website explains data-subject rights.</p>
                        <p>Contact pawseapp.team@gmail.com to make a request about information we hold. We may request only information reasonably necessary to verify your identity and handle the request.</p>
                        <p>We cannot remotely access or delete information that exists only on your device. If you send us a copy for support, you may separately request action concerning the copy we hold.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="privacy-13">
                        <h2 id="privacy-13" className="font-pixel text-3xl font-semibold text-[#232323]">13. Children’s privacy</h2>
                        <p>Consistent with our Terms of Service, PAWSE is intended for users aged 13 and older. Users below the age of majority where they live require permission and supervision from a parent or legal guardian.</p>
                        <p>We do not knowingly collect personal information through our online services or support channels from children under 13. If you believe a child under 13 has provided information to us, contact us so we can investigate and take appropriate action.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="privacy-14">
                        <h2 id="privacy-14" className="font-pixel text-3xl font-semibold text-[#232323]">14. Changes to this policy</h2>
                        <p>We may update this policy when our practices or applicable requirements change. We will update the date above and provide appropriate notice of material changes.</p>
                        <p>If we introduce accounts, cloud synchronization, additional data collection, or new uses of personal information, we will explain those practices before they begin and obtain consent where required.</p>
                    </section>
                </div>
            </div>
        </section>
    );
}
