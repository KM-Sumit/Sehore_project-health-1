<script lang="ts">
	import { ShieldCheck, Mail, Phone, MapPin, FileText, Lock, Trash2, Share2 } from 'lucide-svelte';

	const effectiveDate = '8 December 2026';
	const contactEmail = 'support@bloodlinepathology.in';
	const contactPhone = '+91 98765 43210 / 1800-123-BLOOD';
	const contactAddress =
		'Main Diagnostic Hub: Civil Lines Road, Near District Hospital, Sehore / Bhopal, Madhya Pradesh, India';
</script>

<svelte:head>
	<title>Privacy Policy | Bloodline Pathology</title>
	<meta
		name="description"
		content="How Bloodline Pathology collects, uses, stores and protects your personal and health information when you book blood tests, appointments and download reports."
	/>
</svelte:head>

<!-- Header -->
<section class="bg-white border-b border-slate-200">
	<div class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
		<div class="flex items-center gap-3">
			<div class="w-11 h-11 rounded-xl bg-red-600 flex items-center justify-center text-white">
				<ShieldCheck class="w-6 h-6" />
			</div>
			<div>
				<p class="text-xs font-semibold uppercase tracking-wide text-red-600">Legal</p>
				<h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
					Privacy Policy
				</h1>
			</div>
		</div>
		<p class="mt-4 text-sm text-slate-500">
			Effective date: <span class="font-medium text-slate-700">{effectiveDate}</span>
		</p>
		<p class="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
			Bloodline Pathology Diagnostic Laboratories ("Bloodline Pathology", "we", "us") respects your
			privacy. This policy explains what information we collect through our website and mobile app,
			why we collect it, how it is used and protected, and the choices you have. It applies to
			patients, guardians, and visitors who use our blood test booking, doctor appointment, report
			download and account services.
		</p>
	</div>
</section>

