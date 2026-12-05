import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Terms of Service",
    description: "Terms for using the PAWSE website and desktop application.",
    alternates: { canonical: "/terms" },
};

export default function TermsAndService() {
    return (
        <section className="bg-white px-6 py-20 sm:px-10 lg:px-40">
            <div className="mx-auto max-w-4xl text-black">
                <div className="mb-16 text-center">
                    <h1 className="mb-8 font-pixel text-5xl font-semibold text-accent sm:text-6xl">Terms of Service</h1>
                    {/* Resolve the operator placeholder and effective date before publication. */}
                    <div className="font-sans text-[#141414] pt-4">
                        <p><strong className="text-[#141414]">Effective: </strong>December 3, 2026</p> 
                        <p><strong className="text-[#141414]">Last updated: </strong>December 3, 2026</p>
                    </div>
                </div>
                <div className="space-y-12 font-sans text-base leading-relaxed text-[#141414]">
                    <section className="space-y-4" aria-labelledby="terms-1">
                        <h2 id="terms-1" className="font-pixel text-3xl font-semibold text-[#232323]">1. About these Terms</h2>
                        <p>Welcome to PAWSE. These Terms of Service (“Terms”) govern your use of the PAWSE website and desktop application, together the “Service,” operated by Jasmin Joyce Obligado, Jude Keith Escritor, and Marie Ysabel Delos Santos, working together as meowskrrt, a team based in the Republic of the Philippines (“we,” “our,” or “us”).</p>
                        <p>By downloading, installing, or using PAWSE after being given an opportunity to review these Terms, you agree to them. If you do not agree, do not use the Service.</p>
                        <p>The desktop application also includes a software license. That license governs permission to use the software. If these Terms conflict with the license accompanying a particular desktop release concerning permission to use that software, the accompanying license controls. Applicable third-party licenses control for their respective components. Mandatory legal rights remain unaffected.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="terms-2">
                        <h2 id="terms-2" className="font-pixel text-3xl font-semibold text-[#232323]">2. Eligibility and acceptable use</h2>
                        <p>You must be at least 13 years old to use the Service. If you are below the age of majority where you live, your parent or legal guardian must review and agree to these Terms and permit your use.</p>
                        <p>You agree to use the Service lawfully. You must not distribute malicious software through our services, attempt unauthorized access to systems we operate, disrupt those systems, or impersonate another person when contacting us or submitting feedback.</p>
                        <p>These restrictions do not prevent activities expressly permitted by applicable law or an applicable third-party license.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="terms-3">
                        <h2 id="terms-3" className="font-pixel text-3xl font-semibold text-[#232323]">3. What PAWSE currently provides</h2>
                        <p>PAWSE is a desktop productivity application with focus and break timers, animated cat companions, sounds, settings, and locally calculated session statistics.</p>
                        <p>The current desktop application:</p>
                        <ul className="list-disc space-y-2 pl-6">
                            <li>Is available free of charge for personal or professional productivity.</li>
                            <li>Does not require or provide user accounts or Google Sign-In.</li>
                            <li>Stores session history, statistics, preferences, settings, and recovery information locally on your device.</li>
                            <li>Does not provide cloud synchronization or a cloud backup of application data.</li>
                            <li>Allows its core timer, companion, and statistics features to work offline.</li>
                        </ul>
                        <p>Features and operating-system integrations may vary by platform and version. PAWSE does not guarantee particular productivity results.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="terms-4">
                        <h2 id="terms-4" className="font-pixel text-3xl font-semibold text-[#232323]">4. Local data and recovery</h2>
                        <p>You are responsible for maintaining any device backups you consider necessary. PAWSE’s local session-recovery features are not a substitute for a backup and cannot guarantee recovery after every interruption.</p>
                        <p>Local application data may be lost through deletion, device failure, corruption, or other problems. We do not maintain a cloud copy of your session history that we can restore for you.</p>
                        <p>Uninstalling the application may leave locally stored data on your device. Consult our supporting documentation or contact us for guidance on removing it.</p>
                        <p>Our <a className="text-accent no-underline underline-offset-4 hover:underline" href="/privacy">Privacy Policy</a> explains applicable information-handling practices. Accepting these Terms does not subscribe you to marketing communications.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="terms-5">
                        <h2 id="terms-5" className="font-pixel text-3xl font-semibold text-[#232323]">5. Downloads and updates</h2>
                        <p>Official PAWSE downloads are provided through our website and the public <a className="text-accent no-underline underline-offset-4 hover:underline" href="https://github.com/educ-jkescritor/Pawse-Releases">repository</a> on GitHub. Their public availability does not grant additional copying or redistribution rights.</p>
                        <p>Internet access is required to check for and download updates. The application uses GitHub-hosted release information and files for this purpose.</p>
                        <p>On supported Windows and Linux AppImage builds, checking for updates may automatically download an available update. On macOS and Linux .deb builds, the application directs you to our website to download updates manually. Installation and restart behavior depend on the platform and build.</p>
                        <p>Update availability depends on network access and the availability of distribution services. We do not promise a particular update schedule or indefinite support for every version or operating system.</p>
                        <p>The public release repository distributes installers, update information, and related documentation. Its public availability does not make PAWSE’s proprietary software open source or grant additional rights to its source code or artwork.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="terms-6">
                        <h2 id="terms-6" className="font-pixel text-3xl font-semibold text-[#232323]">6. Software license and intellectual property</h2>
                        <p>PAWSE is currently distributed under a proprietary software license. You may download, install, and use it free of charge on devices you own or control for your personal or professional productivity, subject to the accompanying license.</p>
                        <p>Except for third-party materials and elements in which the PAWSE team does not hold exclusive rights, rights in PAWSE’s software and associated materials belong to the respective rights holders within the PAWSE team or their licensors, to the extent protected by applicable law.</p>
                        <p>AI tools have assisted aspects of PAWSE’s creative development. Rights are claimed only to the extent they arise under applicable law or valid agreements, including rights in qualifying human-authored contributions. No exclusive copyright is claimed in ideas, public-domain material, or AI-generated elements that do not qualify for copyright protection.</p>
                        <p>Except as permitted by the <a className="text-accent no-underline underline-offset-4 hover:underline" href="https://github.com/educ-jkescritor/Pawse-Releases/blob/main/LICENSE">accompanying software license</a>, an applicable third-party license, applicable law, or written permission from the relevant rights holder, you may not:</p>
                        <ul className="list-disc space-y-2 pl-6">
                            <li>Copy, modify, translate, or create derivative works of protected PAWSE software or materials beyond what is necessary for authorized installation and use.</li>
                            <li>Redistribute, sell, rent, sublicense, or publish protected PAWSE software or materials.</li>
                            <li>Decompile, disassemble, extract, or reverse engineer the software.</li>
                            <li>Remove or alter applicable copyright or license notices.</li>
                        </ul>
                        <p>These restrictions are subject to statutory exceptions and do not limit rights that applicable law does not allow us to restrict.</p>
                        <p>Nothing in these Terms grants permission to use PAWSE’s name, logos, or branding in a way that falsely suggests affiliation, sponsorship, or endorsement. This does not prevent lawful references to PAWSE.</p>
                        <p>Third-party software, fonts, sounds, and other materials remain subject to their applicable licenses or public-domain dedications. Relevant information is provided in <a className="text-accent no-underline underline-offset-4 hover:underline" href="https://github.com/educ-jkescritor/Pawse-Releases/blob/main/THIRD_PARTY_NOTICES.md">THIRD_PARTY_NOTICES.md</a> and accompanying notices. Those terms control for the materials they cover.</p>
                        <p>These Terms do not revoke permissions validly granted under a license applicable to a previously distributed version.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="terms-7">
                        <h2 id="terms-7" className="font-pixel text-3xl font-semibold text-[#232323]">7. Feedback</h2>
                        <p>If you voluntarily submit suggestions or feedback, you give us a non-exclusive, worldwide, royalty-free permission to use, reproduce, and adapt that feedback to develop, improve, and support the Service, without an obligation to compensate or credit you.</p>
                        <p>You retain any ownership rights you have in your feedback. Submit only material you are entitled to share.</p>
                        <p>This permission does not authorize publication of personal information included in your submission. Personal information is handled as described in our Privacy Policy.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="terms-8">
                        <h2 id="terms-8" className="font-pixel text-3xl font-semibold text-[#232323]">8. Third-party services and links</h2>
                        <p>PAWSE uses GitHub for application distribution and updates, Web3Forms to process website contact-form submissions, and Google/Gmail to receive support messages and feedback. Our Privacy Policy describes the information handled through these services. The Service may also link to independently operated websites.</p>
                        <p>Our Privacy Policy explains how information is handled when service providers process it on our behalf. When you independently visit an external website or use a third-party service, that provider’s applicable terms and privacy policy govern that separate interaction. We remain responsible for obligations that applicable law places on us.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="terms-9">
                        <h2 id="terms-9" className="font-pixel text-3xl font-semibold text-[#232323]">9. Beta and pre-release versions</h2>
                        <p>If a version is identified as a beta, preview, or pre-release, it may contain incomplete features, errors, or unexpected behavior.</p>
                        <p>We may change or discontinue pre-release features. Where reasonably practicable, we will provide notice of changes that materially affect their use.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="terms-10">
                        <h2 id="terms-10" className="font-pixel text-3xl font-semibold text-[#232323]">10. Disclaimers and limitation of liability</h2>
                        <p>To the extent permitted by applicable law, the Service is provided “as is” and “as available,” without express or implied warranties, including warranties of merchantability, fitness for a particular purpose, and non-infringement.</p>
                        <p>We do not guarantee uninterrupted or error-free operation, complete security, or preservation of all local data.</p>
                        <p>To the extent permitted by applicable law, we are not liable for indirect, incidental, special, or consequential losses arising from use of the Service, including resulting loss of profits or data.</p>
                        <p>Nothing in these Terms excludes or limits liability for fraud, willful misconduct, or any other liability that cannot lawfully be excluded or limited. Mandatory consumer rights, warranties, and remedies remain unaffected.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="terms-11">
                        <h2 id="terms-11" className="font-pixel text-3xl font-semibold text-[#232323]">11. Stopping use and changes to the Service</h2>
                        <p>You may stop using PAWSE at any time and uninstall the application.</p>
                        <p>We may restrict access to online services we operate where reasonably necessary to address misuse, security risks, or violations of these Terms, subject to applicable law. PAWSE currently has no user-account system.</p>
                        <p>We may change or discontinue development, updates, support, or online services. Where reasonably practicable, we will provide notice of significant changes. Discontinuing support does not by itself revoke permissions already granted for an installed version.</p>
                        <p>Provisions concerning intellectual property, feedback permissions, disclaimers, liability, and governing law continue to apply where relevant after you stop using the Service.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="terms-12">
                        <h2 id="terms-12" className="font-pixel text-3xl font-semibold text-[#232323]">12. Changes to these Terms</h2>
                        <p>We may update these Terms as the Service or applicable requirements change. We will update the date above and provide reasonable notice of material changes, including when they take effect.</p>
                        <p>Changes apply prospectively. Where applicable law requires express acceptance, we will obtain it. An updated website notice does not by itself revoke rights already granted under an applicable software license.</p>
                    </section>

                    <section className="space-y-4" aria-labelledby="terms-13">
                        <h2 id="terms-13" className="font-pixel text-3xl font-semibold text-[#232323]">13. Governing law and contact</h2>
                        <p>These Terms are governed by the laws of the Republic of the Philippines, subject to mandatory protections available under applicable law in your country of residence.</p>
                        <p>If a provision is found unenforceable, the remaining provisions continue to apply to the extent permitted by law.</p>
                        <p>For questions about these Terms or permission to use PAWSE materials, contact <a className="text-accent no-underline underline-offset-4 hover:underline" href="mailto:pawseapp.team@gmail.com">pawseapp.team@gmail.com</a>.</p>
                    </section>
                </div>
            </div>
        </section>
    );
}