<div class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
	<!-- 1 -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<div class="flex items-center gap-2 mb-3">
			<FileText class="w-5 h-5 text-red-600 shrink-0" />
			<h2 class="text-lg font-bold text-slate-900">1. Who we are</h2>
		</div>
		<p class="text-sm text-slate-600 leading-relaxed">
			Bloodline Pathology is a diagnostic laboratory based in Sehore / Bhopal, Madhya Pradesh,
			India. We provide blood tests, home sample collection, doctor consultations and diagnostic
			reports. For privacy questions, or to exercise any right described in this policy, contact us
			using the details in section 13.
		</p>
	</section>

	<!-- 2 -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<h2 class="text-lg font-bold text-slate-900">2. Information we collect</h2>
		<div class="mt-3 space-y-4 text-sm text-slate-600 leading-relaxed">
			<div>
				<h3 class="font-semibold text-slate-800">Account information</h3>
				<p>
					When you create an account, we collect your name, email address and mobile number. If you
					sign in with Google, we also receive your Google account ID, name, email address and
					profile picture. Passwords are stored only as irreversible cryptographic hashes; we never
					store your plain password.
				</p>
			</div>
			<div>
				<h3 class="font-semibold text-slate-800">Health and booking information</h3>
				<p>
					When you book a test or appointment, we collect the patient's name and phone number, the
					tests or doctor consultation selected, the collection address, preferred date and time
					slot, and any reason or notes you provide. After processing, we store your diagnostic
					reports and related laboratory records so you can view or download them.
				</p>
			</div>
			<div>
				<h3 class="font-semibold text-slate-800">Payment information</h3>
				<p>
					Payments are processed by our payment gateway partner (Razorpay). We receive and store
					transaction identifiers, order identifiers, the amount and the payment status. We do not
					receive or store your full card number, CVV, UPI PIN or bank credentials.
				</p>
			</div>
			<div>
				<h3 class="font-semibold text-slate-800">Technical information</h3>
				<p>
					Like most websites, our servers may record technical data such as your IP address, browser
					and device type, pages requested and timestamps. We use a session cookie to keep you signed
					in and to protect forms against cross-site request forgery. We do not use advertising or
					third-party tracking cookies.
				</p>
			</div>
		</div>
	</section>

	<!-- 3 -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<h2 class="text-lg font-bold text-slate-900">3. How we use your information</h2>
		<ul class="mt-3 space-y-2 text-sm text-slate-600 leading-relaxed list-disc pl-5">
			<li>To create and manage your account and keep you signed in.</li>
			<li>To schedule blood tests, home sample collection and doctor appointments.</li>
			<li>To process samples, prepare diagnostic reports and make them available to you.</li>
			<li>To process payments, issue receipts and handle refunds or payment disputes.</li>
			<li>To send service messages such as booking confirmations, collection updates and report availability.</li>
			<li>To provide customer support and respond to your requests.</li>
			<li>To maintain the security, integrity and auditability of our systems and to prevent fraud or misuse.</li>
			<li>To comply with applicable legal, tax, medical-record and regulatory obligations.</li>
		</ul>
		<p class="mt-3 text-sm text-slate-600 leading-relaxed">
			We process personal data on the basis of your consent, the performance of the service you
			request, and our legal obligations under applicable Indian law, including the Digital Personal
			Data Protection Act, 2023 where applicable.
		</p>
	</section>

	<!-- 4 -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<div class="flex items-center gap-2 mb-3">
			<Share2 class="w-5 h-5 text-red-600 shrink-0" />
			<h2 class="text-lg font-bold text-slate-900">4. When we share information</h2>
		</div>
		<div class="space-y-3 text-sm text-slate-600 leading-relaxed">
			<p>We do not sell your personal or health information. We share it only as needed to run the service:</p>
			<ul class="space-y-2 list-disc pl-5">
				<li>
					<strong class="text-slate-800">Laboratory staff and doctors:</strong> authorised personnel
					involved in collecting samples, processing tests or providing the consultation you requested.
				</li>
				<li>
					<strong class="text-slate-800">Payment gateway:</strong> Razorpay processes your payment and
					receives the information needed to complete the transaction.
				</li>
				<li>
					<strong class="text-slate-800">Cloud service providers:</strong> secure hosting, database and
					file-storage providers that process data on our instructions, including providers that may
					operate outside India.
				</li>
				<li>
					<strong class="text-slate-800">Google sign-in:</strong> if you choose Google login, Google
					authenticates you and shares the profile details described above.
				</li>
				<li>
					<strong class="text-slate-800">Legal and safety:</strong> government authorities, courts or
					regulators when required by law, or when necessary to protect a person's safety or our legal
					rights.
				</li>
			</ul>
			<p>
				Service providers are required to protect your information and to use it only for the purpose
				for which it was shared.
			</p>
		</div>
	</section>

	<!-- 5 -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<h2 class="text-lg font-bold text-slate-900">5. How long we keep information</h2>
		<p class="mt-3 text-sm text-slate-600 leading-relaxed">
			We keep your account information while your account is active. Booking, payment and diagnostic
			records are retained for as long as required for patient care, dispute resolution, tax and
			medical-record obligations under applicable law. When you request deletion, we delete or
			de-identify data that we are not legally required to keep. Some records may be retained in a
			restricted, access-controlled archive for the period required by law, after which they are
			securely deleted.
		</p>
	</section>

	<!-- 6 -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<div class="flex items-center gap-2 mb-3">
			<Lock class="w-5 h-5 text-red-600 shrink-0" />
			<h2 class="text-lg font-bold text-slate-900">6. How we protect information</h2>
		</div>
		<p class="text-sm text-slate-600 leading-relaxed">
			We use industry-standard safeguards, including encrypted connections (HTTPS/TLS), hashed
			passwords, private report storage, access controls limited to authorised staff, and monitoring
			of our systems. No method of transmission or storage is completely secure, but we work to
			protect your data and to respond promptly to any suspected security incident.
		</p>
	</section>

	<!-- 7 -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<h2 class="text-lg font-bold text-slate-900">7. Your rights and choices</h2>
		<ul class="mt-3 space-y-2 text-sm text-slate-600 leading-relaxed list-disc pl-5">
			<li>Access the personal information we hold about you.</li>
			<li>Correct inaccurate or incomplete account information.</li>
			<li>Request deletion of your account or specific personal data.</li>
			<li>Withdraw consent for optional processing, subject to legal limitations.</li>
			<li>Ask questions or raise a grievance about how your data is handled.</li>
		</ul>
		<p class="mt-3 text-sm text-slate-600 leading-relaxed">
			To delete your account, follow the steps on our
			<a href="/account-deletion" class="font-semibold text-red-600 hover:text-red-700 underline">
				Account Deletion page
			</a>. You can also email us at
			<a href="mailto:{contactEmail}" class="font-semibold text-red-600 hover:text-red-700 underline">
				{contactEmail}
			</a>. We may need to verify your identity before acting on a request.
		</p>
	</section>

	<!-- 8 -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<h2 class="text-lg font-bold text-slate-900">8. Cookies and sessions</h2>
		<p class="mt-3 text-sm text-slate-600 leading-relaxed">
			We use an essential session cookie to authenticate you and to protect forms. This cookie is
			required for the service to work and is removed when you sign out or when it expires. We do not
			use advertising cookies or sell data to advertisers. Your browser settings may allow you to
			block cookies, but blocking the session cookie will prevent you from signing in.
		</p>
	</section>

	<!-- 9 -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<h2 class="text-lg font-bold text-slate-900">9. Children and guardians</h2>
		<p class="mt-3 text-sm text-slate-600 leading-relaxed">
			Our services are intended for adults. If a test or appointment is booked for a person under 18,
			the booking must be made by a parent or legal guardian, who is responsible for the accuracy of
			the information provided and for consent to the test or consultation.
		</p>
	</section>

	<!-- 10 -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<h2 class="text-lg font-bold text-slate-900">10. International processing</h2>
		<p class="mt-3 text-sm text-slate-600 leading-relaxed">
			Some of our cloud, database and payment providers may process information outside India. Where
			that happens, we take reasonable steps to ensure the information receives an appropriate level
			of protection consistent with this policy and applicable law.
		</p>
	</section>

	<!-- 11 -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<h2 class="text-lg font-bold text-slate-900">11. Changes to this policy</h2>
		<p class="mt-3 text-sm text-slate-600 leading-relaxed">
			We may update this policy to reflect changes in our services or the law. The effective date at
			the top of this page will show when it was last revised. Material changes will be communicated
			through the website or app where appropriate.
		</p>
	</section>

	<!-- 12 -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<h2 class="text-lg font-bold text-slate-900">12. Medical disclaimer</h2>
		<p class="mt-3 text-sm text-slate-600 leading-relaxed">
			Diagnostic reports are intended for evaluation by a qualified medical practitioner. They are not
			a substitute for professional medical advice, diagnosis or treatment. In an emergency, contact
			your doctor or the nearest hospital immediately.
		</p>
	</section>

	<!-- 13 -->
	<section class="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
		<div class="flex items-center gap-2 mb-3">
			<Mail class="w-5 h-5 text-red-600 shrink-0" />
			<h2 class="text-lg font-bold text-slate-900">13. Contact and grievance officer</h2>
		</div>
		<p class="text-sm text-slate-600 leading-relaxed">
			For privacy questions, data access or deletion requests, or complaints, contact our Grievance
			Officer:
		</p>
		<ul class="mt-4 space-y-3 text-sm text-slate-600">
			<li class="flex items-start gap-2">
				<Mail class="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
				<a href="mailto:{contactEmail}" class="font-medium text-slate-800 hover:text-red-600">
					{contactEmail}
				</a>
			</li>
			<li class="flex items-start gap-2">
				<Phone class="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
				<span>{contactPhone}</span>
			</li>
			<li class="flex items-start gap-2">
				<MapPin class="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
				<span>{contactAddress}</span>
			</li>
		</ul>
		<p class="mt-4 text-sm text-slate-600 leading-relaxed">
			We aim to acknowledge privacy requests within 3 business days and to resolve them within 30
			days, unless a longer period is required by law.
		</p>
		<div class="mt-5 flex flex-wrap gap-3">
			<a
				href="/account-deletion"
				class="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
			>
				<Trash2 class="w-4 h-4" />
				Request account deletion
			</a>
			<a
				href="mailto:{contactEmail}"
				class="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
			>
				<Mail class="w-4 h-4" />
				Email us
			</a>
		</div>
	</section>

	<p class="text-center text-xs text-slate-400 pt-2">
		&copy; {new Date().getFullYear()} Bloodline Pathology Diagnostic Laboratories. All rights reserved.
	</p>
</div>
